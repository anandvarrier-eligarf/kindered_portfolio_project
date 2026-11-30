@echo off
rem Same as Kindred.vbs but from a console: Kindred.cmd [customer|hub|therapist|admin|site]
set "TARGET=%~1"
if "%TARGET%"=="" set "TARGET=customer"
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0Kindred.ps1" -Target %TARGET%
