# Delivery status · local portfolio build

## Implemented

- [x] Landing screen, public profile lookup, deterministic 3D generation, language styling, roads, water glints, crossings, trees, HTML repository navigation and an offline demo.
- [x] Four graphics settings, FPS overlay, six visual themes, six camera modes, collisions against lots, minimap, motion, traffic, pedestrians and synthesized ambience.
- [x] Creation-year playback, local daily totals on visits, comparison, tour, badge text, on-demand activity illustrations, rules-based guide, PNG and browser video export.
- [x] Favourites, optional GitHub identity and pinned repositories, opt-in temporary directory and shared drive prototype.
- [x] Documentation, dependency notices, CI workflow, Dockerfile and templates.

## Verification

- Production Next build, strict TypeScript, ESLint and lockfile installation dry run passed in this workspace.
- Eight Vitest checks, six pytest checks and four Playwright scenarios passed. Tests cover deterministic placement, boundaries, date filters, privacy filtering, API quota, session consent, driving, comparison, project tour, the release illustration and poster export.
- Chromium screenshots checked at 1300 × 800 and 390 × 844. Browser automation used software WebGL. Checked octocat through Next and FastAPI, including repository details. The offline demo is Skyport.
- Browser video produced WebM. Capture duration and smoothness vary under load. The supplied eight-second MP4 was separately frame-stepped from the same 3D scene with titles. It does not demonstrate real-time frame rate.
- Three.js logs a non-fatal Clock deprecation from the renderer stack. The Python test client also emits dependency deprecation warnings.

## Outstanding work

- [ ] Test the OAuth exchange against a registered GitHub application. Test live participants across machines. The room API and session logic were checked locally. Neither a GitHub secret nor a persistent database is supplied.
- [ ] Test on Intel UHD, physical mobile devices, Safari and Firefox. Benchmark large profiles, add spatial chunking, stronger level of detail, richer motion, signal logic and lighting. Test the container and hosted deployment separately.
- [ ] Extend the current atmospheric themes and simplified city. Trains, dependency bridges, complete contribution history, contributor-linked crowds, full release/repair streams, streak monuments and cosmetic unlocks are not included.
- [ ] Expand the basic tours and capture studio into editable portfolios and narrated annual recaps. Add explicit project pin editing, custom resume links, multiple historic snapshots with full attributes and more export layouts.
- [ ] Add durable database storage with consent, a world map, recommendations, community challenges, moderation and a production multiplayer service. Optional model-backed chat remains future work. No external AI service runs.

## Launch edition update

- Added motion and detail to vehicles, walkers and the waterfront, a ship-following camera and a software fallback. Added three public community views, city links, friend links, opt-in membership via GitHub topics, a static build, social image and manual Pages workflow.
- Checked the static release in the managed browser without WebGL. Verified the demo, ship, driving camera, live public rankings and a real GitHub city. The updated WebGL path needs a physical GPU check. Earlier browser suite results above refer to the previous build.
- The leaderboard ranks verified rows shown on a page. Verified a successful public deployment and a live city lookup for octocat. Traffic load testing and a moderation service remain outside this release.
- Release checks passed locally on Node 24 and Python 3.12. These include 17 Vitest cases, 6 pytest cases, TypeScript, lint and a production Next.js build. The dependency audit for installed runtime packages returned no reported vulnerabilities at check time.
