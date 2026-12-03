FROM python:3.11-slim

WORKDIR /app
RUN apt-get update && apt-get install -y --no-install-recommends ffmpeg libsndfile1 git && rm -rf /var/lib/apt/lists/*
RUN pip install --no-cache-dir fastapi uvicorn soundfile numpy torch torchaudio chatterbox-tts

COPY app.py /app/app.py
EXPOSE 7860
ENV VOXLOOM_ENGINE=chatterbox
CMD ["uvicorn", "app:app", "--host", "0.0.0.0", "--port", "7860"]
