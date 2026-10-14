' Fulbari Restora - Silent POS Printer Bridge Launcher
' Runs the Python printer bridge in the background without showing any command prompt window.

Set WshShell = CreateObject("WScript.Shell")
Set fso = CreateObject("Scripting.FileSystemObject")
scriptDir = fso.GetParentFolderName(WScript.ScriptFullName)
pythonScript = scriptDir & "\scripts\pos-printer-bridge.py"

WshShell.Run "python """ & pythonScript & """", 0, False
