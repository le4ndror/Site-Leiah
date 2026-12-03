FROM python:3.13-slim
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1 STATE_DIR=/data ROOT_HASH_FILE=/run/secrets/root_hash
WORKDIR /srv/site
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt && useradd --system --uid 10001 site && install -d -o site /data
COPY app.py setup_root.py index.html *.css *.js *.png *.jpeg ./
COPY assets/ assets/
COPY imagens/ imagens/
COPY frames/ frames/
COPY templates/ templates/
USER 10001
EXPOSE 8000
CMD ["gunicorn", "--preload", "--workers=2", "--threads=4", "--bind=0.0.0.0:8000", "app:app"]
