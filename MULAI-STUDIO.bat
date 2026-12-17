@echo off
title Studio Kantor Virtual AI v26 - Next-Gen AI 2026 (Gemini 4 + Wan 2.2 + LTX-2.5)
cd /d "%~dp0"

echo ====================================================================
echo  Memulai Studio Kantor Virtual AI v26 (Next-Gen AI 2026 Edition)...
echo  [TIPS] Pastikan jendela terminal versi lama sudah DITUTUP lebih dulu!
echo ====================================================================

where node >nul 2>nul
if %errorlevel% neq 0 (
    echo [ERROR] Node.js belum terpasang!
    echo Silakan instal Node.js terlebih dahulu: winget install OpenJS.NodeJS.LTS
    pause
    exit /b 1
)

where ffmpeg >nul 2>nul
if %errorlevel% neq 0 (
    echo [PERINGATAN] FFmpeg belum terbaca di PATH Windows!
    echo Instal lewat PowerShell: winget install Gyan.FFmpeg
    echo Lalu TUTUP semua terminal dan jalankan ulang MULAI-STUDIO.bat.
    echo.
)

if not exist "node_modules\@gradio\client" (
    echo Menginstal / memperbarui paket dependensi, harap tunggu...
    call npm install
)

set "PATH=%~dp0;%PATH%"
node server.js
pause
