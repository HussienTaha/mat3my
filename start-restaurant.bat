@echo off
cd /d %~dp0
start "mat3my-backend" cmd /k "cd backend && npm.cmd run dev"
start "mat3my-frontend" cmd /k "cd frontend && npm.cmd run dev"
timeout /t 5 >nul
start http://localhost:5173
