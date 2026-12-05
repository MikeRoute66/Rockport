@echo off
setlocal
where py >nul 2>&1
if not errorlevel 1 (
    py -3 "%~dp0tools\preview_site.py"
) else (
    python "%~dp0tools\preview_site.py"
)
if errorlevel 1 pause
