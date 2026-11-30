# Buat service Render (blueprint) lewat API.
# Kunci API dibaca dari render-key.txt (lokal, tidak ditampilkan / tidak dikirim).
# Isi render-env.txt (opsional) dengan baris KEY=VALUE untuk environment variable.

$ErrorActionPreference = "Continue"
$root = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location $root

$keyFile = Join-Path $root "render-key.txt"
if (-not (Test-Path $keyFile)) {
    throw "render-key.txt belum ada. Buat API key di Render > Account Settings > API Keys, lalu simpan ke file itu."
}
$apiKey = (Get-Content $keyFile -Raw).Trim()
if (-not $apiKey) { throw "render-key.txt kosong." }

$headers = @{
    "Authorization" = "Bearer $apiKey"
    "Accept"        = "application/json"
    "Content-Type"  = "application/json"
}

function Api($method, $path, $body) {
    $uri = "https://api.render.com/v1" + $path
    $params = @{ Method = $method; Uri = $uri; Headers = $headers }
    if ($null -ne $body) { $params.Body = ($body | ConvertTo-Json -Depth 8 -Compress) }
    return Invoke-RestMethod @params
}

Write-Host "Membuat blueprint..." -ForegroundColor Cyan
try {
    $bp = Api "POST" "/blueprints" @{
        name   = "papibros"
        repo   = "https://github.com/lismaawaty/papibros"
        branch = "main"
        path   = "render.yaml"
    }
    $bpId = $bp.blueprint.id
    if (-not $bpId) { $bpId = $bp.id }
    Write-Host "Blueprint dibuat: $bpId" -ForegroundColor Green
} catch {
    Write-Host "Catatan: $($_.Exception.Message)" -ForegroundColor Yellow
}

$service = $null
for ($i = 0; $i -lt 24; $i++) {
    try {
        $list = Api "GET" "/services?limit=20" $null
        foreach ($item in $list) {
            $s = $item.service
            if ($s -and ($s.name -eq "papibros-api" -or $s.repo -match "papibros")) {
                $service = $s
                break
            }
        }
    } catch {}
    if ($service) { break }
    Start-Sleep -Seconds 5
}

if (-not $service) {
    throw "Service belum muncul. Cek status blueprint di dashboard Render."
}

$id = $service.id
Write-Host "Service: $($service.name) ($id)" -ForegroundColor Green

$envFile = Join-Path $root "render-env.txt"
if (Test-Path $envFile) {
    foreach ($line in Get-Content $envFile) {
        $t = $line.Trim()
        if (-not $t -or $t.StartsWith("#")) { continue }
        $idx = $t.IndexOf("=")
        if ($idx -lt 1) { continue }
        $k = $t.Substring(0, $idx).Trim()
        $v = $t.Substring($idx + 1).Trim()
        if (-not $k) { continue }
        try {
            Api "PUT" "/services/$id/env-vars/$k" @{ value = $v } | Out-Null
            Write-Host "env di-set: $k" -ForegroundColor Green
        } catch {
            Write-Host "env gagal: $k" -ForegroundColor Yellow
        }
    }
}

$url = $service.serviceDetails.url
if (-not $url) { $url = "https://$($service.slug).onrender.com" }
Write-Host ""
Write-Host "URL BACKEND: $url" -ForegroundColor Cyan
Write-Host "Pakai URL ini untuk VITE_PUBLIC_API / VITE_PUBLIC_WS di Vercel." -ForegroundColor Yellow
