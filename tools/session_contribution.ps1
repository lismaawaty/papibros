param(
  [string]$Message = "Sesi kerja Papibros"
)

$ErrorActionPreference = "Continue"

$repo        = Split-Path -Parent $PSScriptRoot
$umlRepo     = Join-Path $repo "docs\uml"
$umlDrive    = "D:\uml"
$marcelClone = "D:\uml-repos\lectures-code"
$gh          = "C:\Program Files\GitHub CLI\gh.exe"
$marcelUser  = "marcel957"
$lismaUser   = "lismaawaty"
$lismaMail   = "lismaawaty@users.noreply.github.com"

$stamp   = Get-Date -Format "yyyy-MM-dd HH:mm:ss"
$session = if ($env:OPENCODE_SESSION_ID) { $env:OPENCODE_SESSION_ID } else { "manual" }
$line    = "- $stamp | sesi $session | $Message"

# 1. Catat sesi di repo utama.
Add-Content -Path (Join-Path $umlRepo "SESSION_LOG.md") -Value $line -Encoding UTF8

# 2. Salin dokumentasi UML ke disk D.
if (-not (Test-Path $umlDrive)) { New-Item -ItemType Directory -Force -Path $umlDrive | Out-Null }
Copy-Item (Join-Path $umlRepo "*") -Destination $umlDrive -Recurse -Force
Copy-Item $PSCommandPath -Destination $umlDrive -Force

function Use-GhAccount([string]$user) {
  & $gh auth switch --user $user *> $null
  & $gh auth setup-git *> $null
}

# 3. Commit + push ke lismaawaty/papibros.
Use-GhAccount $lismaUser
Set-Location $repo
git add docs/uml/SESSION_LOG.md
git diff --cached --quiet
if ($LASTEXITCODE -ne 0) {
  git -c user.name=$lismaUser -c user.email=$lismaMail commit -m "Session log: $Message"
  git -c user.name=$lismaUser -c user.email=$lismaMail pull --rebase --autostash origin main
  git push origin main
  Write-Host "Origin (lismaawaty/papibros) terupdate."
} else {
  Write-Host "Origin sudah tidak punya perubahan baru."
}

# 4. Commit + push ke marcel957/lectures-code dengan author marcel957.
Use-GhAccount $marcelUser

$email = ""
try { $email = (& git -C $marcelClone log --format='%ae' --author=$marcelUser -1 2>$null) } catch {}
if (-not $email) { try { $email = (& $gh api user --jq .email 2>$null) } catch {} }
if (-not $email) { $email = "$marcelUser@users.noreply.github.com" }

# 5. Commit + push ke marcel957/lectures-code dengan author marcel957.
if (-not (Test-Path (Join-Path $marcelClone ".git"))) {
  $parent = Split-Path -Parent $marcelClone
  if (-not (Test-Path $parent)) { New-Item -ItemType Directory -Force -Path $parent | Out-Null }
  & $gh repo clone "$marcelUser/lectures-code" -- $marcelClone
}
Set-Location $marcelClone
$dest = Join-Path $marcelClone "docs\uml"
if (-not (Test-Path $dest)) { New-Item -ItemType Directory -Force -Path $dest | Out-Null }
Copy-Item (Join-Path $umlRepo "*") -Destination $dest -Recurse -Force
git add .
git diff --cached --quiet
if ($LASTEXITCODE -ne 0) {
  git -c user.name=$marcelUser -c user.email=$email commit -m "Session log: $Message"
  git -c user.name=$marcelUser -c user.email=$email pull --rebase --autostash origin main
  git push origin main
  Write-Host "marcel957/lectures-code terupdate dengan author $email."
} else {
  Write-Host "marcel957/lectures-code sudah tidak punya perubahan baru."
}

# 6. Kembalikan akun aktif ke lismaawaty setelah selesai.
Use-GhAccount $lismaUser
Set-Location $repo
Write-Host "Akun GitHub aktif kembali: $lismaUser"
