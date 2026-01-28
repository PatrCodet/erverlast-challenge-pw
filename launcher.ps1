# =============================================================================
# launcher.ps1 - Vision of Language: Quick Launcher
# Fast path: if .exe exists, start it immediately.
# Otherwise delegate to setup.ps1.
# =============================================================================

$ErrorActionPreference = "Stop"

$projectRoot = $PSScriptRoot
$exePath     = Join-Path $projectRoot "src-tauri\target\release\vision-of-language.exe"
$nodeModules = Join-Path $projectRoot "node_modules"
$setupScript = Join-Path $projectRoot "setup.ps1"
$logFile     = Join-Path $projectRoot "launcher.log"

function Write-Log {
    param([string]$msg)
    $ts = Get-Date -Format "yyyy-MM-dd HH:mm:ss"
    Add-Content -Path $logFile -Value "[$ts] $msg" -ErrorAction SilentlyContinue
}

function Show-Balloon {
    param([string]$Title, [string]$Text)
    try {
        Add-Type -AssemblyName System.Windows.Forms -ErrorAction SilentlyContinue
        $notify = New-Object System.Windows.Forms.NotifyIcon
        $notify.Icon = [System.Drawing.SystemIcons]::Information
        $notify.Visible = $true
        $notify.ShowBalloonTip(5000, $Title, $Text, [System.Windows.Forms.ToolTipIcon]::Info)
        Start-Sleep -Milliseconds 500
        $notify.Dispose()
    } catch {
        # Balloon is best-effort; ignore failures
    }
}

function Show-ErrorDialog {
    param([string]$msg)
    try {
        Add-Type -AssemblyName System.Windows.Forms -ErrorAction SilentlyContinue
        [System.Windows.Forms.MessageBox]::Show(
            $msg,
            "Vision of Language - Error",
            [System.Windows.Forms.MessageBoxButtons]::OK,
            [System.Windows.Forms.MessageBoxIcon]::Error
        ) | Out-Null
    } catch {
        # Fallback: just log
    }
}

# =============================================================================
# Fast path: exe exists -> launch immediately
# =============================================================================
if (Test-Path $exePath) {
    Write-Log "Starting existing executable"
    Start-Process -FilePath $exePath
    exit 0
}

# =============================================================================
# No node_modules -> run full setup (visible, new window)
# =============================================================================
if (-not (Test-Path $nodeModules)) {
    Write-Log "node_modules missing - launching setup.ps1"
    if (-not (Test-Path $setupScript)) {
        $errMsg = "setup.ps1 not found at $setupScript"
        Write-Log "ERROR: $errMsg"
        Show-ErrorDialog $errMsg
        exit 1
    }
    Start-Process powershell.exe -ArgumentList @(
        "-ExecutionPolicy", "Bypass",
        "-NoExit",
        "-File", "`"$setupScript`""
    )
    exit 0
}

# =============================================================================
# node_modules present but no exe -> run setup.ps1 in visible window to build
# =============================================================================
Write-Log "Executable missing - launching setup.ps1 for build"
if (-not (Test-Path $setupScript)) {
    $errMsg = "setup.ps1 not found at $setupScript"
    Write-Log "ERROR: $errMsg"
    Show-ErrorDialog $errMsg
    exit 1
}
Start-Process powershell.exe -ArgumentList @(
    "-ExecutionPolicy", "Bypass",
    "-NoExit",
    "-File", "`"$setupScript`""
)
exit 0
