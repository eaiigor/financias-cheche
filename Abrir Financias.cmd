@echo off
rem Abre o Financias do Cheche. Fechar esta janela desliga o app.
chcp 65001 >nul
title Financias do Cheché (feche esta janela para desligar)
cd /d "%~dp0"
set "PATH=C:\Program Files\nodejs;%PATH%"

where node >nul 2>nul
if errorlevel 1 (
  echo Node.js nao encontrado. Instale em https://nodejs.org e tente de novo.
  pause
  exit /b 1
)

if not exist node_modules (
  echo Instalando dependencias, so na primeira vez...
  call npm install || goto erro
)

rem So recompila se algum arquivo do app mudou depois do ultimo build.
powershell -NoProfile -Command "if (-not (Test-Path .next\BUILD_ID)) { exit 1 }; $b = (Get-Item .next\BUILD_ID).LastWriteTime; $m = Get-ChildItem src, drizzle, package.json, next.config.* -Recurse -File -ErrorAction SilentlyContinue | Where-Object { $_.LastWriteTime -gt $b } | Select-Object -First 1; if ($m) { exit 1 } else { exit 0 }"
if errorlevel 1 (
  echo Preparando o app, leva uns segundos...
  call npm run build || goto erro
)

echo.
echo  Financias do Cheché ligado.
echo  No PC:     http://localhost:3000
for /f "tokens=2 delims=:" %%i in ('ipconfig ^| findstr /c:"IPv4" ^| findstr /c:"192.168."') do (
  for /f "tokens=* delims= " %%j in ("%%i") do echo  No iPhone, Wi-Fi de casa:  http://%%j:3000
)
if exist "C:\Program Files\Tailscale\tailscale.exe" (
  for /f "usebackq delims=" %%t in (`"C:\Program Files\Tailscale\tailscale.exe" ip -4 2^>nul`) do echo  De qualquer lugar, com o Tailscale ligado no iPhone: http://%%t:3000
)
echo.
echo  Para desligar, feche esta janela.
echo.

start "" cmd /c "timeout /t 3 >nul & start http://localhost:3000"
call npm run start
goto fim

:erro
echo.
echo Algo deu errado. Veja a mensagem acima.
pause

:fim
