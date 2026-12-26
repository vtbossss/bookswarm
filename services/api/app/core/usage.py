"""What one request used. Only numbers and names of things, never what someone said."""

from contextvars import ContextVar
from dataclasses import dataclass, field
from typing import Literal
from uuid import UUID

type Job = Literal["speech", "takeaways", "recap"]
type Unit = Literal["seconds", "characters", "tokens"]
# Sarvam may charge for "ok", and also for "failed", "no_answer" and "stopped", because it had
# the work by then. It does not charge for the others.
type Result = Literal[
    "ok",
    "busy",
    "refused",
    "no_credits",
    "wrong_key",
    "unreachable",
    "failed",
    "no_answer",
    "stopped",
]
MAY_COST: frozenset[Result] = frozenset({"ok", "failed", "no_answer", "stopped"})


@dataclass
class SarvamCall:
    job: Job
    model: str
    # Ready-made answers cost nothing, so they never count as spending
    fake: bool
    unit: Unit
    amount_in: float
    # Only for tokens. The ones Sarvam writes cost more than the ones it reads
    amount_out: float | None = None
    language: str | None = None
    # Until we hear back, we stopped waiting
    result: Result = "stopped"
    milliseconds: int = 0


@dataclass
class Usage:
    reader_id: UUID | None = None
    error_code: str | None = None
    calls: list[SarvamCall] = field(default_factory=list)

    def speech_seconds_charged(self) -> float:
        """How much speech Sarvam may have charged for."""
        return sum(
            call.amount_in
            for call in self.calls
            if call.job == "speech" and call.result in MAY_COST
        )


_current: ContextVar[Usage | None] = ContextVar("usage", default=None)


def start() -> Usage:
    """Begin a new record. Everything this request does from here adds to it."""
    usage = Usage()
    _current.set(usage)
    return usage


def current() -> Usage:
    """This request's record. Outside a request, one that nobody saves."""
    return _current.get() or Usage()
