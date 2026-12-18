from fastapi.testclient import TestClient
import httpx
from apps.api import main


def mock(monkeypatch, code, payload):
    main.cache.clear()
    calls = []

    async def respond(self, path, **kwargs):
        calls.append(path)
        return httpx.Response(code, json=payload)

    monkeypatch.setattr(httpx.AsyncClient, "get", respond)
    return calls


def test_no_secrets(monkeypatch):
    mock(
        monkeypatch,
        200,
        [dict(name="hidden", private=True), dict(name="visible", id=1)],
    )
    rows = TestClient(main.app).get("/users/test/repos").json()
    assert [row["name"] for row in rows] == ["visible"]


def test_cache(monkeypatch):
    calls = mock(monkeypatch, 200, dict(login="test"))
    with TestClient(main.app) as c:
        for _ in range(2):
            assert c.get("/users/test").json()["login"] == "test"
    assert len(calls) == 1


def test_quota(monkeypatch):
    mock(monkeypatch, 403, {})
    assert TestClient(main.app).get("/users/b").status_code == 429


def test_validation():
    c = TestClient(main.app)
    assert c.get("/repos/b/a/actions").status_code == 422
    assert c.get("/users/test/repos?page=0").status_code == 422


def test_shared_drive():
    from apps.api import community

    c = TestClient(main.app)
    pos = dict(room="_demo_1", session="a" * 36, x=2, z=3, angle=1)
    assert c.post("/drive", json=pos).status_code == 403
    headers = {"Origin": community.origin}
    assert c.post("/drive", json=pos, headers=headers).json() == []
    pos["session"] = "b" * 36
    assert c.post("/drive", json=pos, headers=headers).json() == [
        dict(x=2, z=3, angle=1)
    ]
    pos["room"] = "elsewhere"
    assert c.post("/drive", json=pos, headers=headers).json() == []


def test_consent():
    from apps.api import community

    c = TestClient(main.app)
    key = community.put(
        community.sessions, dict(login="test", listed=False, pins=[]), 80
    )
    c.cookies.set("ccsession", key)
    headers = {"Origin": community.origin}
    assert c.get("/community").json()["cities"] == []
    assert c.post("/community/list", headers=headers).json()["cities"] == ["test"]
    assert c.post("/community/logout", headers=headers).json()["cities"] == []
    assert c.get("/connect/callback?state=untrusted&code=abc").status_code == 400
