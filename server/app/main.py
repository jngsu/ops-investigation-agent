from fastapi import FastAPI

from .api.router import api_router

app = FastAPI(title="Ops Investigation Agent")
app.include_router(api_router)
