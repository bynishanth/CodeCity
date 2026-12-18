# CodeCity launch

## Choose a release

For a LinkedIn launch use the static release. It works at a domain root or inside a GitHub Pages project directory. Public profiles, the community leaderboard, comparison and media export run in the browser. You need no OAuth credentials or paid services for this version. Requests to GitHub come from the visitor's network. Shared networks may still hit rate limits. Never embed a token in the browser.

The separate Next.js + FastAPI version supports experimental shared driving and optional GitHub sign-in. Keep it local until you have reviewed the requirements in SECURITY.md.

## GitHub Pages

1. Push the source folder, including .github and the lockfile, to a repository you control. Keep secrets and local environment files out of Git.
2. Open Settings → Pages and set the source to GitHub Actions.
3. In Actions select **Publish CodeCity to GitHub Pages** and run it on main. This is a manual workflow. It builds the static version, injects a preview image URL and uploads only dist.
4. Open the deployment URL in a private window. Test a username, the community board and a copied city link. Repeat with a phone. Publish that tested URL in your post.

The manual workflow is separate from the verify workflow. To redeploy a previous version, revert the relevant commit on your release branch and run the workflow again.

## Another static host

Run npm ci, then npm run portable. Upload the contents of dist. For social thumbnails set SITE_URL to the final HTTPS directory URL before building. You can also use the ready-made static ZIP, which has index.html at the archive root. The standalone HTML is useful for testing and does not require a web server. File URLs cannot be shared across devices.

## Community and privacy

- Discover shows public GitHub search results. It can include bots. Results are not claims about coding ability.
- Members uses the GitHub topic codecity-skyline-club on a public non-fork repository. Add or remove the topic on GitHub. Only individual repository owners appear. Indexing is asynchronous. Visitors do not join through searches.
- Friends accepts up to ten usernames. Copying the board link includes all names in the URL. Only share with permission.
- The board ranks the ten displayed profiles at a time. The member list is drawn from up to 100 recently updated tagged repositories. GitHub limits and delays can affect who is visible. The two ranking metrics use GitHub public_repos and followers. The repository count includes forks.
- A community page can cost one search and ten public GitHub lookups. Results are cached for five minutes in that tab. A profile starts with up to 100 repositories and can load more. Do not claim global ranking, unlimited traffic capacity or live event monitoring.
- This version stores favourite names and daily summaries on the visitor's device. No additional analytics or automatic posting is included.

## Suggested LinkedIn caption

What would your GitHub profile look like as a city?

I built CodeCity, a browser experience that gives each public repository its own building. You can drive through the streets, follow a cargo ship and compare a skyline with friends.

The toughest part was making the city work when WebGL is unavailable. I added a software renderer that draws the same building geometry and tracks which repository you click.

I built this with TypeScript, React, Three.js and help from Codex. Try your username and tell me which project became your tallest building.

Attach the demo clip and add the verified deployment URL before posting.

### Optional Windows import

The source ZIP includes Publish-GitHub.ps1. It requires Git and GitHub CLI. In a freshly extracted folder, run .\Publish-GitHub.ps1 to create a private repository, or .\Publish-GitHub.ps1 -Visibility public if you want your code visible to everyone. The helper asks you to confirm the account, stages the release manifest only and never force-pushes. It is intended for Windows and was not run against a live account here. Running it does not deploy Pages.
