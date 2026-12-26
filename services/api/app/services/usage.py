"""Numbers for our private dashboard. If saving them fails, readers never notice."""

import asyncio
import logging
from dataclasses import asdict
from datetime import UTC, datetime, timedelta

from sqlalchemy.exc import SQLAlchemyError

from app.core.usage import Usage
from app.repositories import speech_use, usage
from app.repositories.database import Sessions
from app.repositories.tables import RequestRow, SarvamCallRow
from app.services.limits import today

KEEP_FOR = timedelta(days=30)
ONE_DAY_SECONDS = 24 * 60 * 60

logger = logging.getLogger(__name__)


async def save(
    sessions: Sessions, used: Usage, *, endpoint: str, status: int, milliseconds: int
) -> None:
    request = RequestRow(
        reader_id=used.reader_id,
        endpoint=endpoint,
        status=status,
        error_code=used.error_code,
        milliseconds=milliseconds,
    )
    calls = [SarvamCallRow(reader_id=used.reader_id, **asdict(call)) for call in used.calls]
    try:
        await usage.add(sessions, request, calls)
    except SQLAlchemyError:
        logger.warning("Could not save what a request used", exc_info=True)


async def delete_old(sessions: Sessions) -> None:
    try:
        await usage.delete_before(sessions, datetime.now(UTC) - KEEP_FOR)
        await speech_use.delete_before(sessions, today())
    except SQLAlchemyError:
        logger.warning("Could not delete old usage rows", exc_info=True)


async def delete_old_every_day(sessions: Sessions) -> None:
    while True:
        await asyncio.sleep(ONE_DAY_SECONDS)
        await delete_old(sessions)
