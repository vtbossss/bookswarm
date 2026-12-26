"""Count the speech used each day. Each count has a name: a reader's ID, or everyone."""

from collections.abc import Collection, Mapping
from datetime import date

from sqlalchemy import delete, update
from sqlalchemy.dialects.postgresql import insert

from app.repositories.database import Sessions
from app.repositories.tables import SpeechUse


async def add(
    sessions: Sessions, day: date, seconds: float, limits: Mapping[str, float]
) -> str | None:
    """Add to every count, or to none if one would pass its limit. Returns that one's name.

    Postgres checks and adds in one step, so two recordings at the same moment cannot both
    take the last seconds.
    """
    async with sessions() as session:
        for who, limit in limits.items():
            query = (
                insert(SpeechUse)
                .values(day=day, who=who, seconds=seconds)
                .on_conflict_do_update(
                    index_elements=[SpeechUse.day, SpeechUse.who],
                    set_={"seconds": SpeechUse.seconds + seconds},
                    where=SpeechUse.seconds + seconds <= limit,
                )
                .returning(SpeechUse.who)
            )
            if seconds > limit or await session.scalar(query) is None:
                # Leaving without a commit undoes the counts before this one
                return who
        await session.commit()
    return None


async def take_off(sessions: Sessions, day: date, seconds: float, names: Collection[str]) -> None:
    async with sessions.begin() as session:
        # One at a time and in the same order as above, so two requests never block each other
        for who in names:
            await session.execute(
                update(SpeechUse)
                .where(SpeechUse.day == day, SpeechUse.who == who)
                .values(seconds=SpeechUse.seconds - seconds)
            )


async def delete_before(sessions: Sessions, day: date) -> None:
    async with sessions.begin() as session:
        await session.execute(delete(SpeechUse).where(SpeechUse.day < day))
