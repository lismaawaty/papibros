# Buat repo GitHub dan push kode. Hanya butuh login browser GitHub CLI.
# Token tidak pernah ditampilkan atau dikirim ke chat.

$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location $root

if (-not (Get-Command gh -ErrorAction SilentlyContinue)) {
    throw "GitHub CLI belum terpasang. Tunggu instalasi selesai lalu jalankan ulang."
}

gh auth status 2>&1 | Out-Null
if ($LASTEXITCODE -ne 0) {
    Write-Host "Buka browser untuk login GitHub..." -ForegroundColor Cyan
    gh auth login --web --git-protocol https
    if ($LASTEXITCODE -ne 0) { throw "Login GitHub gagal." }
}

$user = (gh api user --jq .login).Trim()
if (-not $user) { throw "Tidak bisa membaca username GitHub." }

$name = "papibros"
$full = "$user/$name"

$exists = $true
gh repo view $full 2>&1 | Out-Null
if ($LASTEXITCODE -ne 0) { $exists = $false }

if (-not $exists) {
    Write-Host "Membuat repo private $full ..." -ForegroundColor Cyan
    gh repo create $full --private --confirm 2>&1 | Out-Null
}

$url = "https://github.com/$full.git"
$remote = git remote get-url origin 2>$null
if ($LASTEXITCODE -eq 0 -and $remote) {
    git remote set-url origin $url
} else {
    git remote add origin $url
}

git branch -M main
Write-Host "Push ke $full ..." -ForegroundColor Cyan
git push -u origin main

Write-Host ""
Write-Host "Selesai. Repo: https://github.com/$full" -ForegroundColor Green
Write-Host "Lanjutkan ke Supabase/Render/Vercel untuk deploy cloud." -ForegroundColor Yellow
