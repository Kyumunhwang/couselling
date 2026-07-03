@echo off
chcp 65001 >nul
echo ==============================================
echo LIS Counseling SYSTEM - Installation Script
echo ==============================================

echo.
echo [1/2] Installing Backend Dependencies (Python)...
cd backend
echo Creating Virtual Environment...
python -m venv venv
echo Activating Virtual Environment and installing packages...
call venv\Scripts\activate.bat
python -m pip install --upgrade pip
pip install -r requirements.txt
cd ..

echo.
echo [2/2] Installing Frontend Dependencies (Node.js)...
cd frontend
call npm install
cd ..

echo.
echo ==============================================
echo Installation Complete! 
echo You can now run the system by double-clicking 'start.bat'
echo ==============================================
pause
