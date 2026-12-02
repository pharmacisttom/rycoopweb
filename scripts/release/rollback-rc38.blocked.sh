#!/usr/bin/env bash
# Deliberately fail-closed: no invented rollback paths or unverified Nginx restoration.
set -Eeuo pipefail
echo 'RC38_ROLLBACK_READY=BLOCKED_NOT_REHEARSED'
echo 'No RC38 cutover has occurred. The actual RC37 deployment/pointer/Nginx backup contract is not verified.'
echo 'Do not copy a guessed configuration, delete a release, restore a database or restart services.'
echo 'A reviewed RC38 deploy/automatic-rollback pair must be prepared only after reading the original RC37 deployment script.'
exit 78
