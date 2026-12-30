# Industrial Sentinel - PostgreSQL Restore Script
param([Parameter(Mandatory=$true)][string]$BackupFile)
$ErrorActionPreference = "Stop"
if (-not (Test-Path $BackupFile)) { throw "Backup file not found: $BackupFile" }
Write-Host "Starting PostgreSQL restore..." -ForegroundColor Cyan
Get-Content $BackupFile | docker exec -i sentinel-postgres psql -U sentinel -d sentinel
if ($LASTEXITCODE -ne 0) { throw "Restore failed with exit code $LASTEXITCODE" }
Write-Host "Restore complete." -ForegroundColor Green