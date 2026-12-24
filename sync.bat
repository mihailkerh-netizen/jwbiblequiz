@echo off
cd /d C:\BibleQuiz
git add -A
git commit -m "update"
git pull --rebase
if errorlevel 1 goto error
git push
if errorlevel 1 goto error
echo.
echo DONE! Wait 1-2 minutes for Vercel.
pause
exit /b
:error
echo.
echo ERROR. Copy the text above and send it.
pause