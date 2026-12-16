#!/usr/bin/env bash
# Siderea sandbox: build the web app against the STAGING Firebase project and publish it.
# Usage:  ./scripts/sandbox.sh backend   # functions + rules → staging (first time + after backend changes)
#         ./scripts/sandbox.sh web       # web build → https://siderea-staging.web.app
#         ./scripts/sandbox.sh seed      # create test personas with history
#         ./scripts/sandbox.sh all
set -euo pipefail
cd "$(dirname "$0")/.."

[ -f .env.staging ] || { echo "Missing .env.staging (copy .env.staging.example and fill it in)"; exit 1; }
grep -q 'EXPO_PUBLIC_FIREBASE_PROJECT_ID=siderea-staging' .env.staging || { echo ".env.staging must point at siderea-staging"; exit 1; }

backend() {
  npx firebase deploy --only functions,firestore:rules -P staging
}
web() {
  rm -rf dist
  set -a; source .env.staging; set +a          # process env wins over .env for EXPO_PUBLIC_*
  npx expo export -p web
  npx firebase deploy --only hosting -P staging
  echo "Sandbox live: https://siderea-staging.web.app"
}
seed() {
  node scripts/seed-sandbox.mjs
}

case "${1:-all}" in
  backend) backend ;;
  web) web ;;
  seed) seed ;;
  all) backend; web; seed ;;
  *) echo "usage: $0 backend|web|seed|all"; exit 1 ;;
esac
