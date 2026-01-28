# =============================================================================
# setup.ps1 - Vision of Language: Full Setup & Build
# Idempotent - can be run multiple times safely.
# =============================================================================

$ErrorActionPreference = "Stop"

$projectRoot = $PSScriptRoot
$logFile = Join-Path $projectRoot "setup.log"
$exePath = Join-Path $projectRoot "src-tauri\target\release\vision-of-language.exe"

# ---- Logging ----------------------------------------------------------------
Start-Transcript -Path $logFile -Append -Force | Out-Null

function Write-Step {
    param([string]$msg)
    Write-Host ""
    Write-Host "=== $msg ===" -ForegroundColor Cyan
}

function Write-Ok {
    param([string]$msg)
    Write-Host "  [OK] $msg" -ForegroundColor Green
}

function Write-Skip {
    param([string]$msg)
    Write-Host "  [SKIP] $msg" -ForegroundColor Yellow
}

function Write-Fail {
    param([string]$msg)
    Write-Host "  [FAIL] $msg" -ForegroundColor Red
}

# ---- PATH Refresh -----------------------------------------------------------
function Refresh-Path {
    $machine = [Environment]::GetEnvironmentVariable("Path", "Machine")
    $user    = [Environment]::GetEnvironmentVariable("Path", "User")
    $env:PATH = "$machine;$user"
}

# ---- Elevated installer helper ----------------------------------------------
function Invoke-Elevated {
    param(
        [string]$FilePath,
        [string]$ArgumentList,
        [string]$Description
    )
    Write-Host "  Requesting admin rights for: $Description" -ForegroundColor Yellow
    $proc = Start-Process -FilePath $FilePath -ArgumentList $ArgumentList `
        -Verb RunAs -Wait -PassThru
    if ($proc.ExitCode -ne 0) {
        Write-Fail "$Description failed (exit code $($proc.ExitCode))"
        throw "$Description failed"
    }
    Write-Ok "$Description completed"
}

# =============================================================================
# Banner
# =============================================================================
Write-Host ""
Write-Host "  Vision of Language - Setup" -ForegroundColor Magenta
Write-Host "  =========================" -ForegroundColor Magenta
Write-Host ""

# =============================================================================
# 1. Node.js
# =============================================================================
Write-Step "Checking Node.js"

$hasNode = $false
try { $null = Get-Command node -ErrorAction Stop; $hasNode = $true } catch {}

if ($hasNode) {
    $nodeVer = (node --version) 2>&1
    Write-Skip "Node.js already installed ($nodeVer)"
} else {
    Write-Host "  Node.js not found. Installing..." -ForegroundColor Yellow

    $installed = $false

    # Try winget first
    try {
        $null = Get-Command winget -ErrorAction Stop
        Write-Host "  Using winget..." -ForegroundColor Gray
        Invoke-Elevated -FilePath "winget" `
            -ArgumentList "install OpenJS.NodeJS.LTS --accept-source-agreements --accept-package-agreements --silent" `
            -Description "Node.js (winget)"
        $installed = $true
    } catch {
        Write-Host "  winget not available, trying direct download..." -ForegroundColor Yellow
    }

    # Fallback: download MSI
    if (-not $installed) {
        $nodeUrl = "https://nodejs.org/dist/v22.12.0/node-v22.12.0-x64.msi"
        $msiPath = Join-Path $env:TEMP "node-lts.msi"
        Write-Host "  Downloading Node.js MSI..." -ForegroundColor Gray
        Invoke-WebRequest -Uri $nodeUrl -OutFile $msiPath -UseBasicParsing
        Invoke-Elevated -FilePath "msiexec.exe" `
            -ArgumentList "/i `"$msiPath`" /quiet /norestart" `
            -Description "Node.js (MSI)"
    }

    Refresh-Path

    try {
        $null = Get-Command node -ErrorAction Stop
        $nodeVer = (node --version) 2>&1
        Write-Ok "Node.js $nodeVer is now available"
    } catch {
        Write-Fail "Node.js installation succeeded but 'node' not found in PATH."
        Write-Host "  Please restart this script or open a new terminal." -ForegroundColor Red
        throw "Node.js not in PATH after install"
    }
}

# =============================================================================
# 2. Rust
# =============================================================================
Write-Step "Checking Rust"

$hasRust = $false
try { $null = Get-Command rustc -ErrorAction Stop; $hasRust = $true } catch {}

if ($hasRust) {
    $rustVer = (rustc --version) 2>&1
    Write-Skip "Rust already installed ($rustVer)"
} else {
    Write-Host "  Rust not found. Installing via rustup-init.exe..." -ForegroundColor Yellow
    $rustupInit = Join-Path $projectRoot "rustup-init.exe"
    if (-not (Test-Path $rustupInit)) {
        Write-Fail "rustup-init.exe not found at $rustupInit"
        throw "Missing rustup-init.exe"
    }
    # rustup-init doesn't need elevation - installs to user profile
    $proc = Start-Process -FilePath $rustupInit `
        -ArgumentList "--default-toolchain stable --profile minimal -y" `
        -Wait -PassThru -NoNewWindow
    if ($proc.ExitCode -ne 0) {
        Write-Fail "rustup-init failed (exit code $($proc.ExitCode))"
        throw "Rust installation failed"
    }

    Refresh-Path
    # Also add cargo bin directly in case registry hasn't updated yet
    $cargobin = Join-Path $env:USERPROFILE ".cargo\bin"
    if (Test-Path $cargobin) { $env:PATH = "$cargobin;$env:PATH" }

    try {
        $null = Get-Command rustc -ErrorAction Stop
        $rustVer = (rustc --version) 2>&1
        Write-Ok "Rust $rustVer is now available"
    } catch {
        Write-Fail "Rust installation succeeded but 'rustc' not found in PATH."
        throw "Rust not in PATH after install"
    }
}

# =============================================================================
# 3. Visual Studio Build Tools
# =============================================================================
Write-Step "Checking VS Build Tools (C++ workload)"

$hasVS = $false
$vswherePaths = @(
    "${env:ProgramFiles(x86)}\Microsoft Visual Studio\Installer\vswhere.exe"
    "${env:ProgramFiles}\Microsoft Visual Studio\Installer\vswhere.exe"
)
foreach ($vw in $vswherePaths) {
    if (Test-Path $vw) {
        $installations = & $vw -products * -requires Microsoft.VisualStudio.Component.VC.Tools.x86.x64 -property installationPath 2>$null
        if ($installations) { $hasVS = $true; break }
    }
}

if ($hasVS) {
    Write-Skip "VS Build Tools (C++ workload) already installed"
} else {
    Write-Host "  VS Build Tools not found. Installing..." -ForegroundColor Yellow
    $vsBuildTools = Join-Path $projectRoot "vs_buildtools.exe"
    if (-not (Test-Path $vsBuildTools)) {
        Write-Fail "vs_buildtools.exe not found at $vsBuildTools"
        throw "Missing vs_buildtools.exe"
    }
    Invoke-Elevated -FilePath $vsBuildTools `
        -ArgumentList "--quiet --wait --norestart --add Microsoft.VisualStudio.Workload.VCTools --includeRecommended" `
        -Description "VS Build Tools"

    Refresh-Path
    Write-Ok "VS Build Tools installed"
}

# =============================================================================
# 4. npm install
# =============================================================================
Write-Step "Checking node_modules"

$nodeModules = Join-Path $projectRoot "node_modules"
$lockFile    = Join-Path $projectRoot "package-lock.json"

$needInstall = $false
if (-not (Test-Path $nodeModules)) {
    $needInstall = $true
    Write-Host "  node_modules missing" -ForegroundColor Yellow
} elseif ((Test-Path $lockFile) -and
          (Get-Item $lockFile).LastWriteTime -gt (Get-Item $nodeModules).LastWriteTime) {
    $needInstall = $true
    Write-Host "  package-lock.json is newer than node_modules" -ForegroundColor Yellow
}

if ($needInstall) {
    Write-Host "  Running npm install..." -ForegroundColor Gray
    Push-Location $projectRoot
    try {
        cmd /c "npm install"
        if ($LASTEXITCODE -ne 0) { throw "npm install failed (exit code $LASTEXITCODE)" }
        Write-Ok "npm install completed"
    } finally {
        Pop-Location
    }
} else {
    Write-Skip "node_modules up to date"
}

# =============================================================================
# 5. Production Build
# =============================================================================
Write-Step "Building Vision of Language (Production)"

if (Test-Path $exePath) {
    Write-Skip "Executable already exists: $exePath"
    Write-Host "  Delete it manually or run 'npm run tauri:build' to rebuild." -ForegroundColor Gray
} else {
    Write-Host "  Running npm run tauri:build (this may take a while)..." -ForegroundColor Gray
    Push-Location $projectRoot
    try {
        cmd /c "npm run tauri:build"
        if ($LASTEXITCODE -ne 0) { throw "tauri:build failed (exit code $LASTEXITCODE)" }
    } finally {
        Pop-Location
    }

    if (Test-Path $exePath) {
        Write-Ok "Build successful: $exePath"
    } else {
        Write-Fail "Build completed but executable not found at expected path."
        Write-Host "  Check build output for the actual location." -ForegroundColor Red
        throw "Executable not found after build"
    }
}

# =============================================================================
# 6. Desktop Shortcut
# =============================================================================
Write-Step "Creating Desktop Shortcut"

$desktopPath = [Environment]::GetFolderPath("Desktop")
$shortcutPath = Join-Path $desktopPath "Vision of Language.lnk"
$vbsPath = Join-Path $projectRoot "launch.vbs"
$iconPath = Join-Path $projectRoot "src-tauri\icons\icon.ico"

$shell = New-Object -ComObject WScript.Shell
$lnk = $shell.CreateShortcut($shortcutPath)
$lnk.TargetPath = "wscript.exe"
$lnk.Arguments = "`"$vbsPath`""
$lnk.WorkingDirectory = $projectRoot
if (Test-Path $iconPath) {
    $lnk.IconLocation = "$iconPath,0"
}
$lnk.Description = "Vision of Language - Voice to Enriched Text"
$lnk.Save()

Write-Ok "Shortcut created: $shortcutPath"

# =============================================================================
# Done
# =============================================================================
Write-Host ""
Write-Host "  Setup complete!" -ForegroundColor Green
Write-Host "  Double-click 'Vision of Language' on your Desktop to start." -ForegroundColor Green
Write-Host ""

Stop-Transcript | Out-Null
