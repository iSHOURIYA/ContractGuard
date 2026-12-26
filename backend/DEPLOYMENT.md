# VPS deployment

The included `scripts/deploy-vps.sh` targets a fresh Ubuntu 22.04, 24.04, or 26.04 VPS with `sudo` access. Ubuntu 26.04 uses MongoDB 9.0; the older supported Ubuntu releases use MongoDB 8.0.

From the backend directory:

```bash
chmod +x scripts/deploy-vps.sh
sudo ./scripts/deploy-vps.sh
```

The script installs Node.js 24, MongoDB Community Server, and a single-node MongoDB replica set. It enables MongoDB authentication, creates a least-privilege application user, builds the backend, and registers a `systemd` service named `contractguard`.

## Configuration

The production environment file is created at `/etc/contractguard.env` with mode `0600`. The script preserves it on subsequent deployments so database credentials and the JWT secret remain stable.

Useful overrides:

```bash
sudo INSTALL_DIR=/opt/contractguard/backend MONGO_VERSION=8.0 ./scripts/deploy-vps.sh
```

The API listens on port `4000` by default. MongoDB remains bound to localhost and is not exposed to the network.

## Operations

```bash
sudo systemctl status contractguard
sudo systemctl restart contractguard
sudo journalctl -u contractguard -f
curl http://127.0.0.1:4000/api/v1/health/live
curl http://127.0.0.1:4000/api/v1/health/ready
```

The script intentionally refuses to overwrite an existing non-ContractGuard MongoDB replication or security configuration. Review `/etc/mongod.conf` manually if the VPS already hosts MongoDB.
