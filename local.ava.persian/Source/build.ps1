# SPDX-License-Identifier: GPL-3.0-or-later
# Builds engine\recognize.exe (Windows x86_64, MSVC). Needs Rust 1.85+ and the Visual Studio C++ Build Tools.
$ErrorActionPreference = 'Stop'
Push-Location (Join-Path $PSScriptRoot 'recognize-win')
try {
    cargo build --release --locked --target x86_64-pc-windows-msvc --target-dir target
    if ($LASTEXITCODE -ne 0) { throw "cargo build failed (exit code $LASTEXITCODE)" }
    $exe = Join-Path $PSScriptRoot '..\engine\recognize.exe'
    Copy-Item 'target\x86_64-pc-windows-msvc\release\recognize.exe' $exe -Force
    Write-Host "Built $((Resolve-Path $exe).Path)"
} finally {
    Pop-Location
}
