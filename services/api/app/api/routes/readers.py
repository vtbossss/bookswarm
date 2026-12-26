from fastapi import APIRouter, Request, status

from app.api.reader import CurrentReader
from app.schemas.readers import NewReaderResponse, SettingsChange, SettingsResponse
from app.services import readers

router = APIRouter(prefix="/v1")


@router.post("/readers", status_code=status.HTTP_201_CREATED)
async def create_reader(request: Request) -> NewReaderResponse:
    """Start as a guest. The token is shown only this once, so the app must keep it."""
    state = request.app.state
    address = request.client.host if request.client else ""
    reader = await readers.create(state.sessions, state.new_guests, address)
    return NewReaderResponse.model_validate(reader)


@router.get("/me")
async def get_settings(reader: CurrentReader) -> SettingsResponse:
    """The reader's settings. `null` means automatic, which is how everyone starts."""
    return SettingsResponse.model_validate(reader)


@router.patch("/me")
async def change_settings(
    request: Request, reader: CurrentReader, change: SettingsChange
) -> SettingsResponse:
    """Change one setting or both. Leave one out to keep it, or send `null` for automatic."""
    changed = await readers.change_settings(
        request.app.state.sessions, reader, change.model_dump(exclude_unset=True)
    )
    return SettingsResponse.model_validate(changed)
