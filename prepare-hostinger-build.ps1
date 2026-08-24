$ErrorActionPreference = 'Stop'
$rootDir = "c:\Users\anirb\Downloads\Fulbari_restora_Inventory-main\Fulbari_restora_Inventory-main"
$standaloneDir = Join-Path $rootDir ".next\standalone"

Write-Host "Copying public directory to standalone/public..."
if (Test-Path (Join-Path $rootDir "public")) {
    Copy-Item -Path (Join-Path $rootDir "public") -Destination (Join-Path $standaloneDir "public") -Recurse -Force
}

Write-Host "Copying .next/static directory to standalone/.next/static..."
if (Test-Path (Join-Path $rootDir ".next\static")) {
    $destStatic = Join-Path $standaloneDir ".next\static"
    if (-not (Test-Path $destStatic)) {
        New-Item -ItemType Directory -Force -Path $destStatic | Out-Null
    }
    Copy-Item -Path (Join-Path $rootDir ".next\static\*") -Destination $destStatic -Recurse -Force
}

Write-Host "Zipping the standalone directory..."
$zipPath = Join-Path $rootDir "hostinger-build.zip"
if (Test-Path $zipPath) {
    Remove-Item -Path $zipPath -Force
}

Compress-Archive -Path (Join-Path $standaloneDir "*") -DestinationPath $zipPath -Force

Write-Host "Done! Deployment package created at: $zipPath"
