@echo off
title Setup Auto-Start for Fulbari POS Printer Bridge
cd /d "%~dp0"

set "TARGET_VBS=%~dp0start-printer-bridge-silent.vbs"
set "STARTUP_FOLDER=%APPDATA%\Microsoft\Windows\Start Menu\Programs\Startup"
set "SHORTCUT_PATH=%STARTUP_FOLDER%\Fulbari-POS-Printer-Bridge.lnk"

echo ========================================================
echo   Setting up Auto-Start for Fulbari POS Printer Bridge
echo ========================================================
echo.
echo Target script:   %TARGET_VBS%
echo Startup folder:  %STARTUP_FOLDER%
echo.

powershell -Command "$ws = New-Object -ComObject WScript.Shell; $s = $ws.CreateShortcut('%SHORTCUT_PATH%'); $s.TargetPath = 'wscript.exe'; $s.Arguments = '\"%TARGET_VBS%\"'; $s.WorkingDirectory = '%~dp0'; $s.Description = 'Fulbari POS Silent Printer Bridge'; $s.Save()"

if exist "%SHORTCUT_PATH%" (
    echo [SUCCESS] Auto-start configured!
    echo The printer bridge will now automatically start silently whenever you log in.
) else (
    echo [ERROR] Failed to create startup shortcut.
)

echo.
pause
