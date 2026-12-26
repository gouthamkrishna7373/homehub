@echo off
set "BIN=C:\Program Files\MySQL\MySQL Server 8.0\bin\mysqld.exe"
set "INI=C:\ProgramData\MySQL\MySQL Server 8.0\my.ini"
set "INIT=C:\ProgramData\MySQL\MySQL Server 8.0\Uploads\reset_mysql_password.sql"

sc.exe config MySQL80 obj= LocalSystem
reg.exe add "HKLM\SYSTEM\CurrentControlSet\Services\MySQL80" /v ImagePath /t REG_EXPAND_SZ /d "\"%BIN%\" --defaults-file=\"%INI%\" --init-file=\"%INIT%\" --console MySQL80" /f
powershell.exe -NoProfile -Command "Stop-Service -Name MySQL80 -Force"
net start MySQL80
timeout /t 8 /nobreak >nul
powershell.exe -NoProfile -Command "Stop-Service -Name MySQL80 -Force"

reg.exe add "HKLM\SYSTEM\CurrentControlSet\Services\MySQL80" /v ImagePath /t REG_EXPAND_SZ /d "\"%BIN%\" --defaults-file=\"%INI%\" MySQL80" /f
sc.exe config MySQL80 obj= "NT AUTHORITY\NetworkService"
net start MySQL80
