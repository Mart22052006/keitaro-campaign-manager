from fastapi import FastAPI

from .routes import campaigns, offers, streams


def add_routers(app: FastAPI) -> None:
    app.add_api_route("/", root, methods=["GET"])
    app.include_router(campaigns.router, prefix="/api")
    app.include_router(offers.router, prefix="/api")
    app.include_router(streams.router, prefix="/api")


def root() -> None:
    return None
