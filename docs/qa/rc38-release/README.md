# RC38 QA and release evidence — 2026-12-02

Release is **blocked**, not deployed. This evidence branch adds QA tooling and reports only. The application candidate remains PR #95 at `b8a9b59575a88371cc0f384ca0c3bf213dcf5509`, compared with RC37 `13c8a9e2ed026e5221d5073c4f901948e856e302`. No new application patch or original image edit was made.

## Source verification

Exactly four files differ; see source-verification.json and RC38-vs-RC37.diff. Both board routes use BoardPage. The chair selector specificity (0,3,1) overrides the base portrait (0,2,1). The featured chair no longer receives inline cover/scale. Other directors retain their existing styles. Original chair image is an intact 1536×1024 landscape image with hair, shoulders, uniform and decorations; contain preserves its full composition with letterboxing.

## Executed checks

- npm ci and both pinned production builds completed. Standard bundle-size warning remains.
- npm audit returned zero vulnerabilities across all dependencies.
- Local syntax checks: 242 PHP files (PHP 8.2), 77 JavaScript files and 5 JSON files; JSX compiled by build. Exact configured Linux full-source lint passed CI.
- 30 local non-server Node regression tests passed, including the RC37-named test whose expectations explicitly reflect RC38. Tests were not disabled.
- 29 local PHP regressions executed: 28 passed, MediaUrlTest failed on native Windows. Its POSIX `/tmp/.../uploads/...` assertion conflicts with the unchanged helper's Windows DIRECTORY_SEPARATOR result. Both helper and test are unchanged from RC37. Linux CI PHP 8.3 and 8.5 suites passed; the local failure is retained, not reported as a pass.
- Local RC23StaffPhotoBrowserTest and AdminCrudBrowserTest passed: fixture-based staff photo CRUD and document/settings/FAQ flows. Pinned CI also passed real PHP route, Media, Document, disposable MySQL, authorization and browser suites. This does not establish live CMS health.
- Three completed CI workflow runs at the exact candidate SHA succeeded; see CI-REPORT.json for immutable run URLs and status. Required PHP 8.3/8.5 checks were executed in CI, not on local PHP 8.2.
- Artifact checksum and every archived frontend entry were verified. artifact-manifest.json explicitly prohibits deployment pending production environment parity verification. Archive remains local outside Git.

## Visual UAT limitations and failure

The Playwright harness renders actual RC37/RC38 builds with the same public presentation data, 21 original image bytes and cached fonts. Live access was limited to read-only public GET snapshots. All API requests during browser testing, including analytics, are intercepted locally. Screenshots are evidence of a local replay, not a deployed release.

Desktop cases passed functional assertions. The stricter normalized complete-card pixel comparison failed on tablet board member 1. Root cause is not yet established; do not infer an application regression or waive it as antialiasing. The failed assertion remains enforced and the remaining viewports are collected. Full-page screenshots also show offscreen cards without painted images despite decoded image metrics; visual evidence is therefore incomplete and cannot receive a PASS. Inspect report JSON, raw log and before/after screenshots together. The original chair and desktop heading were visually inspected, but complete visual acceptance is not established.

The unrelated fixed AI dock can introduce whole-page pixel variation; full-page differences are diagnostic, while normalized individual card and portrait comparisons remain exact gates. No application CSS or original asset was changed to stabilize testing.

## Production safety

No authorized SSH profile/key/trusted host is available. Actual active release and original RC37 deploy procedure are unverified. No SSH connection, cutover, migration, service restart or live mutating request was made. See PRODUCTION-GATES.md. Deploy/rollback entrypoints deliberately stop; they are not deploy-ready scripts. HTTP smoke script is supplied but not executed against Production. Production smoke, rollback readiness and active release must remain BLOCKED/UNVERIFIED.

## Handoff prompt

Continue RC38 from PR #95 and pinned SHA above. Read this report, CI-REPORT.json, visual/playwright-report.json and PRODUCTION-GATES.md first. Resolve and rerun the failed tablet pixel comparison and incomplete offscreen screenshot painting without weakening tests or changing the application unless a real defect is proven. Obtain only an authorized SSH profile/key and trusted known_hosts; never guess credentials. Inspect the original RC37 deployment script and actual active release before implementing cutover/rollback. Stop on baseline mismatch. Verify production build flags, artifact checksums, backups, atomic cutover and rehearsed automatic rollback before deployment. Do not merge PR, modify DB/API/authentication or edit original photos. Report actual results only.
