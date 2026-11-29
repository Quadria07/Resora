import hashlib
import json
from datetime import UTC, datetime

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.entities import AuditEvent

GENESIS_HASH = "0" * 64


def compute_event_hash(
    prev_hash: str,
    assessment_id: str,
    actor_id: str,
    event_type: str,
    payload_json: str,
    created_at_iso: str,
) -> str:
    raw = f"{prev_hash}|{assessment_id}|{actor_id}|{event_type}|{payload_json}|{created_at_iso}"
    return hashlib.sha256(raw.encode("utf-8")).hexdigest()


def append_audit_event(
    db: Session,
    assessment_id: str,
    actor_id: str,
    event_type: str,
    payload: dict[str, object],
) -> AuditEvent:
    """Append a hash-chained audit event inside the caller's DB transaction."""
    last_event = db.scalar(
        select(AuditEvent)
        .where(AuditEvent.assessment_id == assessment_id)
        .order_by(AuditEvent.created_at.desc(), AuditEvent.id.desc())
        .limit(1)
    )
    prev_hash = last_event.event_hash if last_event else GENESIS_HASH
    created_at = datetime.now(UTC)
    payload_json = json.dumps(payload, sort_keys=True, separators=(",", ":"))
    event_hash = compute_event_hash(
        prev_hash=prev_hash,
        assessment_id=assessment_id,
        actor_id=actor_id,
        event_type=event_type,
        payload_json=payload_json,
        created_at_iso=created_at.isoformat(),
    )
    event = AuditEvent(
        assessment_id=assessment_id,
        actor_id=actor_id,
        event_type=event_type,
        payload_json=payload_json,
        prev_hash=prev_hash,
        event_hash=event_hash,
        created_at=created_at,
    )
    db.add(event)
    return event


def verify_audit_chain(events: list[AuditEvent]) -> list[tuple[AuditEvent, bool]]:
    """Recompute each event's SHA-256 link in chronological order."""
    results: list[tuple[AuditEvent, bool]] = []
    expected_prev = GENESIS_HASH
    for ev in events:
        ts = ev.created_at
        if ts.tzinfo is None:
            ts = ts.replace(tzinfo=UTC)
        expected_hash = compute_event_hash(
            prev_hash=expected_prev,
            assessment_id=ev.assessment_id,
            actor_id=ev.actor_id,
            event_type=ev.event_type,
            payload_json=ev.payload_json,
            created_at_iso=ts.isoformat(),
        )
        valid = ev.prev_hash == expected_prev and ev.event_hash == expected_hash
        results.append((ev, valid))
        expected_prev = ev.event_hash
    return results
