@echo off
echo =======================================================
echo     Starting Humana Voice Agent Prototype
echo =======================================================

echo.
echo [1/3] Setting up Python virtual environment...
if not exist venv (
    python -m venv venv
)
call venv\Scripts\activate

echo.
echo [2/3] Installing required packages...
pip install fastapi==0.110.0 uvicorn pydantic python-multipart speechrecognition

echo.
echo [3/3] Starting the Server...
cd backend
echo The server is running at http://localhost:8000
echo Leaving this window open keeps the server alive.
echo Press Ctrl+C to stop the server.
echo.

:: Automatically open browser after 2 seconds
start "" http://localhost:8000

:: Start the application
uvicorn main:app --host 0.0.0.0 --port 8000 --reload

