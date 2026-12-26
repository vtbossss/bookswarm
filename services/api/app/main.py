import asyncio
from collections.abc import AsyncIterator
from contextlib import asynccontextmanager, suppress

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.routes import health, readers, transcripts
from app.api.usage import RecordUsage
from app.clients.fake_sarvam import create_fake_sarvam
from app.clients.sarvam import Sarvam
from app.core.errors import add_error_handlers
from app.core.logs import set_up_logs
from app.core.settings import load_settings
from app.repositories.database import create_engine, create_sessions
from app.schemas.errors import ErrorResponse
from app.services import usage
from app.services.limits import NewGuests, SpeechLimits

set_up_logs()


@asynccontextmanager
async def lifespan(app: FastAPI) -> AsyncIterator[None]:
    settings = load_settings()
    app.state.engine = create_engine(settings.sqlalchemy_url)
    app.state.sessions = create_sessions(app.state.engine)
    app.state.max_recording_seconds = settings.max_recording_seconds
    app.state.speech_limits = SpeechLimits(
        each_reader=settings.daily_speech_seconds_per_reader,
        everyone=settings.daily_speech_seconds,
    )
    app.state.new_guests = NewGuests(settings.daily_guests_per_address)
    if settings.sarvam_mode == "fake":
        app.state.sarvam = create_fake_sarvam(settings.fake_sarvam)
    else:
        app.state.sarvam = Sarvam(settings.sarvam_api_key.get_secret_value())
    await usage.delete_old(app.state.sessions)
    tidying = asyncio.create_task(usage.delete_old_every_day(app.state.sessions))
    yield
    tidying.cancel()
    with suppress(asyncio.CancelledError):
        await tidying
    await app.state.sarvam.close()
    await app.state.engine.dispose()


app = FastAPI(
    title="Blurt API",
    version="0.1.0",
    lifespan=lifespan,
    # Tells the generated app client that every endpoint can answer with an error
    responses={"default": {"model": ErrorResponse, "description": "Error"}},
)
add_error_handlers(app)
# After the error handlers, so it sees their answers
app.add_middleware(RecordUsage)
# Browsers block a web app from calling another address unless that address allows it.
# Keep this after the error handlers, so a browser can read our errors too
app.add_middleware(
    CORSMiddleware,
    allow_origins=load_settings().allowed_origins,
    allow_methods=["GET", "POST", "PATCH", "DELETE"],
    allow_headers=["Authorization", "Content-Type"],
)
app.include_router(health.router)
app.include_router(readers.router)
app.include_router(transcripts.router)
