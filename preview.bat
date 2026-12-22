@echo off
title Visage Cosmetics - site preview
rem Opens the Visage Cosmetics site preview on http://localhost:8765
rem (the live camera try-on needs localhost or https, not a double-clicked file)
cd /d "%~dp0"
echo.
echo   The Visage Cosmetics site is starting...
echo   The site will open in your browser in 2 seconds:
echo   http://localhost:8765/index.html
echo.
echo   Keep this window open while you use the site. Close it to stop.
echo.
rem open the browser only after the server has had time to start
start "" /b powershell -NoProfile -WindowStyle Hidden -Command "Start-Sleep -Seconds 2; Start-Process 'http://localhost:8765/index.html'"
python -m http.server 8765 --bind 127.0.0.1
echo.
echo   The server stopped. If you saw an error above, port 8765 may already be in use.
pause
