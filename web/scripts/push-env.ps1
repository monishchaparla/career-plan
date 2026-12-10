# Copies the app's settings from web/.env.local to Vercel (production) and redeploys, so the phone app uses the same keys.
# Run from anywhere:  powershell -File web\scripts\push-env.ps1
# Values are never printed.
$ErrorActionPreference = "Continue"  # vercel prints hints on stderr; failures are caught via $LASTEXITCODE
$web = Split-Path $PSScriptRoot -Parent
Set-Location $web
$names = "GEMINI_API_KEY", "GEMINI_MODEL", "APP_PASSCODE", "NEXT_PUBLIC_GOOGLE_CLIENT_ID", "ALLOWED_EMAILS"
$vals = @{}
foreach ($line in Get-Content .env.local) {
  if ($line -match '^\s*([A-Z_]+)\s*=\s*(.*)$' -and $names -contains $Matches[1]) { $vals[$Matches[1]] = $Matches[2].Trim().Trim('"') }
}
foreach ($n in "GEMINI_API_KEY", "APP_PASSCODE") { if (-not $vals[$n]) { throw "$n is empty in web/.env.local" } }
foreach ($n in $names) {
  if (-not $vals[$n]) { continue }
  vercel env add $n production --value $vals[$n] --force --yes *> $null
  if ($LASTEXITCODE -ne 0) { throw "vercel env add $n failed" }
  Write-Host "set $n"
}
vercel deploy --prod --yes 2>&1 | Select-String "Production URL"
