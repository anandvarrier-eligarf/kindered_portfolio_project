' Kindred launcher: runs Kindred.ps1 hidden, bypassing the .ps1 execution policy.
' Usage: wscript.exe Kindred.vbs [customer|hub|therapist|admin|site]
Option Explicit
Dim fso, shell, here, target, cmd
Set fso = CreateObject("Scripting.FileSystemObject")
Set shell = CreateObject("WScript.Shell")
here = fso.GetParentFolderName(WScript.ScriptFullName)
target = "customer"
If WScript.Arguments.Count > 0 Then target = WScript.Arguments(0)
cmd = "powershell.exe -NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File """ & here & "\Kindred.ps1"" -Target " & target
shell.Run cmd, 0, False
