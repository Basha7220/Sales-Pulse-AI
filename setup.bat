@echo off
echo ============================================
echo   SalesIQ - Enterprise Analytics Platform
echo   Setup Script
echo ============================================
echo.

echo [1/4] Installing backend dependencies...
cd /d "%~dp0backend"
call npm install
if %errorlevel% neq 0 ( echo ERROR: Backend install failed & pause & exit /b 1 )
echo Backend installed.

echo.
echo [2/4] Installing frontend dependencies...
cd /d "%~dp0frontend"
call npm install
if %errorlevel% neq 0 ( echo ERROR: Frontend install failed & pause & exit /b 1 )
echo Frontend installed.

echo.
echo [3/4] Setup complete!
echo.
echo ============================================
echo   NEXT STEPS:
echo ============================================
echo.
echo  OPTION A - Docker (Recommended):
echo    docker-compose up --build
echo    Then open: http://localhost:3000
echo.
echo  OPTION B - Local Development:
echo    1. Start PostgreSQL and create database 'salesdb'
echo    2. Terminal 1: cd backend ^&^& npm run migrate ^&^& npm run seed
echo    3. Terminal 2: cd backend ^&^& npm run dev
echo    4. Terminal 3: cd frontend ^&^& npm run dev
echo    5. (Optional) Terminal 4: cd ml-service ^&^& pip install -r requirements.txt ^&^& uvicorn app.main:app --reload
echo.
echo  LOGIN CREDENTIALS (after seed):
echo    Admin:      admin@salesplatform.com  /  Admin@12345
echo    Salesperson: ahmed.khan@salesplatform.com  /  Sales@123
echo.
echo ============================================
pause
