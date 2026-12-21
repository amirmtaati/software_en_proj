ARG BASE_IMAGE_PREFIX=mirror.gcr.io/library

FROM ${BASE_IMAGE_PREFIX}/node:24-bookworm-slim AS web
WORKDIR /web
RUN npm install -g pnpm@11.25.0
COPY frontend/package.json frontend/pnpm-lock.yaml frontend/.npmrc ./
RUN pnpm install --frozen-lockfile
COPY frontend/ ./
RUN VITE_API_URL=/api pnpm run build

FROM ${BASE_IMAGE_PREFIX}/python:3.12-slim
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1 \
    CLINIC_DATABASE=/data/clinic.sqlite3 DJANGO_SETTINGS_MODULE=config.docker
WORKDIR /app
COPY backend/requirements.txt ./
RUN pip install --no-cache-dir -r requirements.txt 'gunicorn>=23,<27' 'whitenoise>=6.8,<7'
COPY --chown=10001:10001 backend/ ./
COPY --from=web --chown=10001:10001 /web/dist /app/dist
RUN python manage.py collectstatic --noinput --verbosity 0 && \
    useradd --uid 10001 --create-home clinic && install -d -o clinic -g clinic /data
USER clinic
EXPOSE 8000
CMD ["sh", "docker-start.sh"]
