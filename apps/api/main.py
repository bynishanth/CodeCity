"""Read-only adapter for explicitly allowed public GitHub resources."""

from .community import router

import asyncio
import re
import time
from collections import OrderedDict
import httpx
from fastapi import FastAPI, HTTPException, Query

app = FastAPI(title="CodeCity public data")
app.include_router(router)
cache = OrderedDict()
sem = asyncio.Semaphore(4)


def name(owner):
    if (
        not re.fullmatch(r"[A-Za-z0-9](?:[A-Za-z0-9-]{0,37}[A-Za-z0-9])?", owner)
        or "--" in owner
    ):
        raise HTTPException(422, "Invalid login")
    return owner


async def read(path):
    ts, etag, data = cache.get(path, (0, None, None))
    if ts > time.monotonic():
        return data
    headers = {
        "Accept": "application/vnd.github+json",
        "User-Agent": "CodeCity-public-viewer",
    }
    if etag:
        headers["If-None-Match"] = etag
    async with (
        sem,
        httpx.AsyncClient(base_url="https://api.github.com", timeout=9) as client,
    ):
        for attempt in range(2):
            try:
                r = await client.get(path, headers=headers)
            except httpx.TransportError:
                if attempt:
                    raise HTTPException(503, "GitHub connection unavailable")
            else:
                if r.status_code == 304:
                    cache[path] = (time.monotonic() + 300, etag, data)
                    return data
                if r.status_code in (403, 429):
                    raise HTTPException(
                        429,
                        "Try again later",
                        headers={"Retry-After": r.headers.get("retry-after", "60")},
                    )
                if r.status_code == 200:
                    data = r.json()
                    cache[path] = (time.monotonic() + 300, r.headers.get("etag"), data)
                    if len(cache) > 300:
                        cache.popitem(last=False)
                    return data
                if r.status_code < 500:
                    raise HTTPException(404, "Public data unavailable")
            await asyncio.sleep(0.4)
    raise HTTPException(503, "GitHub unavailable")


@app.get("/users/{owner}")
async def user(owner: str):
    result = await read("/users/" + name(owner))
    return {
        k: result.get(k)
        for k in (
            "login",
            "bio",
            "avatar_url",
            "public_repos",
            "created_at",
            "followers",
        )
    }


@app.get("/users/{owner}/repos")
async def repos(owner: str, page: int = Query(1, ge=1, le=10000)):
    data = await read(f"/users/{name(owner)}/repos?per_page=100&page={page}")
    fields = "id name language description size stargazers_count forks_count created_at pushed_at archived open_issues_count".split()
    return [
        {k: d.get(k) for k in fields}
        for d in data
        if not d.get("private") and not d.get("disabled")
    ]


@app.get("/repos/{owner}/{repo}/{kind}")
async def detail(owner: str, repo: str, kind: str):
    if (
        not re.fullmatch(r"[A-Za-z0-9._-]{1,100}", repo)
        or repo in (".", "..")
        or kind
        not in ("languages", "readme", "commits", "contributors", "issues", "releases")
    ):
        raise HTTPException(422, "Unsupported resource")
    data = await read(f"/repos/{name(owner)}/{repo}/{kind}")
    return data
