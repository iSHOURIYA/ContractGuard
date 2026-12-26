# VPS deployment

The included `scripts/deploy-vps.sh` targets a fresh Ubuntu 22.04, 24.04, or 26.04 VPS with `sudo` access. Ubuntu 26.04 uses MongoDB 9.0; the older supported Ubuntu releases use MongoDB 8.0.

Before deployment, create a DNS `A` record for `cgapi.shouriya.tech` pointing to the VPS public IP. Ports `80` and `443` must be allowed in the VPS/cloud firewall.

From the backend directory:

```bash
chmod +x scripts/deploy-vps.sh
sudo DOMAIN=cgapi.shouriya.tech \
  LETSENCRYPT_EMAIL=you@example.com \
  ./scripts/deploy-vps.sh
```

The script installs Node.js 24, MongoDB Community Server, and a single-node MongoDB replica set. It enables MongoDB authentication, creates a least-privilege application user, builds the backend, and registers a `systemd` service named `contractguard`.

## Configuration

The production environment file is created at `/etc/contractguard.env` with mode `0600`. The script preserves it on subsequent deployments so database credentials and the JWT secret remain stable.

Useful overrides:

```bash
sudo INSTALL_DIR=/opt/contractguard/backend MONGO_VERSION=8.0 ./scripts/deploy-vps.sh
```

The Node.js API listens only on `127.0.0.1:4000`. Nginx exposes it through HTTPS at `https://cgapi.shouriya.tech`. MongoDB remains bound to localhost and is not exposed to the network. Certbot configures automatic renewal.

The API allows browser requests only from `https://cg.shouriya.tech`. Additional development origins can be configured as a comma-separated `FRONTEND_ORIGINS` value in `/etc/contractguard.env`.

## Operations

```bash
sudo systemctl status contractguard
sudo systemctl restart contractguard
sudo journalctl -u contractguard -f
curl http://127.0.0.1:4000/api/v1/health/live
curl http://127.0.0.1:4000/api/v1/health/ready
```

## Seed a frontend demo account

The demo script creates or reuses an account, creates four public GET monitors, captures baseline contracts, approves them, and activates the monitors. Credentials are supplied at runtime and are not stored in the repository.

```bash
DEMO_EMAIL=demo@example.com \
DEMO_PASSWORD='DemoPassword123!' \
bash scripts/seed-demo.sh
```

The seeded monitors are Users API, Todos API, HTTPBin JSON API, and Products API. The scheduler begins recording checks after approval.

The deployment script intentionally refuses to overwrite an existing non-ContractGuard MongoDB replication or security configuration. Review `/etc/mongod.conf` manually if the VPS already hosts MongoDB.
