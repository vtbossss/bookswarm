"""Settings, read from environment variables. Nothing else in the app reads them."""

from typing import Literal

from pydantic import Field, SecretStr, ValidationError
from pydantic_settings import BaseSettings

# "speech" is normal. The others let us see what the app does when something goes wrong
type FakeAnswer = Literal["speech", "silence", "busy", "slow", "unreachable", "no_credits"]


class Settings(BaseSettings):
    database_url: str
    # Hidden if it is ever printed. Empty until someone adds it with `make config`
    sarvam_api_key: SecretStr = SecretStr("")
    # Laptops use the fake. The live server must never put made-up words in a journal
    sarvam_mode: Literal["fake", "real"] = "real"
    fake_sarvam: FakeAnswer = "speech"
    # Web addresses that may call us from a browser, with commas between. None by default
    web_origins: str = ""
    # For the dashboard's own database login. The backend itself never uses it
    dashboard_password: SecretStr = SecretStr("")
    # Agreed in docs/api-contract.md. The app stops recording at the same time
    max_recording_seconds: int = Field(default=180, gt=0)
    # Protect our Sarvam credits. The fake is free, so these two do not count it. 0 turns
    # speech off
    daily_speech_seconds_per_reader: int = Field(default=10 * 60, ge=0)
    daily_speech_seconds: int = Field(default=60 * 60, ge=0)
    # High, because many phones on mobile data can share one address
    daily_guests_per_address: int = Field(default=100, ge=0)

    @property
    def sqlalchemy_url(self) -> str:
        """Same address, with the driver we use added to it."""
        _, _, rest = self.database_url.partition("://")
        return f"postgresql+psycopg://{rest}"

    @property
    def allowed_origins(self) -> list[str]:
        # Browsers never send a slash at the end, so an address with one would never match
        origins = (origin.strip().rstrip("/") for origin in self.web_origins.split(","))
        return [origin for origin in origins if origin]


def load_settings() -> Settings:
    try:
        return Settings()
    except ValidationError as error:
        # Name the settings only. Never show their values.
        names = ", ".join(str(item["loc"][0]).upper() for item in error.errors())
        raise RuntimeError(f"Missing or wrong settings: {names}. Run: make config-check") from None
