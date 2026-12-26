@echo off
set "HUMEHUB_LOG=C:\Temp\humehub_startup.log"
if not exist C:\Temp mkdir C:\Temp
cd /d "C:\Users\DELL\OneDrive\Desktop\Homehub\database\backend\node"
echo [%date% %time%] Starting HumeHub >> "%HUMEHUB_LOG%"
net start MySQL80 >> "%HUMEHUB_LOG%" 2>&1
node server.js >> "%HUMEHUB_LOG%" 2>&1
echo [%date% %time%] HumeHub process exited with %errorlevel% >> "%HUMEHUB_LOG%"
