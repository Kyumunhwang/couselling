@echo off
chcp 65001 >nul
echo ==============================================
echo LIS Counseling SYSTEM - Startup Script
echo ==============================================

echo.
echo Starting Backend Server...
cd backend
start cmd /k "title LIS Backend Server && echo Starting Backend Server... && call venv\Scripts\activate.bat && python -m uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload"
cd ..

echo.
echo Starting Frontend Server...
cd frontend
start cmd /k "title LIS Frontend Server && echo Starting Frontend Server... && npm run dev"
cd ..

echo.
echo ==============================================
echo Both servers are starting in separate windows.
echo.
echo Backend will be available at: http://localhost:8000
echo Frontend will be available at: http://localhost:5173
echo.
echo (You can close this window now. Leave the new windows open while using the system.)
echo ==============================================
pause
