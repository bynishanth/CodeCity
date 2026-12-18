# Architecture
Browser → Next App Router → FastAPI → public GitHub REST endpoints.
The portable build can query public REST directly. Demo data is embedded.
Pure TypeScript maps repositories to lots. R3F owns the canvas lifetime.
The HTML overlay retains navigation and inspection independently of WebGL.
No credentials are required for the public path.

```mermaid
flowchart TD
  A[GitHub public REST] --> B[FastAPI cache]
  B --> C[Next rewrite]
  C --> D[Profile normalizer]
  A -->|Portable only| D
  E[Fictional dataset] --> D
  D --> F[Seeded lot planner]
  F --> G[Geometry buffers]
  G --> H[WebGL canvas]
  D --> I[HTML inspector]
  I -->|Selection| J[Zustand]
  J --> H
```

## Code map

| Layer | Implementation | Cost |
|---|---|---|
| Fetch and normalize | packages/shared/data.ts and apps/api/main.py | O(n) per page |
| Layout | packages/city-engine/plan.ts | O(n²) greedy placement, O(n) storage |
| Geometry | apps/web/app/model.ts | O(b) for b block instances |
| Navigation | Scene.tsx | O(n) picking on pointer release, O(1) street bounds |
| Effects | Activity.tsx | One selected project at a time |
| HTML and export | City.tsx and Tools.tsx | Canvas recording depends on GPU and codec |
| Identity and presence | apps/api/community.py | Bounded in-memory tables per server process |

Sorting by pin priority, creation time and ID makes order stable. An odd square grid guarantees a central lot. Previously placed languages attract similar repositories. Grid changes or new pages may relocate buildings. Every eighth unit is an avenue in both axes. The grid needs no path search to validate movement. A single instanced buffer draws static blocks. Per-instance offsets, sizes, paint and growth delays feed a shader. Moving traffic uses another instanced mesh. Camera modes share an input loop. Isometric mode uses a narrow field of view to approximate orthographic projection. Drag in the left comparison pane to sync orbit and zoom.

## API

Open /docs on port 8000 for generated schemas. In Next use the /api prefix.

- GET /users/{owner} and GET /users/{owner}/repos?page=1 fetch public records, 100 per page.
- GET /repos/{owner}/{repo}/{kind} accepts languages, commits, contributors, readme, releases or issues. Only the first detail page is fetched. No arbitrary upstream URL is accepted.
- Public requests use a five-minute cache. The server revalidates ETags, limits concurrent calls and retries transient failures once. Quota responses return 429 without repeated retries. Details come from public GitHub even after login.
- GET /community returns available public listings and the current session. POST /community/list, /community/hide and /community/logout require the session and matching origin.
- POST /drive exchanges ephemeral positions for participants in the same room. The client sends room, session, x, z and angle. The server returns at most twelve nearby-session records in the same room without their IDs. No authentication is implied by a car.

## Optional GitHub connection

Register a dedicated OAuth app only if testing account features. The local callback is http://127.0.0.1:3000/api/connect/callback. Set GITHUB_CLIENT_ID and GITHUB_CLIENT_SECRET in the FastAPI process. Configure WEB_ORIGIN to the precise browser origin. The example environment file documents variables and is not loaded automatically. Set API_URL in Next's build environment if the API is remote. Never expose secrets in client variables.

Open Settings in a city. Connect GitHub launches an authorization code flow with state and S256 PKCE. No additional scopes are requested. The server queries GraphQL for login and public pins owned by the viewer. It discards the access token after the query and keeps a random session handle in an HttpOnly cookie. Listing is optional. Disconnect clears the local session. Revoke the OAuth grant separately in GitHub settings if required.

## Storage and deployment

Favourites, graphics preferences and up to twelve daily totals per visited real profile stay in browser storage. Authentication and car positions use transient process memory. Run a single API worker locally. Multi-instance deployment requires a shared store, access controls, eviction and request budgets. A managed PostgreSQL schema would be appropriate for durable consent and snapshots. This build does not require a cloud database. Use the root package scripts, with apps/web as the Next project, and a separate Python service. See SECURITY.md before hosting.

## Launch edition

The static build in dist makes GitHub requests directly, with no key, and stores the profile identifier in the city query parameter. Friends links contain a comma-separated list. The full-stack build also accepts /city/{username}. The public leaderboard uses GitHub user search and public counts. Topic-based membership works independently of server sessions.

Life.tsx builds reusable part lists, advances lane positions, walking phases and ship movement, and updates a single instanced mesh. Harbor.tsx shades a surrounding plane with moving foam and stepped reflections. Raster.ts consumes the same geometry attributes as WebGL. Three visible faces per cuboid are projected onto a color buffer, a depth buffer and a selection buffer. It caches the static layer for fixed cameras, copies it and redraws moving parts. Camera motion rebuilds the static layer. Memory includes O(width × height) for the buffers. Lite mode caps resolution and approximates navigation rather than simulating a perspective camera. It omits WebGL-only shader lighting and activity effects.
