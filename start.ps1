# Starts the tracker at http://localhost:8765/app/ (serves the career-plan folder so the app can read inbox/).
Set-Location $PSScriptRoot
New-Item -ItemType Directory -Force inbox, progress | Out-Null
Start-Process "http://localhost:8765/app/"
python -m http.server 8765 --bind 127.0.0.1
