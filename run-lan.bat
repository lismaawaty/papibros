@echo off
cd /d "%~dp0backend"
start "Papibros Backend LAN" cmd /k ".venv\Scripts\python.exe -m uvicorn app.main:app --host 0.0.0.0 --port 8000"
cd /d "%~dp0frontend"
start "Papibros Frontend LAN" cmd /k "npm run dev -- --host 0.0.0.0"
echo.
echo Buka di laptop lain: http://IP-LAPTOP-INI:5173
echo Cari IP: ipconfig ^| findstr IPv4
echo Backend health: http://IP-LAPTOP-INI:8000/health
echo.
pause
