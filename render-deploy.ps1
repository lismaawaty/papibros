# Buat web service backend Render lewat REST API.
# render-key.txt dibaca lokal, tidak pernah ditampilkan.
# render-env.txt berisi baris KEY=VALUE (DATABASE_URL, CORS_ORIGINS).

$ErrorActionPreference = "Continue"
$root = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location $root

$keyFile = Join-Path $root "render-key.txt"
if (-not (Test-Path $keyFile)) { throw "render-key.txt belum ada." }
$apiKey = (Get-Content $keyFile -Raw).Trim()
if (-not $apiKey) { throw "render-key.txt kosong." }

$headers = @{
    "Authorization" = "Bearer $apiKey"
    "Accept"        = "application/json"
    "Content-Type"  = "application/json"
}

function Api($method, $path, $body) {
    $params = @{ Method = $method; Uri = ("https://api.render.com/v1" + $path); Headers = $headers }
    if ($null -ne $body) { $params.Body = ($body | ConvertTo-Json -Depth 10 -Compress) }
    return Invoke-RestMethod @params
}

$owners = Api "GET" "/owners?limit=20" $null
$ownerId = $owners[0].owner.id
if (-not $ownerId) { throw "Tidak bisa membaca workspace Render." }

$envVars = New-Object System.Collections.ArrayList
$envFile = Join-Path $root "render-env.txt"
if (Test-Path $envFile) {
    foreach ($line in Get-Content $envFile) {
        $t = $line.Trim()
        if (-not $t -or $t.StartsWith("#")) { continue }
        $idx = $t.IndexOf("=")
        if ($idx -lt 1) { continue }
        $k = $t.Substring(0, $idx).Trim()
        $v = $t.Substring($idx + 1).Trim()
        if ($k) { [void]$envVars.Add(@{ key = $k; value = $v }) }
    }
}
if (-not ($envVars | Where-Object { $_.key -eq "JWT_SECRET" })) {
    [void]$envVars.Add(@{ key = "JWT_SECRET"; value = ([guid]::NewGuid().ToString("N") + [guid]::NewGuid().ToString("N")) })
}
[void]$envVars.Add(@{ key = "JWT_ALGORITHM"; value = "HS256" })
[void]$envVars.Add(@{ key = "ACCESS_TOKEN_EXPIRE_MINUTES"; value = "1440" })
[void]$envVars.Add(@{ key = "PYTHON_VERSION"; value = "3.12.8" })

$body = @{
    type              = "web_service"
    name              = "papibros-api"
    ownerId           = $ownerId
    repo              = "https://github.com/lismaawaty/papibros"
    branch            = "main"
    rootDir           = "backend"
    autoDeploy        = "yes"
    envVars           = @($envVars)
    serviceDetails    = @{
        runtime          = "python"
        plan             = "free"
        region           = "oregon"
        healthCheckPath  = "/health"
        envSpecificDetails = @{
            buildCommand = "pip install -r requirements.txt"
            startCommand = 'uvicorn app.main:app --host 0.0.0.0 --port $PORT'
        }
    }
}

Write-Host "Membuat web service Render..." -ForegroundColor Cyan
$created = Api "POST" "/services" $body
$service = $created.service
if (-not $service) { throw "Service tidak dibuat: $($created | ConvertTo-Json -Compress -Depth 3)" }

$id = $service.id
$url = $service.serviceDetails.url
if (-not $url) { $url = "https://$($service.slug).onrender.com" }

Write-Host "Service dibuat: $($service.name) ($id)" -ForegroundColor Green
Write-Host ""
Write-Host "URL BACKEND: $url" -ForegroundColor Cyan
Write-Host "Menunggu service live..." -ForegroundColor Cyan

for ($i = 0; $i -lt 36; $i++) {
    Start-Sleep -Seconds 5
    try {
        $r = Invoke-WebRequest -Uri ($url + "/health") -UseBasicParsing -TimeoutSec 10
        if ($r.StatusCode -eq 200) {
            Write-Host "HEALTH OK: $($r.Content)" -ForegroundColor Green
            break
        }
    } catch {}
}

Write-Host ""
Write-Host "Selesai. Pakai URL ini di Vercel:" -ForegroundColor Yellow
Write-Host "VITE_PUBLIC_API = $url" -ForegroundColor Cyan
Write-Host "VITE_PUBLIC_WS = $($url -replace '^https', 'wss')" -ForegroundColor Cyan
