@echo off
setlocal
set "SCRIPT_DIR=%~dp0"

where node >nul 2>nul
if %errorlevel%==0 (
  if exist "%LOCALAPPDATA%\Programs\Kimi Code\Kimi Code.exe" set "KCM_RUNTIME_EXE=%LOCALAPPDATA%\Programs\Kimi Code\Kimi Code.exe"
  node "%SCRIPT_DIR%scripts\install.mjs" %*
  exit /b %errorlevel%
)

set "ELECTRON="
if exist "%LOCALAPPDATA%\Programs\Kimi Code\Kimi Code.exe" set "ELECTRON=%LOCALAPPDATA%\Programs\Kimi Code\Kimi Code.exe"
if "%ELECTRON%"=="" if exist "C:\Program Files\Kimi Code\Kimi Code.exe" set "ELECTRON=C:\Program Files\Kimi Code\Kimi Code.exe"
if "%ELECTRON%"=="" if exist "D:\kimi_code\Kimi Code\Kimi Code.exe" set "ELECTRON=D:\kimi_code\Kimi Code\Kimi Code.exe"

if "%ELECTRON%"=="" (
  echo 未找到系统 node，也未找到 Kimi Code 客户端程序。
  exit /b 1
)

set "KCM_RUNTIME_EXE=%ELECTRON%"
set "ELECTRON_RUN_AS_NODE=1"
"%ELECTRON%" "%SCRIPT_DIR%scripts\install.mjs" %*
exit /b %errorlevel%
