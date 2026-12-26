#!/usr/bin/env bash

# Deploy ContractGuard and a local, authenticated MongoDB replica set on Ubuntu 22.04/24.04.
# Run this script from the backend directory as a sudo-capable user:
#   chmod +x scripts/deploy-vps.sh
#   sudo ./scripts/deploy-vps.sh

set -Eeuo pipefail

readonly SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
readonly INSTALL_DIR="${INSTALL_DIR:-/opt/contractguard/backend}"
readonly ENV_FILE="${ENV_FILE:-/etc/contractguard.env}"
readonly SERVICE_NAME="contractguard"
readonly MONGO_KEYFILE="/etc/mongodb-keyfile"
readonly DOMAIN="${DOMAIN:-cg.shouriya.tech}"

log() { printf '\n[%s] %s\n' "$(date -u +%H:%M:%S)" "$*"; }
die() { printf '\nERROR: %s\n' "$*" >&2; exit 1; }

trap 'die "Deployment failed at line ${LINENO}."' ERR

[[ "${EUID}" -eq 0 ]] || die "Run as root or with sudo."
command -v apt-get >/dev/null || die "This script supports Ubuntu/Debian systems with apt-get."
: "${LETSENCRYPT_EMAIL:?Set LETSENCRYPT_EMAIL to the certificate owner email before deploying.}"

source /etc/os-release
[[ "${ID:-}" == "ubuntu" ]] || die "Expected Ubuntu; detected ${ID:-unknown}."
case "${VERSION_ID:-}" in
  22.04|24.04) DEFAULT_MONGO_VERSION="8.0" ;;
  26.04) DEFAULT_MONGO_VERSION="9.0" ;;
  *) die "Expected Ubuntu 22.04, 24.04, or 26.04; detected ${VERSION_ID:-unknown}." ;;
esac
readonly MONGO_VERSION="${MONGO_VERSION:-${DEFAULT_MONGO_VERSION}}"
readonly MONGO_MAJOR="${MONGO_VERSION%%.*}"

log "Installing operating-system prerequisites"
export DEBIAN_FRONTEND=noninteractive
apt-get update
apt-get install -y ca-certificates curl gnupg openssl rsync nginx certbot python3-certbot-nginx

log "Installing Node.js 24 through nvm"
export NVM_DIR=/opt/nvm
if [[ ! -s "${NVM_DIR}/nvm.sh" ]]; then
  mkdir -p "${NVM_DIR}"
  curl --fail --silent --show-error --location https://raw.githubusercontent.com/nvm-sh/nvm/v0.42.0/install.sh | PROFILE=/dev/null NVM_DIR="${NVM_DIR}" bash
fi
# shellcheck disable=SC1091
source "${NVM_DIR}/nvm.sh"
nvm install 24
nvm alias default 24 >/dev/null
nvm use 24 >/dev/null
ln -sfn "$(command -v node)" /usr/local/bin/node
ln -sfn "$(command -v npm)" /usr/local/bin/npm
ln -sfn "$(command -v npx)" /usr/local/bin/npx

log "Installing MongoDB Community Server ${MONGO_VERSION}"
install -d -m 0755 /etc/apt/keyrings
curl --fail --silent --show-error --location "https://pgp.mongodb.com/server-${MONGO_MAJOR}.asc" \
  | gpg --dearmor --yes -o "/etc/apt/keyrings/mongodb-server-${MONGO_MAJOR}.gpg"
MONGO_ARCH="$(dpkg --print-architecture)"
cat > "/etc/apt/sources.list.d/mongodb-org-${MONGO_VERSION}.list" <<EOF
deb [ arch=${MONGO_ARCH} signed-by=/etc/apt/keyrings/mongodb-server-${MONGO_MAJOR}.gpg ] https://repo.mongodb.org/apt/ubuntu ${VERSION_CODENAME}/mongodb-org/${MONGO_VERSION} multiverse
EOF
apt-get update
apt-get install -y mongodb-org

log "Preparing MongoDB as a single-node replica set"
MONGO_CONFIG=/etc/mongod.conf
cp -n "${MONGO_CONFIG}" "${MONGO_CONFIG}.contractguard-backup" || true

# This script intentionally refuses to rewrite an existing replication/security
# configuration. That prevents accidentally changing an already-used MongoDB.
if ! grep -Eq '^replication:' "${MONGO_CONFIG}"; then
  cat >> "${MONGO_CONFIG}" <<EOF

replication:
  replSetName: rs0
EOF
elif ! grep -Eq '^  replSetName: rs0$' "${MONGO_CONFIG}"; then
  die "${MONGO_CONFIG} already contains a different replication configuration. Review it manually."
fi

install -o mongodb -g mongodb -m 0400 /dev/null "${MONGO_KEYFILE}"
if ! grep -Eq '^security:' "${MONGO_CONFIG}"; then
  cat >> "${MONGO_CONFIG}" <<EOF

security:
  keyFile: ${MONGO_KEYFILE}
EOF
elif ! grep -Eq "^  keyFile: ${MONGO_KEYFILE//\//\/}$" "${MONGO_CONFIG}"; then
  die "${MONGO_CONFIG} already contains a different security configuration. Review it manually."
fi
openssl rand -base64 756 | tr -d '\n' > "${MONGO_KEYFILE}"
chown mongodb:mongodb "${MONGO_KEYFILE}"
chmod 0400 "${MONGO_KEYFILE}"

systemctl daemon-reload
systemctl enable mongod >/dev/null
systemctl restart mongod

wait_for_mongo() {
  local attempts=30
  until mongosh --quiet --host 127.0.0.1 --eval 'db.adminCommand({ ping: 1 }).ok' 2>/dev/null | grep -q '^1$'; do
    ((attempts--))
    (( attempts > 0 )) || die "MongoDB did not become available."
    sleep 1
  done
}

wait_for_authenticated_mongo() {
  local attempts=30
  until mongosh --quiet --host 127.0.0.1 --username "${MONGODB_ADMIN_USER}" --password "${MONGODB_ADMIN_PASSWORD}" --authenticationDatabase admin --eval 'db.adminCommand({ ping: 1 }).ok' 2>/dev/null | grep -q '^1$'; do
    ((attempts--))
    (( attempts > 0 )) || die "Authenticated MongoDB did not become available."
    sleep 1
  done
}

if [[ -f "${ENV_FILE}" ]]; then
  # shellcheck disable=SC1090
  set -a; source "${ENV_FILE}"; set +a
fi
MONGO_AUTH_READY=0
if [[ -n "${MONGODB_ADMIN_USER:-}" && -n "${MONGODB_ADMIN_PASSWORD:-}" ]] && \
   mongosh --quiet --host 127.0.0.1 --username "${MONGODB_ADMIN_USER}" --password "${MONGODB_ADMIN_PASSWORD}" --authenticationDatabase admin --eval 'db.adminCommand({ ping: 1 }).ok' >/dev/null 2>&1; then
  MONGO_AUTH_READY=1
else
  # The env file can exist from an interrupted first deployment. In that case
  # the localhost exception is still needed to create the first admin user.
  wait_for_mongo
  if [[ -n "${MONGODB_ADMIN_USER:-}" && -n "${MONGODB_ADMIN_PASSWORD:-}" ]] && \
     mongosh --quiet --host 127.0.0.1 --username "${MONGODB_ADMIN_USER}" --password "${MONGODB_ADMIN_PASSWORD}" --authenticationDatabase admin --eval 'db.adminCommand({ ping: 1 }).ok' >/dev/null 2>&1; then
    MONGO_AUTH_READY=1
  fi
fi

if ! grep -Eq '^  authorization: enabled$' "${MONGO_CONFIG}"; then
  log "Initializing the MongoDB replica set"
  mongosh --quiet --host 127.0.0.1 --eval 'try { rs.status(); } catch (_) { rs.initiate({ _id: "rs0", members: [{ _id: 0, host: "127.0.0.1:27017" }] }); }' >/dev/null
  for _ in $(seq 1 30); do
    mongosh --quiet --host 127.0.0.1 --eval 'rs.status().myState' 2>/dev/null | grep -q '^1$' && break
    sleep 1
  done

  log "Creating database credentials"
  if [[ ! -f "${ENV_FILE}" ]]; then
    install -m 0600 /dev/null "${ENV_FILE}"
    cat > "${ENV_FILE}" <<EOF
NODE_ENV=production
PORT=4000
LOG_LEVEL=info
MONGODB_ADMIN_USER=contractguard_admin
MONGODB_ADMIN_PASSWORD=$(openssl rand -hex 32)
MONGODB_APP_USER=contractguard_app
MONGODB_APP_PASSWORD=$(openssl rand -hex 32)
JWT_SECRET=$(openssl rand -hex 48)
EOF
  fi
  # shellcheck disable=SC1090
  set -a; source "${ENV_FILE}"; set +a
  : "${MONGODB_ADMIN_USER:?Missing MONGODB_ADMIN_USER in ${ENV_FILE}}"
  : "${MONGODB_ADMIN_PASSWORD:?Missing MONGODB_ADMIN_PASSWORD in ${ENV_FILE}}"
  : "${MONGODB_APP_USER:?Missing MONGODB_APP_USER in ${ENV_FILE}}"
  : "${MONGODB_APP_PASSWORD:?Missing MONGODB_APP_PASSWORD in ${ENV_FILE}}"

  # A keyFile enables authentication for replica-set members. If this is the
  # first run, the localhost exception permits creation of exactly one user.
  if ! mongosh --quiet --host 127.0.0.1 --username "${MONGODB_ADMIN_USER}" --password "${MONGODB_ADMIN_PASSWORD}" --authenticationDatabase admin --eval 'db.adminCommand({ ping: 1 }).ok' >/dev/null 2>&1; then
    mongosh --quiet --host 127.0.0.1 --eval 'db.getSiblingDB("admin").createUser({ user: process.env.MONGODB_ADMIN_USER, pwd: process.env.MONGODB_ADMIN_PASSWORD, roles: [{ role: "root", db: "admin" }] })' >/dev/null
  fi
  mongosh --quiet --host 127.0.0.1 --username "${MONGODB_ADMIN_USER}" --password "${MONGODB_ADMIN_PASSWORD}" --authenticationDatabase admin --eval 'const app = db.getSiblingDB("contractguard"); if (!app.getUser(process.env.MONGODB_APP_USER)) { app.createUser({ user: process.env.MONGODB_APP_USER, pwd: process.env.MONGODB_APP_PASSWORD, roles: [{ role: "readWrite", db: "contractguard" }] }); }' >/dev/null

  cat >> "${MONGO_CONFIG}" <<EOF
  authorization: enabled
EOF
  systemctl restart mongod
  wait_for_authenticated_mongo
else
  [[ -f "${ENV_FILE}" ]] || die "MongoDB authorization is enabled but ${ENV_FILE} is missing."
  # shellcheck disable=SC1090
  set -a; source "${ENV_FILE}"; set +a
  (( MONGO_AUTH_READY == 1 )) || die "MongoDB authorization is enabled, but the credentials in ${ENV_FILE} are invalid."
fi

: "${MONGODB_ADMIN_USER:?Missing MONGODB_ADMIN_USER in ${ENV_FILE}}"
: "${MONGODB_ADMIN_PASSWORD:?Missing MONGODB_ADMIN_PASSWORD in ${ENV_FILE}}"
: "${MONGODB_APP_USER:?Missing MONGODB_APP_USER in ${ENV_FILE}}"
: "${MONGODB_APP_PASSWORD:?Missing MONGODB_APP_PASSWORD in ${ENV_FILE}}"
: "${JWT_SECRET:?Missing JWT_SECRET in ${ENV_FILE}}"

MONGODB_URI="mongodb://${MONGODB_APP_USER}:${MONGODB_APP_PASSWORD}@127.0.0.1:27017/contractguard?authSource=contractguard&replicaSet=rs0"
# Quote the URI. In particular, the ampersand must not be interpreted as a
# sed replacement token or a shell operator when the env file is sourced.
sed -i '/^MONGODB_URI=/d' "${ENV_FILE}"
printf 'MONGODB_URI="%s"\n' "${MONGODB_URI}" >> "${ENV_FILE}"
if ! grep -q '^FRONTEND_ORIGINS=' "${ENV_FILE}"; then
  printf 'FRONTEND_ORIGINS=https://%s\n' "${DOMAIN}" >> "${ENV_FILE}"
fi
chmod 0600 "${ENV_FILE}"

log "Copying application to ${INSTALL_DIR}"
install -d -m 0755 "${INSTALL_DIR}"
rsync -a --exclude node_modules --exclude dist "${SCRIPT_DIR}/" "${INSTALL_DIR}/"
chown -R root:root "${INSTALL_DIR}"

log "Installing dependencies and building the API"
cd "${INSTALL_DIR}"
# NODE_ENV=production is loaded from the deployment environment, so explicitly
# include build-time dependencies such as TypeScript during this step.
npm ci --include=dev
npm run build
npm prune --omit=dev

if ! id -u contractguard >/dev/null 2>&1; then
  useradd --system --home-dir "${INSTALL_DIR}" --shell /usr/sbin/nologin contractguard
fi
chown -R contractguard:contractguard "${INSTALL_DIR}"

log "Creating systemd service"
cat > "/etc/systemd/system/${SERVICE_NAME}.service" <<EOF
[Unit]
Description=ContractGuard backend API
After=network-online.target mongod.service
Wants=network-online.target
Requires=mongod.service

[Service]
Type=simple
User=contractguard
Group=contractguard
WorkingDirectory=${INSTALL_DIR}
EnvironmentFile=${ENV_FILE}
ExecStart=/usr/local/bin/node ${INSTALL_DIR}/dist/server.js
Restart=on-failure
RestartSec=5
NoNewPrivileges=true
PrivateTmp=true
ProtectSystem=strict
ProtectHome=true
ReadWritePaths=${INSTALL_DIR}

[Install]
WantedBy=multi-user.target
EOF

systemctl daemon-reload
systemctl enable "${SERVICE_NAME}" >/dev/null
systemctl restart "${SERVICE_NAME}"

log "Running deployment smoke checks"
for _ in $(seq 1 30); do
  curl --fail --silent http://127.0.0.1:4000/api/v1/health/live >/dev/null && break
  sleep 1
done
curl --fail --silent http://127.0.0.1:4000/api/v1/health/live >/dev/null || die "ContractGuard live health check failed."
curl --fail --silent http://127.0.0.1:4000/api/v1/health/ready >/dev/null || die "ContractGuard readiness check failed."

log "Configuring Nginx reverse proxy for ${DOMAIN}"
getent ahostsv4 "${DOMAIN}" >/dev/null || die "${DOMAIN} does not resolve yet. Create its DNS A record pointing to this VPS and retry."
cat > "/etc/nginx/sites-available/${SERVICE_NAME}" <<EOF
server {
    listen 80;
    listen [::]:80;
    server_name ${DOMAIN};

    client_max_body_size 1m;

    location / {
        proxy_pass http://127.0.0.1:4000;
        proxy_http_version 1.1;
        proxy_set_header Host \$host;
        proxy_set_header X-Real-IP \$remote_addr;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto \$scheme;
        proxy_read_timeout 60s;
    }
}
EOF
ln -sfn "/etc/nginx/sites-available/${SERVICE_NAME}" "/etc/nginx/sites-enabled/${SERVICE_NAME}"
rm -f /etc/nginx/sites-enabled/default
nginx -t
systemctl enable nginx >/dev/null
systemctl restart nginx

log "Obtaining or renewing the TLS certificate"
certbot --nginx --non-interactive --agree-tos --email "${LETSENCRYPT_EMAIL}" \
  --domains "${DOMAIN}" --redirect
systemctl reload nginx
certbot renew --dry-run

curl --fail --silent --show-error "https://${DOMAIN}/api/v1/health/live" >/dev/null || die "Public HTTPS health check failed. Check DNS and VPS firewall rules for ports 80/443."

log "Deployment complete"
printf 'Service: systemctl status %s\n' "${SERVICE_NAME}"
printf 'Logs:    journalctl -u %s -f\n' "${SERVICE_NAME}"
printf 'Health:  curl https://%s/api/v1/health/live\n' "${DOMAIN}"
