"""Daily limits, so a public link cannot use up our Sarvam credits."""

import logging
from collections import Counter
from collections.abc import AsyncIterator
from contextlib import asynccontextmanager
from dataclasses import dataclass
from datetime import UTC, date, datetime, timedelta, timezone
from ipaddress import IPv6Address, ip_address, ip_network
from uuid import UUID

from sqlalchemy.exc import SQLAlchemyError

from app.core import usage
from app.core.errors import ApiError
from app.repositories import speech_use
from app.repositories.database import Sessions

# A new day starts at midnight in India
INDIA = timezone(timedelta(hours=5, minutes=30))
EVERYONE = "everyone"
# Homes and phones get a whole block of IPv6 addresses this size, so count the block as one
IPV6_BLOCK = 64

logger = logging.getLogger(__name__)


@dataclass(frozen=True)
class SpeechLimits:
    """Seconds a day."""

    each_reader: int
    everyone: int


@asynccontextmanager
async def count_speech(
    sessions: Sessions, limits: SpeechLimits, reader_id: UUID, seconds: float
) -> AsyncIterator[None]:
    """Count a recording before Sarvam gets it, or refuse it if it goes over a limit.

    Afterwards, give back the seconds that Sarvam cannot have charged for.
    """
    day = today()
    counts = {str(reader_id): limits.each_reader, EVERYONE: limits.everyone}
    full = await speech_use.add(sessions, day, seconds, counts)
    if full == EVERYONE:
        logger.warning("Everyone together reached today's speech limit")
        raise _over("Blurt has reached its limit for today. You can talk again tomorrow.")
    if full:
        raise _over("That goes over your limit for today. You can talk again tomorrow.")
    try:
        yield
    finally:
        unused = seconds - usage.current().speech_seconds_charged()
        if unused > 0:
            try:
                await speech_use.take_off(sessions, day, unused, counts)
            except SQLAlchemyError:
                # The reader still gets their answer. The count is only a little too high
                logger.warning("Could not give back unused speech", exc_info=True)


class NewGuests:
    """Counts new guests from each internet address.

    Only in memory, so addresses are never saved. Starting the backend again clears it, and it
    works because we run one backend process.
    """

    def __init__(self, each_address: int) -> None:
        self._each_address = each_address
        self._day = today()
        self._counts: Counter[str] = Counter()

    def add(self, address: str) -> None:
        if self._day != today():
            self._day = today()
            self._counts.clear()
        place = _place(address)
        if self._counts[place] >= self._each_address:
            raise _over("Too many new readers started from here today. Try again tomorrow.")
        self._counts[place] += 1


def today() -> date:
    return datetime.now(UTC).astimezone(INDIA).date()


def _place(address: str) -> str:
    try:
        parsed = ip_address(address)
    except ValueError:
        return address
    if isinstance(parsed, IPv6Address):
        return str(ip_network((parsed, IPV6_BLOCK), strict=False))
    return address


def _over(message: str) -> ApiError:
    return ApiError(429, "daily_limit", message)
