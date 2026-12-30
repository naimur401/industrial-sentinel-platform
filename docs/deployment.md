# Deployment Guide

## Production Readiness

### Backup & Restore

**Backup:**
powershell
.\\scripts\\backup-db.ps1

- Creates timestamped sentinel-backup-YYYYMMDD-HHMMSS.sql in backups/
- Keeps last 7 backups (auto-cleanup)
- Uses pg_dump --clean --if-exists for safe restore

**Restore (safe test):**
powershell
docker exec sentinel-postgres psql -U sentinel -d sentinel -c "CREATE DATABASE sentinel_test;"
$backupFile = (Get-ChildItem "backups" -Filter "sentinel-backup-*.sql" | Sort-Object LastWriteTime -Descending | Select-Object -First 1).FullName
Get-Content $backupFile | docker exec -i sentinel-postgres psql -U sentinel -d sentinel_test
docker exec sentinel-postgres psql -U sentinel -d sentinel -c "DROP DATABASE sentinel_test;"

### Secret Management
- .env.example committed, .env gitignored
- Production: use AWS Secrets Manager / Docker secrets
- SEED_ADMIN_PASSWORD — required, no default
- JWT_SECRET — minimum 32 chars, change in production

### Database Migration Safety
- All migrations in apps/api/prisma/migrations/
- npx prisma migrate deploy for production
- Rollback: restore from backup before migration if needed

### Health Checks
- GET / (API) — returns Hello World!
- GET /health (AI) — returns models_loaded: 3
- Docker healthchecks: postgres, redis, api

### Rollback
- Docker: docker compose down && docker compose up -d --build
- Database: restore from backup

### Access Restrictions
- All API endpoints behind JwtAuthGuard
- PermissionsGuard for RBAC
- Organization-scoped queries
- Rate limiting: 10/min on auth endpoints
- XSS sanitization on asset inputs

## Docker Compose Services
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
| node-exporter | 9100 | System metrics |

## OpenSearch (Centralized Logs)

| Service | Port | Purpose |
|---|---|---|
| opensearch | 9200 | Log storage + search |
| opensearch-dashboards | 5601 | Log search UI |

**Log Shipping:** .\scripts\ship-logs.ps1
**Index Pattern:** sentinel-logs-*
**Filters:** timestamp, severity, service, keyword
