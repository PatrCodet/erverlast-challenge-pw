$shell = New-Object -ComObject WScript.Shell
$desktop = [Environment]::GetFolderPath("Desktop")
$lnk = $shell.CreateShortcut("$desktop\Vision of Language.lnk")
$lnk.TargetPath = "wscript.exe"
$lnk.Arguments = """C:\everlast\launch.vbs"""
$lnk.WorkingDirectory = "C:\everlast"
$lnk.IconLocation = "C:\everlast\src-tauri\icons\icon.ico,0"
$lnk.Description = "Vision of Language"
$lnk.Save()
Write-Host "Shortcut erstellt!" -ForegroundColor Green
