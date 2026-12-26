"""Every call to Sarvam AI. Nothing else in the app talks to it."""

import asyncio
import logging
from dataclasses import dataclass
from time import perf_counter

import httpx2

from app.core import usage
from app.core.errors import ApiError
from app.core.usage import Job, Result, SarvamCall, Unit

BASE_URL = "https://api.sarvam.ai"
SPEECH_TO_TEXT_MODEL = "saaras:v4"
TIMEOUT = httpx2.Timeout(20, connect=5)
RETRY_AFTER_SECONDS = 1.0

# Sending a recording again can cost credits twice. So we only do it when Sarvam never got
# the recording, or said it was too busy to start.
NEVER_ARRIVED = (httpx2.ConnectError, httpx2.ConnectTimeout, httpx2.PoolTimeout)
BUSY = {429, 503}

RESULTS: dict[int, Result] = {
    200: "ok",
    400: "refused",
    402: "no_credits",
    403: "wrong_key",
    413: "refused",
    422: "refused",
    429: "busy",
    503: "busy",
}

logger = logging.getLogger(__name__)


@dataclass(frozen=True)
class Transcript:
    text: str
    language: str | None


class Sarvam:
    def __init__(
        self, key: str, transport: httpx2.AsyncBaseTransport | None = None, *, fake: bool = False
    ) -> None:
        self._has_key = bool(key)
        self.fake = fake
        self._http = httpx2.AsyncClient(
            base_url=BASE_URL,
            headers={"api-subscription-key": key},
            timeout=TIMEOUT,
            transport=transport,
        )

    async def close(self) -> None:
        await self._http.aclose()

    async def transcribe(self, wav: bytes, seconds: float) -> Transcript:
        """Turn up to 30 seconds of speech into text, and find its language."""
        response, call = await self._post(
            "/speech-to-text",
            job="speech",
            model=SPEECH_TO_TEXT_MODEL,
            unit="seconds",
            amount=seconds,
            files={"file": ("recording.wav", wav, "audio/wav")},
            # codemix keeps English words in English, and the rest in native script
            data={
                "model": SPEECH_TO_TEXT_MODEL,
                "mode": "codemix",
                "language_code": "unknown",
            },
        )
        if response.status_code in {400, 413, 422}:
            raise ApiError(422, "audio_unreadable", "We couldn't open that recording.")
        if response.status_code != 200:
            raise _unavailable()
        body = response.json()
        call.language = body["language_code"]
        return Transcript(text=body["transcript"].strip(), language=body["language_code"])

    async def _post(
        self,
        path: str,
        *,
        job: Job,
        model: str,
        unit: Unit,
        amount: float,
        files: dict[str, tuple[str, bytes, str]],
        data: dict[str, str],
    ) -> tuple[httpx2.Response, SarvamCall]:
        """Send a request. Try once more only if Sarvam cannot have done the work."""
        if not self._has_key:
            logger.warning("There is no Sarvam key. Run: make config")
            raise _unavailable(retry=False)
        for last_try in (False, True):
            call = SarvamCall(job=job, model=model, fake=self.fake, unit=unit, amount_in=amount)
            try:
                response = await self._send(call, path, files, data)
            except httpx2.TransportError as error:
                logger.warning("No answer from Sarvam: %s", type(error).__name__)
                if last_try or not isinstance(error, NEVER_ARRIVED):
                    raise _unavailable() from None
            else:
                if response.status_code != 200:
                    logger.warning(
                        "Sarvam answered %s: %s", response.status_code, _error_code(response)
                    )
                if last_try or response.status_code not in BUSY:
                    return response, call
            await asyncio.sleep(RETRY_AFTER_SECONDS)
        raise AssertionError("The last try always returns or raises")

    async def _send(
        self,
        call: SarvamCall,
        path: str,
        files: dict[str, tuple[str, bytes, str]],
        data: dict[str, str],
    ) -> httpx2.Response:
        """Send it once, and note how it went, even if we stop waiting for the answer."""
        usage.current().calls.append(call)
        began = perf_counter()
        try:
            response = await self._http.post(path, files=files, data=data)
            call.result = RESULTS.get(response.status_code, "failed")
            return response
        except httpx2.TransportError as error:
            call.result = "unreachable" if isinstance(error, NEVER_ARRIVED) else "no_answer"
            raise
        finally:
            call.milliseconds = round((perf_counter() - began) * 1000)


def _error_code(response: httpx2.Response) -> str:
    """Sarvam's name for the error, or nothing if the answer has another shape."""
    try:
        return str(response.json()["error"]["code"])
    except (ValueError, KeyError, TypeError):
        return ""


def _unavailable(*, retry: bool = True) -> ApiError:
    message = "We can't turn speech into text right now."
    return ApiError(503, "sarvam_unavailable", message, retry=retry)
