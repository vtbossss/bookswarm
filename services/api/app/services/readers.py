"""Guests: a new reader gets a private token, and the token finds them again. They can also
change their settings."""

import hashlib
import secrets
from dataclasses import dataclass, field
from uuid import UUID

from app.core import usage
from app.repositories import readers
from app.repositories.database import Sessions
from app.repositories.tables import Reader
from app.services.limits import NewGuests

TOKEN_BYTES = 32


@dataclass(frozen=True)
class NewReader:
    reader_id: UUID
    # Hidden if it is ever printed
    token: str = field(repr=False)


async def create(sessions: Sessions, new_guests: NewGuests, address: str) -> NewReader:
    new_guests.add(address)
    token = secrets.token_urlsafe(TOKEN_BYTES)
    reader = await readers.add(sessions, _hash(token))
    usage.current().reader_id = reader.id
    return NewReader(reader_id=reader.id, token=token)


async def find(sessions: Sessions, token: str) -> Reader | None:
    reader = await readers.find_by_token_hash(sessions, _hash(token))
    if reader:
        usage.current().reader_id = reader.id
    return reader


async def change_settings(
    sessions: Sessions, reader: Reader, changes: dict[str, str | None]
) -> Reader:
    """Save only the settings in `changes`, and keep the others."""
    if not changes:
        return reader
    return await readers.update(sessions, reader.id, changes)


def _hash(token: str) -> str:
    # A fast hash is enough: the token is long and random, so nobody can guess it
    return hashlib.sha256(token.encode()).hexdigest()
