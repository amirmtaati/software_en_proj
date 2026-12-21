ARG BASE_IMAGE_PREFIX=public.ecr.aws/docker/library
FROM ${BASE_IMAGE_PREFIX}/python:3.12-slim AS python-base

# Fetch Bun from the package registry so Docker needs only one base image.
FROM python-base AS bun-amd64
ADD --checksum=sha256:ad27ca7de655a39872dbc6827bb41cd1bdc321eeeacb6d84861d28908784f7b6 \
    https://registry.npmjs.org/@oven/bun-linux-x64/-/bun-linux-x64-1.5.0.tgz /tmp/bun.tgz

FROM python-base AS bun-arm64
ADD --checksum=sha256:ede5afe3192cab3d7cfcb808735136e214ee831e062695aeabec5c056aed9a28 \
    https://registry.npmjs.org/@oven/bun-linux-aarch64/-/bun-linux-aarch64-1.5.0.tgz /tmp/bun.tgz

FROM bun-${TARGETARCH} AS web
RUN tar -xzf /tmp/bun.tgz -C /usr/local --strip-components=1 package/bin/bun
WORKDIR /web
COPY frontend/package.json frontend/bun.lock ./
RUN bun --version && bun install --frozen-lockfile
COPY frontend/ ./
ARG VITE_CLINIC_DEMO=
RUN VITE_API_URL=/api bun --bun run build

FROM python-base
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
