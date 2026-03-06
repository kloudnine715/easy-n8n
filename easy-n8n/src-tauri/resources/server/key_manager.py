""".env 기반 키 로더."""

from __future__ import annotations

import logging
import os

logger = logging.getLogger(__name__)


def save_local_override(key: str, value: str, env_path: str) -> None:
    """Write or update a single key=value line in the .env file."""
    from pathlib import Path

    path = Path(env_path)
    lines: list[str] = []

    if path.exists():
        lines = path.read_text(encoding="utf-8").splitlines()

    updated = False
    for i, line in enumerate(lines):
        if line.startswith(f"{key}=") or line.startswith(f"{key} ="):
            lines[i] = f"{key}={value}"
            updated = True
            break

    if not updated:
        lines.append(f"{key}={value}")

    path.write_text("\n".join(lines) + "\n", encoding="utf-8")
    os.environ[key] = value
