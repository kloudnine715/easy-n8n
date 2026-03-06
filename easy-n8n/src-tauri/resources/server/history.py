"""Local generation history stored as JSONL (newest-first on read)."""

from __future__ import annotations

import json
import uuid
from datetime import datetime
from pathlib import Path

DATA_DIR = Path(__file__).parent / "data"
HISTORY_FILE = DATA_DIR / "history.jsonl"


def _ensure_dir() -> None:
    DATA_DIR.mkdir(parents=True, exist_ok=True)


def save(
    *,
    request: str,
    workflow: dict,
    model: str,
    deployed: bool = False,
    n8n_workflow_id: str | None = None,
) -> dict:
    """Append a new history entry and return it."""
    _ensure_dir()
    entry = {
        "id": str(uuid.uuid4()),
        "created_at": datetime.now().isoformat(),
        "request": request[:200],  # truncate for display
        "workflow_name": workflow.get("name", "Untitled"),
        "workflow": workflow,
        "model": model,
        "deployed": deployed,
        "n8n_workflow_id": n8n_workflow_id,
    }
    with HISTORY_FILE.open("a", encoding="utf-8") as f:
        f.write(json.dumps(entry, ensure_ascii=False) + "\n")
    return entry


def list_all(limit: int = 50) -> list[dict]:
    """Return history entries, newest first, up to *limit*."""
    _ensure_dir()
    if not HISTORY_FILE.exists():
        return []
    entries: list[dict] = []
    with HISTORY_FILE.open("r", encoding="utf-8") as f:
        for line in f:
            line = line.strip()
            if line:
                try:
                    entries.append(json.loads(line))
                except json.JSONDecodeError:
                    continue
    return list(reversed(entries))[:limit]


def get_one(entry_id: str) -> dict | None:
    """Return a single entry by id, or None if not found."""
    for entry in list_all(limit=9999):
        if entry["id"] == entry_id:
            return entry
    return None


def delete(entry_id: str) -> bool:
    """Delete an entry by id. Returns True if found and removed."""
    _ensure_dir()
    if not HISTORY_FILE.exists():
        return False
    all_entries = list_all(limit=9999)
    original = len(all_entries)
    remaining = [e for e in all_entries if e["id"] != entry_id]
    if len(remaining) == original:
        return False
    _rewrite(remaining)
    return True


def mark_deployed(entry_id: str, n8n_workflow_id: str) -> None:
    """Update the deployed flag and n8n_workflow_id for an entry."""
    all_entries = list_all(limit=9999)
    for entry in all_entries:
        if entry["id"] == entry_id:
            entry["deployed"] = True
            entry["n8n_workflow_id"] = n8n_workflow_id
            break
    _rewrite(all_entries)


def clear_all() -> int:
    """Remove all history entries. Returns count deleted."""
    _ensure_dir()
    if not HISTORY_FILE.exists():
        return 0
    all_entries = list_all(limit=9999)
    count = len(all_entries)
    HISTORY_FILE.write_text("", encoding="utf-8")
    return count


def _rewrite(entries: list[dict]) -> None:
    """Write entries to disk in oldest-first order."""
    with HISTORY_FILE.open("w", encoding="utf-8") as f:
        for entry in reversed(entries):
            f.write(json.dumps(entry, ensure_ascii=False) + "\n")
