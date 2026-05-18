# IT Assets Dashboard - Start Script
# Run this to launch the app: Right-click -> Run with PowerShell

$nodePath = "C:\tools\node-v20.15.0-win-x64"
if (-not (Test-Path $nodePath)) {
    Write-Host "ERROR: Node.js not found at $nodePath" -ForegroundColor Red
    Write-Host "Please install Node.js from https://nodejs.org" -ForegroundColor Yellow
    Read-Host "Press Enter to exit"
    exit 1
}

$env:PATH = "$nodePath;$env:PATH"
Set-Location $PSScriptRoot

Write-Host ""
Write-Host "  IT Assets Dashboard" -ForegroundColor Cyan
Write-Host "  Starting at http://localhost:3000" -ForegroundColor Green
Write-Host ""
Write-Host "  Login:    admin@itassets.local" -ForegroundColor Yellow
Write-Host "  Password: Admin@1234" -ForegroundColor Yellow
Write-Host ""

& "$nodePath\npm.cmd" run dev
