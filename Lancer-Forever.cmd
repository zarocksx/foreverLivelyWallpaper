@echo off
cd /d "%~dp0"
echo Forever EU - http://127.0.0.1:8221/
echo Garder cette fenetre ouverte pendant l'utilisation de Lively.
node scripts/serve.mjs
if errorlevel 1 pause
