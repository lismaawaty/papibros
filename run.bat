@echo off
cd /d "%~dp0backend"
start "Papibros Backend" cmd /k "python -m uvicorn app.main:app --host 127.0.0.1 --port 8000"
cd /d "%~dp0frontend"
start "Papibros Frontend" cmd /k "npm run dev"
echo Backend: http://127.0.0.1:8000/health
echo Frontend: http://localhost:5173
pause