# RC38 production gates — STOP

No Production cutover, SSH connection, Nginx change, service restart, database command or API mutation was performed during this review. PR #95 remains pinned and must not be merged automatically.

Expected (not observed) current release: `/var/www/rycoopweb/production-releases/prod-rc37-board-headings-13c8a9e2`.
Proposed target: `/var/www/rycoopweb/production-releases/prod-rc38-board-heading-chair-b8a9b595`.

## Required before implementing cutover

1. Supply an authorized SSH profile/key and trusted known_hosts for coopadmin@metrabyte. Verify host fingerprint independently; never disable host verification.
2. Read the original RC37 deployment script and actual production Nginx/pointer contract. No RC37 script was found in the pinned repository. Older RC16 scripts do not establish RC37 behavior.
3. Run the read-only preflight on the verified host; inspect its output manually. It deliberately never authorizes cutover. Confirm active release, source checksums and actual production build flags. Stop on any mismatch.
4. Resolve the failed visual pixel gate documented in playwright-report.json without weakening the test to force a pass. Complete human review of all screenshots.
5. Rebuild using verified production flags, verify the pinned commit and artifact checksum. Existing artifact explicitly declares production parity unverified and deployment prohibited.
6. Prepare and review immutable release deployment and automatic rollback using the observed RC37 contract. Back up Nginx and current release pointers; retain RC37 intact. Rehearse rollback and test Nginx before atomic cutover.
7. After authorized cutover, execute the GET-only HTTP smoke and live visual smoke on both board routes and staff. On any failure restore the saved configuration/pointers atomically using the rehearsed procedure, test Nginx and verify RC37 health. No database restore or migration is involved.

## Delivered entrypoints

- `scripts/release/package-rc38.py`: packages an already-built exact pinned checkout and creates SHA256SUMS. Does not deploy. Actual local artifact is outside Git in `outputs/rc38-release-20261202/artifact/`.
- `scripts/release/rc38-production-preflight.sh`: read-only candidate evidence collector; not executed on Production.
- `scripts/release/rc38-http-smoke.py`: GET-only verification; Production smoke not executed. Requires release metadata. Static syntax inspection is not an operational smoke pass.
- `scripts/release/deploy-rc38.blocked.sh` and `rollback-rc38.blocked.sh`: fail-closed entrypoints, not functional deployment or rollback implementations. Both were executed locally and refused action. Do not describe rollback as ready.

## Reproduce local visual evidence

Install dependencies and build detached RC37/RC38 checkouts. Invoke `node scripts/qa/rc38-visual-uat.mjs --root=<evidence-root>` with the source, baseline, public-board-staff.json, public-assets, fonts and font-cache.json snapshots at that root, or supply the explicit flags listed in the script. Snapshot bytes contain public data only and are retained locally; screenshots and inventories are committed. The harness intercepts API requests locally, including analytics; it never forwards writes to the live site. This is local presentation UAT, not post-deployment verification.

The harness retains failed assertions and continues to collect remaining viewport cases. Whole-card pixels are normalized at a fixed rendering origin to distinguish heading-induced layout movement from card changes. Full-page screenshots are captured before that temporary test-only normalization. Existing application tests are unchanged.
