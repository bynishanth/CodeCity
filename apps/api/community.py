"""Optional, ephemeral, single-process features for a local demo server."""

import base64
import hashlib
import os
import secrets
import time
from urllib.parse import urlencode
from collections import OrderedDict
import httpx
from fastapi import APIRouter, HTTPException, Request
from fastapi.responses import RedirectResponse
from pydantic import BaseModel, Field

router = APIRouter()
origin = os.getenv("WEB_ORIGIN", "http://127.0.0.1:3000").rstrip("/")
client_id = os.getenv("GITHUB_CLIENT_ID")
secret = os.getenv("GITHUB_CLIENT_SECRET")
callback = origin + "/api/connect/callback"
enabled = bool(client_id and secret)
pending = OrderedDict()
sessions = OrderedDict()
drivers = {}


def put(store, value, ttl):
    while len(store) >= 512:
        store.popitem(last=False)
    key = secrets.token_urlsafe(32)
    store[key] = (time.monotonic() + ttl, value)
    return key


def valid(store, key):
    until, value = store.get(key, (0, None))
    return value if until > time.monotonic() else None


def redirect(url, key, value, ttl):
    res = RedirectResponse(
        url,
        status_code=303,
        headers={"Cache-Control": "no-store", "Referrer-Policy": "no-referrer"},
    )
    res.set_cookie(
        key,
        value,
        max_age=ttl,
        httponly=True,
        samesite="lax",
        secure=origin.startswith("https:"),
        path="/api/",
    )
    return res


@router.get("/connect")
def connect():
    if not enabled:
        raise HTTPException(404)
    verifier = secrets.token_urlsafe(50)
    challenge = (
        base64.urlsafe_b64encode(hashlib.sha256(verifier.encode()).digest())
        .decode()
        .rstrip("=")
    )
    state = put(pending, verifier, 600)
    args = urlencode(
        dict(
            client_id=client_id,
            redirect_uri=callback,
            state=state,
            code_challenge=challenge,
            code_challenge_method="S256",
            scope="",
        )
    )
    return redirect(
        "https://github.com/login/oauth/authorize?" + args, "ccstate", state, 600
    )


@router.get("/connect/callback")
async def authenticate(request: Request, state: str, code: str):
    verifier = valid(pending, state)
    if not enabled or not verifier or state != request.cookies.get("ccstate"):
        raise HTTPException(400, "Invalid state")
    pending.pop(state)
    async with httpx.AsyncClient(timeout=10) as client:
        exchange = await client.post(
            "https://github.com/login/oauth/access_token",
            data=dict(
                client_id=client_id,
                client_secret=secret,
                redirect_uri=callback,
                code=code,
                code_verifier=verifier,
            ),
            headers={"Accept": "application/json"},
        )
        token = exchange.json().get("access_token")
        if not token:
            raise HTTPException(400, "Unable to verify user")
        result = await client.post(
            "https://api.github.com/graphql",
            headers={"Authorization": "Bearer " + token},
            json={
                "query": "query { viewer { login pinnedItems(first: 6, types: [REPOSITORY]) { nodes { ... on Repository { name isPrivate owner { login } } } } } }"
            },
        )
        viewer = (result.json().get("data") or {}).get("viewer")
        if not viewer:
            raise HTTPException(502, "GitHub profile unavailable")
    login = viewer["login"]
    pins = [
        p["name"]
        for p in (viewer.get("pinnedItems") or {}).get("nodes", [])
        if p and not p["isPrivate"] and p["owner"]["login"] == login
    ]
    key = put(sessions, dict(login=login, pins=pins, listed=False), 3600)
    return redirect(origin + "/city/" + login, "ccsession", key, 3600)


@router.get("/community")
async def community(request: Request):
    me = valid(sessions, request.cookies.get("ccsession"))
    cities = sorted(
        set(
            v["login"]
            for until, v in sessions.values()
            if v["listed"] and until > time.monotonic()
        )
    )
    return dict(enabled=enabled, me=me, cities=cities)


@router.post("/community/{action}")
async def update(request: Request, action: str):
    key = request.cookies.get("ccsession")
    me = valid(sessions, key)
    if request.headers.get("origin") != origin or not me:
        raise HTTPException(403)
    if action == "logout":
        sessions.pop(key)
    elif action in ("list", "hide"):
        me["listed"] = action == "list"
    else:
        raise HTTPException(404)
    return await community(request)


class Position(BaseModel):
    room: str = Field(pattern=r"^[A-Za-z0-9_-]{1,65}$")
    session: str = Field(pattern=r"^[a-f0-9-]{36}$")
    x: float = Field(ge=-1000, le=1000)
    z: float = Field(ge=-1000, le=1000)
    angle: float = Field(ge=-10000, le=10000)


@router.post("/drive")
async def drive(pos: Position, request: Request):
    if request.headers.get("origin") != origin:
        raise HTTPException(403)
    now = time.monotonic()
    for k, (until, _) in list(drivers.items()):
        if until < now:
            drivers.pop(k, None)
    if pos.session not in drivers and len(drivers) >= 128:
        raise HTTPException(429)
    drivers[pos.session] = (now + 3, pos)
    return [
        v.model_dump(exclude={"session", "room"})
        for k, (_, v) in list(drivers.items())
        if v.room == pos.room and k != pos.session
    ][:12]
