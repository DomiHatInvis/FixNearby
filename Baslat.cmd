@echo off
cd /d "%~dp0Demo"
node -e "process.exit(Number(process.versions.node.split('.')[0])>=24?0:1)" 2>nul
if errorlevel 1 (
  echo FixNearby requires Node.js 24 or newer. Install from https://nodejs.org/
  pause
  exit /b 1
)
echo FixNearby - http://127.0.0.1:3080 - Keep this window open.
node run.mjs --open
if errorlevel 1 pause
