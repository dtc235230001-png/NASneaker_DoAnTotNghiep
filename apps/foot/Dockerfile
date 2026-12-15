FROM python:3.12-slim
ENV PYTHONUNBUFFERED=1 \
    PIP_NO_CACHE_DIR=1 \
    OMP_NUM_THREADS=2 \
    MALLOC_ARENA_MAX=2 \
    MALLOC_TRIM_THRESHOLD_=131072
WORKDIR /app

# torch bản CPU trước (bản mặc định kèm CUDA rất nặng)
RUN pip install torch torchvision --index-url https://download.pytorch.org/whl/cpu

COPY requirements.txt .
RUN pip install -r requirements.txt fastapi "uvicorn[standard]" python-multipart \
    && pip uninstall -y opencv-python opencv-python-headless \
    && pip install opencv-python-headless

COPY . .
RUN useradd -m app && chown -R app /app
USER app

EXPOSE 9404
CMD ["uvicorn", "app:app", "--host", "0.0.0.0", "--port", "9404"]
