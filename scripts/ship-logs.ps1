# Industrial Sentinel - Log Shipper (Docker logs -> OpenSearch)
param(
    [string[]]$Services = @("sentinel-api", "sentinel-ai", "sentinel-web"),
    [string]$OpenSearchUrl = "http://localhost:9200",
    [string]$IndexName = "sentinel-logs-$(Get-Date -Format 'yyyy.MM.dd')"
)
$ErrorActionPreference = "Continue"
Write-Host "Shipping logs to OpenSearch..." -ForegroundColor Cyan
foreach ($service in $Services) {
    $logs = docker logs $service --tail 50 2>&1
    $count = 0
    foreach ($line in $logs) {
        if ([string]::IsNullOrWhiteSpace($line)) { continue }
        $severity = "INFO"
        if ($line -match "ERROR|Exception|Failed") { $severity = "ERROR" }
        elseif ($line -match "WARN|Warning") { $severity = "WARN" }
        $doc = @{
            "@timestamp" = (Get-Date -Format "yyyy-MM-ddTHH:mm:ssZ")
            service      = $service
            severity     = $severity
            message      = $line
        } | ConvertTo-Json -Compress
        try {
            Invoke-RestMethod -Uri "$OpenSearchUrl/$IndexName/_doc" -Method Post -Body $doc -ContentType "application/json" -ErrorAction SilentlyContinue | Out-Null
            $count++
        } catch {}
    }
    Write-Host "  $service`: $count logs shipped" -ForegroundColor Gray
}
Write-Host "Log shipping complete." -ForegroundColor Green