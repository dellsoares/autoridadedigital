@echo off
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0INSTALAR-BUSCA.ps1"
if errorlevel 1 echo Falha na integracao. Confira a mensagem acima.
pause
