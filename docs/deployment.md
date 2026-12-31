# Deployment Guide

## 1. Local Deployment (Docker Compose)

### Prerequisites
- Docker Desktop (Windows/Mac) or Docker Engine (Linux)
- Node.js 20+ (for local development)
- 8GB RAM minimum

### Quick Start
powershell
git clone https://github.com/naimur401/industrial-sentinel-platform.git
cd industrial-sentinel-platform
Copy-Item .env.example .env
docker compose up -d
docker compose -f docker-compose.yml -f docker-compose.observability.yml up -d nginx prometheus grafana node-exporter opensearch opensearch-dashboards

### Services (9 containers)
| Service | Port | Purpose |
|---|---|---|
| postgres | 5434 | TimescaleDB |
| redis | 6379 | Cache/Queue |
| api | 3000 | NestJS backend |
| web | 3001 | Next.js frontend |
| ai-engine | 8000 | FastAPI AI |
| nginx | 8080 | Reverse proxy |
| prometheus | 9090 | Metrics |
| grafana | 3002 | Dashboards |
| opensearch | 9200 | Log storage |
| opensearch-dashboards | 5601 | Log search UI |
| node-exporter | 9100 | System metrics |

## 2. Production Deployment (AWS EC2)

### Architecture
- EC2 t3.medium (2 vCPU, 4GB RAM) — Ubuntu 22.04 LTS
- Security Group: ports 22 (SSH), 80 (HTTP), 443 (HTTPS)
- Domain: sentinel.example.com → EC2 Elastic IP
- TLS: Let's Encrypt (Certbot) + Nginx
- Backups: S3 bucket (daily pg_dump)

### Step-by-Step

#### 2.1 Provision EC2
powershell
# AWS CLI
aws ec2 run-instances --image-id ami-0c7217cdde317cfec --instance-type t3.medium --key-name sentinel-key --security-group-ids sg-xxx --subnet-id subnet-xxx --tag-specifications 'ResourceType=instance,Tags=[{Key=Name,Value=industrial-sentinel}]'

#### 2.2 Install Docker
bash
ssh ubuntu@<EC2_IP>
sudo apt update && sudo apt install -y docker.io docker-compose-plugin git
sudo usermod -aG docker ubuntu
newgrp docker

#### 2.3 Clone & Configure
bash
git clone https://github.com/naimur401/industrial-sentinel-platform.git
cd industrial-sentinel-platform
cp .env.example .env
# Edit .env: production secrets, DATABASE_URL, JWT_SECRET
nano .env

#### 2.4 Start Services
bash
docker compose up -d
docker compose -f docker-compose.yml -f docker-compose.observability.yml up -d

#### 2.5 TLS with Let's Encrypt
bash
sudo apt install -y certbot python3-certbot-nginx
sudo certbot --nginx -d sentinel.example.com

#### 2.6 Health Checks
bash
curl http://localhost:3000/
curl http://localhost:8000/health
curl http://localhost:9090/-/healthy

## 3. Secret Management

### Development
- .env.example committed, .env gitignored
- SEED_ADMIN_PASSWORD — required, no default
- JWT_SECRET — minimum 32 chars

### Production
- AWS Secrets Manager or Docker secrets
- Never commit .env to git
- Rotate JWT_SECRET quarterly
- Use IAM roles for S3 access (no hardcoded keys)

## 4. Database Migration Safety

### Development
bash
npx prisma migrate dev --name <migration_name>

### Production
bash
npx prisma migrate deploy
- All migrations in apps/api/prisma/migrations/
- Migration history tracked in _prisma_migrations table
- Rollback: restore from backup before migration if needed

## 5. Backup & Restore

### Backup (automated daily)
powershell
.\scripts\backup-db.ps1
- Creates timestamped sentinel-backup-YYYYMMDD-HHMMSS.sql
- Keeps last 7 backups (auto-cleanup)
- Uses pg_dump --clean --if-exists

### Restore (safe test)
powershell
docker exec sentinel-postgres psql -U sentinel -d sentinel -c "CREATE DATABASE sentinel_test;"
$backupFile = (Get-ChildItem "backups" -Filter "sentinel-backup-*.sql" | Sort-Object LastWriteTime -Descending | Select-Object -First 1).FullName
Get-Content $backupFile | docker exec -i sentinel-postgres psql -U sentinel -d sentinel_test
docker exec sentinel-postgres psql -U sentinel -d sentinel_test -c "\dt"
docker exec sentinel-postgres psql -U sentinel -d sentinel -c "DROP DATABASE sentinel_test;"

### S3 Backup (production)
bash
aws s3 cp backups/sentinel-backup-*.sql s3://sentinel-backups/

## 6. Rollback

### Docker rollback
bash
docker compose down
docker compose up -d --build
# Or revert to previous image tag

### Database rollback
bash
# Restore from backup before migration
.\scripts\restore-db.ps1 -BackupFile backups/sentinel-backup-YYYYMMDD.sql

## 7. Access Restrictions

### Network
- Security Group: only 22, 80, 443 open to public
- All other ports (3000, 3001, 8000, 9090, 3002, 5601, 9200) — internal only
- Nginx reverse proxy on 80/443

### Application
- All API endpoints behind JwtAuthGuard
- PermissionsGuard for RBAC
- Organization-scoped queries (no cross-org access)
- Rate limiting: 10/min on auth endpoints
- XSS sanitization on asset inputs
- MFA/TOTP for admin accounts

## 8. OpenSearch (Centralized Logs)

| Service | Port | Purpose |
|---|---|---|
| opensearch | 9200 | Log storage + search |
| opensearch-dashboards | 5601 | Log search UI |

**Log Shipping:** .\scripts\ship-logs.ps1
**Index Pattern:** sentinel-logs-*
**Filters:** timestamp, severity, service, keyword

## 9. Monitoring & Alerts

- Prometheus: http://localhost:9090 (metrics)
- Grafana: http://localhost:3002 (dashboards, admin/Admin@2026)
- Node Exporter: http://localhost:9100 (system metrics)
- Health checks: Docker healthcheck (postgres, redis, api)

## 10. CI/CD (GitHub Actions)

- .github/workflows/ — lint, type check, unit tests, build, Docker image
- Trigger: push to main / pull request
- Deployment: manual (documented above)

## 11. Standards Referenced

- OWASP Top 10 / ASVS
- NIST Cybersecurity Framework 2.0
- NIST SP 800-207 (Zero Trust)
- IEC 62443 (industrial control systems)
- ISO/IEC 27001
