@echo off
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0update-questions.ps1"
if errorlevel 1 echo Update failed. Check the CSV and error message.
pause