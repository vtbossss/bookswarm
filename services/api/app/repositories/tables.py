"""Database tables. After a change here, run `make db-migration name=...`."""

from datetime import date, datetime
from uuid import UUID, uuid4

from sqlalchemy import Date, DateTime, ForeignKey, MetaData, String, func
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column


class Base(DeclarativeBase):
    # Fixed names, so a later migration can find and change these
    metadata = MetaData(
        naming_convention={
            "pk": "pk_%(table_name)s",
            "uq": "uq_%(table_name)s_%(column_0_name)s",
            "ix": "ix_%(table_name)s_%(column_0_name)s",
            "fk": "fk_%(table_name)s_%(column_0_name)s",
        }
    )


class Reader(Base):
    """Someone using Blurt. Everyone starts as a guest: no name, no email."""

    __tablename__ = "readers"

    id: Mapped[UUID] = mapped_column(primary_key=True, default=uuid4)
    # The token itself is never saved
    token_hash: Mapped[str] = mapped_column(String(64), unique=True)
    # Empty means automatic: follow the language the reader speaks
    language: Mapped[str | None]
    script: Mapped[str | None]
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())


class RequestRow(Base):
    """One request, for our private dashboard. Never what was in it."""

    __tablename__ = "requests"

    id: Mapped[UUID] = mapped_column(primary_key=True, default=uuid4)
    # Emptied when the reader is deleted
    reader_id: Mapped[UUID | None] = mapped_column(ForeignKey("readers.id", ondelete="SET NULL"))
    endpoint: Mapped[str]
    status: Mapped[int]
    error_code: Mapped[str | None]
    milliseconds: Mapped[int]
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), index=True
    )


class SarvamCallRow(Base):
    """One call to Sarvam, and how much it used. The names are in core/usage.py."""

    __tablename__ = "sarvam_calls"

    id: Mapped[UUID] = mapped_column(primary_key=True, default=uuid4)
    reader_id: Mapped[UUID | None] = mapped_column(ForeignKey("readers.id", ondelete="SET NULL"))
    job: Mapped[str]
    model: Mapped[str]
    fake: Mapped[bool]
    unit: Mapped[str]
    amount_in: Mapped[float]
    amount_out: Mapped[float | None]
    language: Mapped[str | None]
    result: Mapped[str]
    milliseconds: Mapped[int]
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), index=True
    )


class SpeechUse(Base):
    """Seconds of speech used in a day, for the daily limits. Old days are deleted."""

    __tablename__ = "speech_use"

    day: Mapped[date] = mapped_column(Date, primary_key=True)
    # A reader's ID, or "everyone"
    who: Mapped[str] = mapped_column(primary_key=True)
    seconds: Mapped[float]
