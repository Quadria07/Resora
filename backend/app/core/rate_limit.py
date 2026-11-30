import time
from collections import defaultdict, deque

from fastapi import HTTPException, Request, status

_WINDOW_SECONDS = 60
_MAX_ATTEMPTS = 20
_attempts: dict[str, deque[float]] = defaultdict(deque)


def check_auth_rate_limit(request: Request) -> None:
    """Enforce a simple sliding-window rate limit per client IP on auth endpoints."""
    client_ip = request.client.host if request.client else "unknown"
    now = time.monotonic()
    bucket = _attempts[client_ip]
    while bucket and (now - bucket[0]) > _WINDOW_SECONDS:
        bucket.popleft()
    if len(bucket) >= _MAX_ATTEMPTS:
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail="Too many authentication attempts. Please wait 60 seconds.",
        )
    bucket.append(now)


def reset_rate_limiter() -> None:
    """Clear in-memory rate limit buckets (used in tests)."""
    _attempts.clear()
