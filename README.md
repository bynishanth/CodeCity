# CodeCity

**[Launch CodeCity](https://codecity-skyline.tuftedglass32.chatgpt.site/)** · [Explore an example city](https://codecity-skyline.tuftedglass32.chatgpt.site/?city=octocat)

**Your code. Your city.** Enter a GitHub username, orbit the skyline and select a building to open its repository.

![CodeCity • Skyport demonstration island](docs/codecity.png)

## Launch edition

Explore a working waterfront with container ships, ferries, a lighthouse, a dock crane and animated wakes. Follow a ship under **Camera → Harbour**. The roads now carry cars, taxis, vans and buses alongside pedestrians with a walking cycle. Street-level entrances, crossings and awnings help orient visitors.

**Community** lets visitors find developer cities by region and language, sort by public repositories or followers and create a friend board. The Members tab is separate from public search. Join by adding the GitHub topic `codecity-skyline-club` to a public non-fork project you own.

**[Deployment instructions and LinkedIn draft](DEPLOY.md)** · **[Architecture](ARCHITECTURE.md)** · **[Verification status](TASKS.md)**

A software renderer keeps the city interactive on computers without WebGL 2. It approximates the street and driving cameras from overhead. Shared driving and optional sign-in require the full server build. The static launch works without either.

Each tower represents a repository. Tinted windows identify primary languages. Choose a year to see which of today's public projects existed then. A search box takes you directly to a project if you prefer a list.

## Try it in one minute

Open [the live site](https://codecity-skyline.tuftedglass32.chatgpt.site/) or build the standalone HTML with `npm ci` and `npm run portable` and open `dist/index.html`. Select **Explore demo** to use the fictional Skyport dataset offline. Online GitHub lookups use the public API directly. If your browser blocks file-based requests, run the full app below. Shared driving requires both servers.

1. Pick a tower. Live projects offer README text, languages, contributors, issues, releases and commits. Every extra lookup is user-initiated.
2. Open the compass and select **Drive**. Use W and S for movement, A and D to turn. In Drone, Q descends and E ascends. Touch buttons support movement and steering.
3. Press 0 to reset or Escape to close. In orbit, drag to rotate, Shift-drag to pan, and scroll or pinch to zoom.
4. Select the profile at the top to tour up to five projects. The studio exports a PNG or a short capture using the browser's available video encoder. On integrated graphics, choose **Settings → Performance** first.
5. In the full app open **Camera → Drive together** in two tabs on the same city and page. Move away from the starting position. Other drivers appear in pink. Anyone using the same server and room can join. This is a lightweight shared presence prototype.

<img src="docs/mobile.jpg" width="240" alt="Mobile landing view"> <img src="docs/inspector.jpg" width="240" alt="Repository inspector">

## Run on Windows

Install Node.js 24 and Python 3.12. Open the extracted folder containing package.json in VS Code. In PowerShell run the following.

```powershell
npm ci
py -3.12 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r apps/api/requirements.txt pytest
.\.venv\Scripts\python.exe -m uvicorn apps.api.main:app --port 8000 --no-access-log
```

In a second PowerShell terminal in the same directory run `npm run dev`. Open [CodeCity](http://127.0.0.1:3000) or [an example city](http://127.0.0.1:3000/city/octocat). Use the exact loopback hostname for shared driving.

On Linux or macOS create a virtual environment, activate it and run `python -m pip install -r apps/api/requirements.txt pytest`, then `npm ci`. Run `npm run api` and `npm run dev` in separate shells. The optional API container builds from the root with `docker build -f apps/api/Dockerfile -t codecity-api .`. Run it with `docker run --rm -p 127.0.0.1:8000:8000 codecity-api`.

## Verify and rebuild

- Run `npm run check`, `npm run lint`, `npm test` and `python -m pytest -q` with the virtual environment active.
- Run `npm run build`, followed by `npm run start` for an optimized frontend. For browser tests stop both servers, run `npx playwright install chromium`, then `npm run e2e`. Playwright starts both servers.
- Run `npm run portable` to regenerate dist/index.html and the standalone file one level above this project. It overwrites that output.
- No GitHub account or token is necessary. The optional sign-in configuration is in [Architecture](ARCHITECTURE.md).

## Before posting

The public site runs the static version. The demo is fictional. Public GitHub profiles and their repository text remain third-party content. Describe only features you have personally checked. Explain how you used AI assistance and which changes you made yourself. Review [testing and limitations](TASKS.md), [design references](RESEARCH.md), [data mapping](DATA_MAPPING.md) and [interview notes](INTERVIEW_GUIDE.md).

Original implementation under MIT. Original geometric assets and synthesized ambient audio. Font and bundle notices are in [Dependencies](docs/DEPENDENCIES.txt). The working title is shared with earlier research. The mobile and inspector screenshots above show the earlier interface.
