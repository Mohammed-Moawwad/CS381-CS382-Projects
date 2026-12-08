@echo off
setlocal
title YIC Insights - database installer
echo ============================================
echo  YIC Insights database installer
echo ============================================
echo.
echo Make sure Laragon is running (Start All) before continuing.
echo.

set "MYSQL="
for /d %%d in ("%~dp0..\..\..\..\..\bin\mysql\*") do if exist "%%d\bin\mysql.exe" set "MYSQL=%%d\bin\mysql.exe"
if not defined MYSQL (
  echo Could not find mysql.exe inside your Laragon folder.
  echo Use MySQL Workbench instead: open and run schema.sql, seed.sql, create_app_user.sql in this folder.
  pause
  exit /b 1
)
echo Using: %MYSQL%
echo.

set "PW="
set /p "PW=Type your MySQL root password and press Enter (leave empty if root has no password): "
set "AUTH=--user=root"
if defined PW set "AUTH=--user=root --password=%PW%"

echo.
echo [1/3] Creating tables (schema.sql)...
"%MYSQL%" %AUTH% --default-character-set=utf8mb4 < "%~dp0schema.sql"
if errorlevel 1 goto failed

echo [2/3] Loading sample data (seed.sql)...
"%MYSQL%" %AUTH% --default-character-set=utf8mb4 < "%~dp0seed.sql"
if errorlevel 1 goto failed

echo [3/3] Creating the limited application user (create_app_user.sql)...
"%MYSQL%" %AUTH% --default-character-set=utf8mb4 < "%~dp0create_app_user.sql"
if errorlevel 1 goto failed

echo.
echo Checking the data...
"%MYSQL%" %AUTH% -e "SELECT (SELECT COUNT(*) FROM yic_insights.users) AS users, (SELECT COUNT(*) FROM yic_insights.tickets) AS tickets, (SELECT COUNT(*) FROM yic_insights.feedback) AS feedback;"
echo.
echo DONE. Open http://localhost/MohammedMoawwadh_CS381_CS382/Project/YIC-Service-Portal/
echo Login: student@yic.edu.sa / Student@123  (admin: admin@yic.edu.sa / Admin@123)
pause
exit /b 0

:failed
echo.
echo SOMETHING FAILED. Read the error above. Common causes:
echo   - Laragon MySQL is not started (click Start All)
echo   - Wrong root password
pause
exit /b 1
