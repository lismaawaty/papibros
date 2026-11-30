# Deploy Papibros ke cloud (GitHub -> Render + Vercel + Supabase).
# Script ini TIDAK meminta atau menampilkan password/token.
# Isi nilai rahasia langsung di dashboard Supabase / Render / Vercel.

$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location $root

if (-not (Get-Command git -ErrorAction SilentlyContinue)) {
    throw "Git belum terinstal. Install dari https://git-scm.com/download/win lalu jalankan ulang."
}

Write-Host ""
Write-Host "=== 1. Siapkan repo GitHub ===" -ForegroundColor Cyan
Write-Host "Buat repo di https://github.com/new (private, tanpa README)." -ForegroundColor Yellow
$repo = Read-Host "Tempel URL repo, mis. https://github.com/USER/papibros.git"
if (-not $repo -or $repo -notmatch '^https://github\.com/.+\.git$') {
    throw "URL repo tidak valid."
}

if (-not (Test-Path (Join-Path $root ".git"))) {
    git init | Out-Null
}

# .env / .venv / node_modules / dist sudah ditutup oleh .gitignore.
git add -A
$changes = git status --porcelain
if ($changes) {
    git commit -m "Deploy Papibros: online rooms + cyclic stages" | Out-Null
    Write-Host "Commit dibuat." -ForegroundColor Green
} else {
    Write-Host "Tidak ada perubahan baru untuk di-commit." -ForegroundColor Green
}

$remote = git remote get-url origin 2>$null
if ($LASTEXITCODE -eq 0 -and $remote) {
    git remote set-url origin $repo
} else {
    git remote add origin $repo
}

git branch -M main
Write-Host "Push ke GitHub..." -ForegroundColor Cyan
git push -u origin main

Write-Host ""
Write-Host "=== 2. Buka halaman deploy ===" -ForegroundColor Cyan
Write-Host "Ikuti docs/PANDUAN_DAFTAR_DEPLOY.md" -ForegroundColor Yellow
Start-Process "https://supabase.com/dashboard"
Start-Process "https://dashboard.render.com/blueprints"
Start-Process "https://vercel.com/new"

Write-Host ""
Write-Host "Supabase : jalankan database/schema.sql di SQL Editor, salin Session pooler URL." -ForegroundColor Green
Write-Host "Render   : New Blueprint -> pilih repo -> isi DATABASE_URL & CORS_ORIGINS." -ForegroundColor Green
Write-Host "Vercel   : import repo, Root Directory = frontend, isi 4 variabel VITE_." -ForegroundColor Green
Write-Host ""
Write-Host "Selesai. URL Vercel nanti dipakai sebagai VITE_PUBLIC_ORIGIN dan CORS_ORIGINS Render." -ForegroundColor Cyan
