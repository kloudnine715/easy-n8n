@echo off
setlocal enabledelayedexpansion

REM ============================================================
REM  Easy n8n - 내장 Python 배포판 빌드 스크립트
REM  실행: build_dist.bat  (src-tauri 폴더에서)
REM ============================================================

set RESOURCES=%~dp0resources
set PY_VERSION=3.12.10
set PY_ZIP=python-%PY_VERSION%-embed-amd64.zip
set PY_URL=https://www.python.org/ftp/python/%PY_VERSION%/%PY_ZIP%
set PY_DIR=%RESOURCES%\python
set SERVER_DIR=%RESOURCES%\server
set CLICK_N8N=D:\dev\click-n8n

echo.
echo ===== Easy n8n Build Distribution =====
echo.

REM ── 1. 기존 resources 정리 ─────────────────────────────────
if exist "%PY_DIR%" (
    echo [1/5] Cleaning existing python directory...
    rmdir /s /q "%PY_DIR%"
)
if exist "%SERVER_DIR%" (
    echo [1/5] Cleaning existing server directory...
    rmdir /s /q "%SERVER_DIR%"
)
mkdir "%PY_DIR%" 2>nul
mkdir "%SERVER_DIR%" 2>nul

REM ── 2. 내장 Python 다운로드 + 설치 ────────────────────────
echo [2/5] Downloading Python %PY_VERSION% embeddable...
if not exist "%RESOURCES%\%PY_ZIP%" (
    powershell -Command "Invoke-WebRequest -Uri '%PY_URL%' -OutFile '%RESOURCES%\%PY_ZIP%'"
)
echo        Extracting...
powershell -Command "Expand-Archive -Path '%RESOURCES%\%PY_ZIP%' -DestinationPath '%PY_DIR%' -Force"

REM ── 3. pip 설치 + site-packages 활성화 ─────────────────────
echo [3/5] Installing pip...

REM python312._pth 수정: import site 활성화
for %%f in ("%PY_DIR%\python*._pth") do (
    echo        Enabling site-packages in %%~nxf
    powershell -Command "(Get-Content '%%f') -replace '#import site', 'import site' | Set-Content '%%f'"
)

REM get-pip.py 다운로드 + 실행
if not exist "%RESOURCES%\get-pip.py" (
    powershell -Command "Invoke-WebRequest -Uri 'https://bootstrap.pypa.io/get-pip.py' -OutFile '%RESOURCES%\get-pip.py'"
)
"%PY_DIR%\python.exe" "%RESOURCES%\get-pip.py" --no-warn-script-location

REM ── 4. 의존성 설치 ────────────────────────────────────────
echo [4/5] Installing dependencies...
"%PY_DIR%\python.exe" -m pip install --no-warn-script-location ^
    fastapi uvicorn[standard] httpx python-dotenv

REM ── 5. 서버 코드 복사 ──────────────────────────────────────
echo [5/5] Copying server files...

REM 서버 핵심 파일
copy /y "%CLICK_N8N%\server\app.py" "%SERVER_DIR%\" >nul
copy /y "%CLICK_N8N%\server\history.py" "%SERVER_DIR%\" >nul
copy /y "%CLICK_N8N%\server\key_manager.py" "%SERVER_DIR%\" >nul

REM auto_n8n 패키지 (distribution layout)
xcopy /e /i /y "%CLICK_N8N%\src\auto_n8n" "%SERVER_DIR%\auto_n8n" >nul

REM .env (빈 상태)
copy /y "%CLICK_N8N%\.env.example" "%RESOURCES%\.env" >nul

REM ── 임시 파일 정리 ─────────────────────────────────────────
if exist "%RESOURCES%\%PY_ZIP%" del "%RESOURCES%\%PY_ZIP%"
if exist "%RESOURCES%\get-pip.py" del "%RESOURCES%\get-pip.py"

echo.
echo ===== Build complete! =====
echo   Python:  %PY_DIR%
echo   Server:  %SERVER_DIR%
echo.

REM 용량 확인
powershell -Command "$size = (Get-ChildItem '%RESOURCES%' -Recurse | Measure-Object -Property Length -Sum).Sum / 1MB; Write-Host ('  Total size: {0:N1} MB' -f $size)"
echo.
endlocal
