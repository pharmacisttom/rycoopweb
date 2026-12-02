#!/usr/bin/env bash
# Deliberately fail-closed, NOT a cutover implementation.
# The user requires inspection of the original RC37 deploy script before creating RC38 cutover logic.
set -Eeuo pipefail
echo 'RC38_PRODUCTION_CUTOVER=BLOCKED'
echo 'Original RC37 deploy script and active production release have not been inspected through an authorized SSH connection.'
echo 'No Nginx configuration, pointer, service, API, image, authentication or database changes were made.'
echo 'See docs/qa/rc38-release/PRODUCTION-GATES.md. Do not remove this guard or infer the routing contract from old RC16 scripts.'
exit 78
