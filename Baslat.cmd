@echo off
cd /d "%~dp0"
node -e "process.exit(Number(process.versions.node.split('.')[0])>=24?0:1)" 2>nul
if errorlevel 1 (
  echo FixNearby requires Node.js 24 or newer. Install from https://nodejs.org/
  pause
  exit /b 1
)
echo FixNearby - http://127.0.0.1:3080 - Keep this window open.
if exist "Demo\run.mjs" (
  cd /d "%~dp0Demo"
  node run.mjs --open
) else (
  if not exist "node_modules" (
    call npm.cmd ci
    if errorlevel 1 (
      pause
      exit /b 1
    )
  )
  call npm.cmd run dev -- --open
)
if errorlevel 1 pause
