from __future__ import annotations

import os
from dataclasses import dataclass, field
from pathlib import Path

from dotenv import load_dotenv

PROJECT_ROOT = Path(__file__).resolve().parent.parent.parent
ENV_PATH = PROJECT_ROOT / ".env"


@dataclass(frozen=True)
class Settings:
    llm_model: str = "gpt-5.2"
    openai_api_key: str = ""
    gemini_api_key: str = ""
    anthropic_api_key: str = ""
    gcp_project_id: str = ""
    gcp_location: str = "us-central1"
    n8n_base_url: str = "https://n8n.corp.nwz.cloud"
    n8n_api_key: str = ""

    @property
    def is_vertex_ai(self) -> bool:
        """True when the chosen model uses the vertex_ai/ prefix."""
        return self.llm_model.startswith("vertex_ai/")

    @classmethod
    def load(cls) -> Settings:
        """Load settings from environment / .env file."""
        load_dotenv(ENV_PATH, override=True)
        return cls(
            llm_model=os.getenv("LLM_MODEL", "") or "gpt-4o",
            openai_api_key=os.getenv("OPENAI_API_KEY", "") or "",
            gemini_api_key=os.getenv("GEMINI_API_KEY", "") or "",
            anthropic_api_key=os.getenv("ANTHROPIC_API_KEY", "") or "",
            gcp_project_id=os.getenv("GCP_PROJECT_ID", "") or "",
            gcp_location=os.getenv("GCP_LOCATION", "") or "us-central1",
            n8n_base_url=(os.getenv("N8N_BASE_URL", "") or "https://n8n.corp.nwz.cloud").rstrip("/"),
            n8n_api_key=os.getenv("N8N_API_KEY", "") or "",
        )

    def inject_provider_keys(self) -> None:
        """Push API keys into env for the LLM client."""
        _set_if("OPENAI_API_KEY", self.openai_api_key)
        _set_if("GEMINI_API_KEY", self.gemini_api_key)
        _set_if("ANTHROPIC_API_KEY", self.anthropic_api_key)
        _set_if("VERTEXAI_PROJECT", self.gcp_project_id)
        _set_if("VERTEXAI_LOCATION", self.gcp_location)


def _set_if(key: str, value: str) -> None:
    if value:
        os.environ[key] = value
