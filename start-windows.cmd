@echo off
setlocal
cd /d "%~dp0" || exit /b 1
if not exist "backend\manage.py" goto wrongfolder
if not exist "frontend\package.json" goto wrongfolder
set "CLINIC_DATABASE=%CD%\.local\clinic.sqlite3"
set "VITE_API_URL=http://127.0.0.1:8000/api"
set "PYTHONUTF8=1"
set "PY=.venv\Scripts\python.exe"
where node.exe >nul 2>&1 || goto neednode
where npm.cmd >nul 2>&1 || goto neednode
node -e "const [m,n]=process.versions.node.split('.').map(Number);process.exit(m>=23 || (m===22 && n>=12) || (m===20 && n>=19) ? 0 : 1)" || goto neednode
if not exist ".local" mkdir ".local"
if not exist ".local" goto failed
if exist "%PY%" goto packages
py -3.12 --version >nul 2>&1 || goto needpython
py -3.12 -m venv .venv || goto failed
:packages
if /i "%~1"=="setup" goto install
if not exist ".local\windows-ready" goto install
if not exist "frontend\node_modules\vite\bin\vite.js" goto install
"%PY%" -c "import django,rest_framework,corsheaders,tzdata" >nul 2>&1 && goto database
:install
echo Installing Python packages...
"%PY%" -m pip install -r backend\requirements.txt tzdata || goto failed
echo Installing frontend packages...
call npm.cmd --prefix frontend install --no-package-lock --no-audit --no-fund || goto failed
type nul > ".local\windows-ready"
:database
echo Checking database...
"%PY%" backend\manage.py migrate --noinput || goto failed
"%PY%" backend\manage.py shell -c "from django.contrib.auth.models import User; from django.core.management import call_command; User.objects.exists() or call_command('seed')" || goto failed
echo Starting Django and Vite. Keep both windows open.
echo Open http://127.0.0.1:5173/login when Vite is ready.
start "Clinic - Django" cmd.exe /d /k .venv\Scripts\python.exe backend\manage.py runserver 127.0.0.1:8000 --noreload
start "Clinic - Vite" /D "frontend" cmd.exe /d /k node node_modules\vite\bin\vite.js --host 127.0.0.1 --port 5173 --strictPort
exit /b 0
:wrongfolder
echo Extract the complete project first. Keep this file beside backend and frontend.
goto failed
:neednode
echo Install Node.js 24 LTS with npm, then reopen the terminal.
goto failed
:needpython
echo Install Python 3.12 with the Windows Python launcher, then reopen the terminal.
:failed
echo Setup stopped. Check the first error above and see docs\windows-fa.md.
pause
exit /b 1
