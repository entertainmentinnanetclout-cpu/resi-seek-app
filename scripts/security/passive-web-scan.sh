#!/usr/bin/env bash
# No production URL, credentials, browser login, or active attack scan.
set -euo pipefail
test -f dist/index.html
zap='zaproxy/zap-stable:2.17.1'
node_image='node:22-bookworm-slim'
net="rk-passive-$RANDOM-$$"
web="rk-fixture-$RANDOM-$$"
cleanup(){ docker rm -f "$web" >/dev/null 2>&1 || true; docker network rm "$net" >/dev/null 2>&1 || true; }
trap cleanup EXIT
docker pull "$zap"
docker pull "$node_image"
docker image inspect "$zap" --format '{{json .RepoDigests}}'
docker image inspect "$node_image" --format '{{json .RepoDigests}}'
docker network create --internal "$net" >/dev/null
docker run -d --name "$web" --network "$net" --network-alias fixture \
  --cap-drop ALL --security-opt no-new-privileges \
  -v "$PWD/dist:/site:ro" -v "$PWD/scripts/security/static-fixture.cjs:/fixture.cjs:ro" -v "$PWD/vercel.json:/vercel.json:ro" \
  "$node_image" node /fixture.cjs >/dev/null
for i in $(seq 1 20); do
  if docker exec "$web" node -e "fetch('http://localhost:8080/').then(r=>{if(!r.ok)process.exit(1)}).catch(()=>process.exit(1))"; then break; fi
  sleep 1
done
docker exec "$web" node -e "fetch('http://localhost:8080/').then(r=>{if(!r.ok)process.exit(1)}).catch(()=>process.exit(1))"
# Baseline spider + passive checks only, isolated from all live hosts.
docker run --rm --network "$net" --cap-drop ALL --security-opt no-new-privileges \
  "$zap" zap-baseline.py -t http://fixture:8080/ -m 1 -T 5
