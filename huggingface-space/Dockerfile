FROM python:3.11-slim

WORKDIR /app
RUN apt-get update && apt-get install -y --no-install-recommends ffmpeg libsndfile1 git && rm -rf /var/lib/apt/lists/*

ARG VOXLOOM_ENGINE=trendyol
ENV VOXLOOM_ENGINE=${VOXLOOM_ENGINE}

RUN pip install --no-cache-dir fastapi uvicorn soundfile numpy torch torchaudio \
    && if [ "$VOXLOOM_ENGINE" = "trendyol" ]; then pip install --no-cache-dir voxcpm; \
       elif [ "$VOXLOOM_ENGINE" = "qwen3" ]; then pip install --no-cache-dir qwen-tts; \
       else pip install --no-cache-dir chatterbox-tts; fi

COPY app.py /app/app.py
EXPOSE 7860
CMD ["uvicorn", "app:app", "--host", "0.0.0.0", "--port", "7860"]
