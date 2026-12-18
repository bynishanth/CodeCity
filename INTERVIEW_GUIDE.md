# Explain the project in an interview

**Opening.** I built a way to browse a public GitHub profile as an interactive skyline. Each tower opens its source repository. The main engineering problem was turning partial API data into a reproducible layout while keeping navigation responsive.

## Demo in a minute

1. Show the offline city, then enter a real username. Explain the two public requests on first load.
2. Select a tower. Explain how storage differs from source bytes and how the inspector obtains a language breakdown.
3. Scrub the timeline. Point out which historical information is unknowable.
4. Show the performance monitor, change presets and walk through the differences you observe.
5. Show the city-engine tests and change one parameter yourself.

## Practice questions

**Why use logarithms?** Raw sizes would let a single very large repository overwhelm the scene. Log compression preserves ordering up to the height cap. At the cap two sizes can look identical.

**How is layout reproducible?** Stable sorting, seeded random draws and exclusive assignment of lots. Write a test that reverses the input and checks equality. To preserve locations across major updates, persist a map from stable repository IDs to lot coordinates.

**What is the largest scaling risk?** Searching remaining lots for each project is quadratic. A thousand repositories still require substantial rendering memory even after pagination. I would partition by district, use an indexed free list, cache tiles and move generation into a worker after profiling. No claim of thousand-building performance is warranted yet.

**Why does instancing help?** The city shares cube geometry. Per-instance attributes drive transforms and shading. This cuts repeated draw submission. It still costs vertex processing and fill rate. Benchmark an overview and a street scene separately on real hardware.

**How would you support teams?** Keep repository reads public unless a separate private-repository design is approved. Use expiring server sessions, durable account consent, per-room authorization, interpolation and a WebSocket broker. The current shared drive polls a single process.

**What makes this data science?** There is deterministic data transformation and visualisation. The guide uses rules. A future experiment could compare language clustering with dependency-aware placement using project-finding time and error rate. No trained model is included.

## Resume draft after personal verification

- Built a Next.js and FastAPI visualisation of public GitHub repositories with deterministic 3D layouts, instanced WebGL rendering and interactive project tours.
- Tested layout invariants, GitHub error handling and browser navigation with Vitest, pytest and Playwright.

Be ready to explain the AI-assisted workflow and show a change you independently implemented. Add measured performance or adoption only after collecting it.

## Launch discussion

Explain why a dedicated software renderer is useful. Show how the ID buffer maps a screen pixel back to a repository. Compare the static camera cache with a moving camera. Then explain how you avoid silently enrolling developers in the community and why ranking repository counts measures activity only imperfectly.
