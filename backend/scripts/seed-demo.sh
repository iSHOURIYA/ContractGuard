#!/usr/bin/env bash

# Creates a frontend-demo account and several active monitors through the
# public API. Credentials are supplied at runtime and are never committed.
#
# Example:
#   DEMO_EMAIL=demo@example.com DEMO_PASSWORD='DemoPassword123!' \
#   bash scripts/seed-demo.sh

set -Eeuo pipefail

API_BASE_URL="${API_BASE_URL:-https://cgapi.shouriya.tech/api/v1}"
DEMO_EMAIL="${DEMO_EMAIL:?Set DEMO_EMAIL before running this script}"
DEMO_PASSWORD="${DEMO_PASSWORD:?Set DEMO_PASSWORD before running this script}"
DEMO_NAME="${DEMO_NAME:-ContractGuard Demo}"

json_field() {
  python3 -c 'import json, sys
value = json.loads(sys.argv[2])
for part in sys.argv[1].split("."):
    value = value[part] if isinstance(value, dict) else value[int(part)]
print(value)' "$1" "$2"
}

login_response=''
if login_response=$(curl --fail --silent --show-error -X POST "${API_BASE_URL}/auth/login" \
  -H 'Content-Type: application/json' \
  -d "{\"email\":\"${DEMO_EMAIL}\",\"password\":\"${DEMO_PASSWORD}\"}" 2>/dev/null); then
  printf 'Using existing demo account %s\n' "${DEMO_EMAIL}"
else
  printf 'Creating demo account %s\n' "${DEMO_EMAIL}"
  login_response=$(curl --fail --silent --show-error -X POST "${API_BASE_URL}/auth/register" \
    -H 'Content-Type: application/json' \
    -d "{\"name\":\"${DEMO_NAME}\",\"email\":\"${DEMO_EMAIL}\",\"password\":\"${DEMO_PASSWORD}\"}")
fi

TOKEN=$(json_field 'data.token' "$login_response")
AUTH_HEADER="Authorization: Bearer ${TOKEN}"

declare -a MONITORS=(
  'Users API|https://jsonplaceholder.typicode.com/users/1'
  'Todos API|https://jsonplaceholder.typicode.com/todos/1'
  'HTTPBin JSON API|https://httpbin.org/json'
  'Products API|https://dummyjson.com/products/1'
)

for definition in "${MONITORS[@]}"; do
  name="${definition%%|*}"
  url="${definition#*|}"
  printf 'Creating %s\n' "$name"
  monitor=$(curl --fail --silent --show-error -X POST "${API_BASE_URL}/monitors" \
    -H "${AUTH_HEADER}" \
    -H 'Content-Type: application/json' \
    -d "{\"name\":\"${name}\",\"description\":\"Seeded for the ContractGuard frontend demonstration\",\"request\":{\"url\":\"${url}\",\"method\":\"GET\"},\"config\":{\"intervalSeconds\":60,\"timeoutMs\":5000,\"latencyThresholdMs\":1500,\"expectedStatusCode\":200,\"failureThreshold\":2,\"recoveryThreshold\":2}}")
  monitor_id=$(json_field 'data._id' "$monitor")
  candidate=$(curl --fail --silent --show-error -X POST "${API_BASE_URL}/monitors/${monitor_id}/contracts/capture" -H "${AUTH_HEADER}")
  contract_id=$(json_field 'data._id' "$candidate")
  curl --fail --silent --show-error -X POST "${API_BASE_URL}/contracts/${contract_id}/approve" -H "${AUTH_HEADER}" >/dev/null
  printf '  active monitor: %s\n' "$monitor_id"
done

printf '\nDemo setup complete\n'
printf 'Email:    %s\n' "$DEMO_EMAIL"
printf 'API:      %s\n' "$API_BASE_URL"
printf 'Monitors: %s\n' "${#MONITORS[@]}"
printf 'The scheduler will begin checks within approximately five seconds.\n'
