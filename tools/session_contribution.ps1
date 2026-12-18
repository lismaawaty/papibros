param(
  [string]$Message = "Sesi kerja Papibros"
)

$ErrorActionPreference = "Continue"

$repo      = Split-Path -Parent $PSScriptRoot
$umlRepo   = Join-Path $repo "docs\uml"
$umlDrive  = Join-Path $repo "uml"
$author    = "lismaawaty"
$authorMail = "lismaawaty@users.noreply.github.com"

$stamp   = Get-Date -Format "yyyy-MM-dd HH:mm:ss"
$session = if ($env:OPENCODE_SESSION_ID) { $env:OPENCODE_SESSION_ID } else { "manual" }
$line    = "- $stamp | sesi $session | $Message"

# Catat sesi di repo utama.
Add-Content -Path (Join-Path $umlRepo "SESSION_LOG.md") -Value $line -Encoding UTF8

# Salin dokumentasi UML ke satu folder kerja di disk D.
if (-not (Test-Path $umlDrive)) { New-Item -ItemType Directory -Force -Path $umlDrive | Out-Null }
Copy-Item (Join-Path $umlRepo "*") -Destination $umlDrive -Recurse -Force
Copy-Item $PSCommandPath -Destination $umlDrive -Force

# Commit + push hanya ke lismaawaty/papibros.
Set-Location $repo
git add docs/uml/SESSION_LOG.md
git diff --cached --quiet
if ($LASTEXITCODE -ne 0) {
  git -c user.name=$author -c user.email=$authorMail commit -m "Session log: $Message"
  git -c user.name=$author -c user.email=$authorMail pull --rebase --autostash origin main
  git push origin main
  Write-Host "Origin (lismaawaty/papibros) terupdate."
} else {
  Write-Host "Origin sudah tidak punya perubahan baru."
}
