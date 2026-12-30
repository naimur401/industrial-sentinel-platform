# Industrial Sentinel - PostgreSQL Backup Script
param(
    [string]$BackupDir = "E:\industrial-sentinel\backups",
    [string]$Timestamp = (Get-Date -Format "yyyyMMdd-HHmmss")
)
$ErrorActionPreference = "Stop"
New-Item -ItemType Directory -Force -Path $BackupDir | Out-Null
$backupFile = Join-Path $BackupDir "sentinel-backup-$Timestamp.sql"
Write-Host "Starting PostgreSQL backup..." -ForegroundColor Cyan
Write-Host "Backup file: $backupFile" -ForegroundColor Gray
docker exec sentinel-postgres pg_dump -U sentinel -d sentinel --clean --if-exists > $backupFile
if ($LASTEXITCODE -ne 0) { throw "Backup failed with exit code $LASTEXITCODE" }
$size = (Get-Item $backupFile).Length
Write-Host "Backup successful: $([math]::Round($size / 1KB, 2)) KB" -ForegroundColor Green
$oldBackups = Get-ChildItem $BackupDir -Filter "sentinel-backup-*.sql" |
    Sort-Object LastWriteTime -Descending | Select-Object -Skip 7
foreach ($old in $oldBackups) {
    Remove-Item $old.FullName -Force
    Write-Host "Removed old backup: $($old.Name)" -ForegroundColor Yellow
}
Write-Host "Backup complete." -ForegroundColor Green