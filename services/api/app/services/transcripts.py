"""Turning a recording into text."""

import asyncio
from collections import Counter
from contextlib import AbstractAsyncContextManager, nullcontext
from uuid import UUID

from app.clients.sarvam import Sarvam, Transcript
from app.core.errors import ApiError
from app.repositories.database import Sessions
from app.services import audio
from app.services.limits import SpeechLimits, count_speech


async def transcribe(
    sarvam: Sarvam,
    sessions: Sessions,
    limits: SpeechLimits,
    reader_id: UUID,
    recording: bytes,
    max_seconds: int,
) -> Transcript:
    parts = await asyncio.to_thread(audio.prepare, recording, max_seconds)
    counted: AbstractAsyncContextManager[None]
    if sarvam.fake:
        # Free, so there is nothing to count
        counted = nullcontext()
    else:
        seconds = sum(audio.seconds(part) for part in parts)
        counted = count_speech(sessions, limits, reader_id, seconds)
    try:
        # If one part fails, the group stops the others, so they do not try again for nothing
        async with counted, asyncio.TaskGroup() as group:
            tasks = [
                group.create_task(sarvam.transcribe(audio.to_wav(part), audio.seconds(part)))
                for part in parts
            ]
    except ExceptionGroup as errors:
        raise errors.exceptions[0] from None

    texts = []
    spoken: Counter[str] = Counter()
    for part, task in zip(parts, tasks, strict=True):
        heard = task.result()
        if heard.text:
            texts.append(heard.text)
            if heard.language:
                spoken[heard.language] += len(part)
    if not texts:
        raise ApiError(422, "no_speech", "We couldn't hear you.")
    # People switch languages while they talk. Use the one they spoke for longest
    language = spoken.most_common(1)[0][0] if spoken else None
    return Transcript(text=" ".join(texts), language=language)
