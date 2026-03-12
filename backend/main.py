from fastapi import FastAPI, UploadFile, File, HTTPException
from fastapi.staticfiles import StaticFiles
from fastapi.responses import JSONResponse
from pydantic import BaseModel
import speech_recognition as sr
import os
import shutil
import tempfile
from nlp_engine import process_text

app = FastAPI(title="Humana Voice Agent Prototype API")

class TextInput(BaseModel):
    text: str

@app.post("/api/process-text")
async def handle_process_text(input_data: TextInput):
    # Process text using spaCy via NLP engine
    result = process_text(input_data.text)
    return JSONResponse(content=result)

@app.post("/api/process-audio")
async def handle_process_audio(file: UploadFile = File(...)):
    # We expect a WAV file to be sent from the frontend to avoid complex ffmpeg conversion
    try:
        # Save temp file
        temp_file = tempfile.NamedTemporaryFile(delete=False, suffix=".wav")
        shutil.copyfileobj(file.file, temp_file)
        temp_file.close()

        r = sr.Recognizer()
        with sr.AudioFile(temp_file.name) as source:
            audio_data = r.record(source)

        # Use Google's free Web Speech API (supported universally in SpeechRecognition pkg without API keys)
        text = r.recognize_google(audio_data)
        os.unlink(temp_file.name)

        # Process the transcribed text using spaCy via NLP engine
        result = process_text(text)
        return JSONResponse(content=result)

    except sr.UnknownValueError:
        return JSONResponse(content={"error": "Speech Recognition could not understand the audio. Please try again."}, status_code=400)
    except sr.RequestError as e:
        return JSONResponse(content={"error": f"Speech Recognition service error; {e}"}, status_code=500)
    except Exception as e:
        if os.path.exists(temp_file.name):
            os.unlink(temp_file.name)
        return JSONResponse(content={"error": str(e)}, status_code=500)

# Serve static files for frontend UI
frontend_dir = os.path.join(os.path.dirname(__file__), "..", "frontend")
app.mount("/", StaticFiles(directory=frontend_dir, html=True), name="static")

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
