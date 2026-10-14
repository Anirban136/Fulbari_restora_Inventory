@echo off
title Fulbari POS Thermal Printer Bridge
cd /d "%~dp0"
echo ========================================================
echo   Fulbari Restora - POS Thermal Printer Bridge (POS-58)
echo ========================================================
echo.
echo Starting local printer bridge on port 8989...
echo Mode: 1-click silent direct printing (no print dialog)
echo.
echo NOTE: Keep this window open or minimized while POS is in use.
echo ========================================================
echo.
python scripts\pos-printer-bridge.py
pause
