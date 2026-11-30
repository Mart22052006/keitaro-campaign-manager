FROM python:3.13-slim AS dependencies

WORKDIR /app

RUN pip install --no-cache-dir poetry==2.2.1 \
    && python -m venv /opt/venv

ENV VIRTUAL_ENV=/opt/venv \
    PATH="/opt/venv/bin:${PATH}" \
    POETRY_VIRTUALENVS_CREATE=false

COPY pyproject.toml poetry.lock ./
RUN poetry install --only main --no-interaction --no-ansi

FROM python:3.13-slim AS runtime

WORKDIR /app

ENV PATH="/opt/venv/bin:${PATH}" \
    PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1

COPY --from=dependencies /opt/venv /opt/venv
COPY alembic.ini ./
COPY app/backend ./app/backend

RUN useradd --system --user-group app
USER app

EXPOSE 8000

CMD ["sh", "-c", "exec uvicorn app.backend.main:app --host 0.0.0.0 --port 8000 --workers \"${KEITARO_API_WORKERS:-2}\""]
