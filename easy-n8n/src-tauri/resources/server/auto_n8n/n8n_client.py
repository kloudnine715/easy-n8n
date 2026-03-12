"""Thin wrapper around the n8n public REST API v1."""

from __future__ import annotations

from typing import Any

import httpx

from auto_n8n.config import Settings

API_PREFIX = "/api/v1"
TIMEOUT = 30.0


_ALLOWED_KEYS = {"name", "nodes", "connections", "settings", "staticData"}


class N8nClient:
    def __init__(self, settings: Settings) -> None:
        self._base = settings.n8n_base_url + API_PREFIX
        self._headers = {
            "X-N8N-API-KEY": settings.n8n_api_key,
            "Content-Type": "application/json",
        }

    def _url(self, path: str) -> str:
        return f"{self._base}{path}"

    @staticmethod
    def _clean_workflow(wf: dict) -> dict:
        """Keep only fields that n8n accepts on create/update."""
        return {k: v for k, v in wf.items() if k in _ALLOWED_KEYS}

    def create_workflow(self, workflow: dict) -> dict:
        """POST /workflows – create a new workflow and return the response."""
        resp = httpx.post(
            self._url("/workflows"),
            headers=self._headers,
            json=self._clean_workflow(workflow),
            timeout=TIMEOUT,
        )
        resp.raise_for_status()
        return resp.json()

    def update_workflow(self, workflow_id: str, workflow: dict) -> dict:
        """PUT /workflows/{id} – update an existing workflow."""
        resp = httpx.put(
            self._url(f"/workflows/{workflow_id}"),
            headers=self._headers,
            json=self._clean_workflow(workflow),
            timeout=TIMEOUT,
        )
        resp.raise_for_status()
        return resp.json()

    def activate_workflow(self, workflow_id: str) -> dict:
        """POST /workflows/{id}/activate."""
        resp = httpx.post(
            self._url(f"/workflows/{workflow_id}/activate"),
            headers=self._headers,
            timeout=TIMEOUT,
        )
        resp.raise_for_status()
        return resp.json()

    def deactivate_workflow(self, workflow_id: str) -> dict:
        """POST /workflows/{id}/deactivate."""
        resp = httpx.post(
            self._url(f"/workflows/{workflow_id}/deactivate"),
            headers=self._headers,
            timeout=TIMEOUT,
        )
        resp.raise_for_status()
        return resp.json()

    def list_workflows(self) -> list[dict[str, Any]]:
        """GET /workflows – return all workflows."""
        resp = httpx.get(
            self._url("/workflows"),
            headers=self._headers,
            timeout=TIMEOUT,
        )
        resp.raise_for_status()
        data = resp.json()
        return data.get("data", data) if isinstance(data, dict) else data

    def get_workflow(self, workflow_id: str) -> dict:
        """GET /workflows/{id}."""
        resp = httpx.get(
            self._url(f"/workflows/{workflow_id}"),
            headers=self._headers,
            timeout=TIMEOUT,
        )
        resp.raise_for_status()
        return resp.json()

    def delete_workflow(self, workflow_id: str) -> None:
        """DELETE /workflows/{id}."""
        resp = httpx.delete(
            self._url(f"/workflows/{workflow_id}"),
            headers=self._headers,
            timeout=TIMEOUT,
        )
        resp.raise_for_status()

    def get_executions(self, workflow_id: str, limit: int = 5) -> list[dict[str, Any]]:
        """GET /executions?workflowId={id} – return recent executions."""
        resp = httpx.get(
            self._url("/executions"),
            headers=self._headers,
            params={"workflowId": workflow_id, "limit": limit},
            timeout=TIMEOUT,
        )
        resp.raise_for_status()
        data = resp.json()
        return data.get("data", data) if isinstance(data, dict) else data

    def execute_workflow(self, workflow_id: str) -> dict:
        """POST /workflows/{id}/run – trigger manual execution.

        Returns the execution object (includes id, status, etc.).
        Uses a longer timeout since workflows can take a while.
        """
        resp = httpx.post(
            self._url(f"/workflows/{workflow_id}/run"),
            headers=self._headers,
            json={},
            timeout=120.0,
        )
        resp.raise_for_status()
        return resp.json()

    def get_execution(self, execution_id: str) -> dict:
        """GET /executions/{id} – return full execution data including node outputs."""
        resp = httpx.get(
            self._url(f"/executions/{execution_id}"),
            headers=self._headers,
            params={"includeData": "true"},
            timeout=TIMEOUT,
        )
        resp.raise_for_status()
        return resp.json()

    # ── Credentials ──

    def get_credential_schema(self, cred_type: str) -> dict:
        """GET /credentials/schema/{type} — return JSON Schema for a credential type."""
        resp = httpx.get(
            self._url(f"/credentials/schema/{cred_type}"),
            headers=self._headers,
            timeout=TIMEOUT,
        )
        resp.raise_for_status()
        return resp.json()

    def create_credential(self, name: str, cred_type: str, data: dict) -> dict:
        """POST /credentials — create a new credential in n8n."""
        resp = httpx.post(
            self._url("/credentials"),
            headers=self._headers,
            json={"name": name, "type": cred_type, "data": data},
            timeout=TIMEOUT,
        )
        resp.raise_for_status()
        return resp.json()

    def delete_credential(self, cred_id: str) -> None:
        """DELETE /credentials/{id}."""
        resp = httpx.delete(
            self._url(f"/credentials/{cred_id}"),
            headers=self._headers,
            timeout=TIMEOUT,
        )
        resp.raise_for_status()

    def list_credentials(self) -> list[dict[str, Any]]:
        """GET /credentials — return all credentials (metadata only, no secrets)."""
        resp = httpx.get(
            self._url("/credentials"),
            headers=self._headers,
            timeout=TIMEOUT,
        )
        resp.raise_for_status()
        data = resp.json()
        return data.get("data", data) if isinstance(data, dict) else data

    def health_check(self) -> tuple[bool, str]:
        """Return (reachable, version_string).

        - reachable=True only if the API responds with 2xx (key is valid).
        - Returns version from x-n8n-version header when available.
        - Uses limit=1 to minimize response payload.
        """
        try:
            resp = httpx.get(
                self._url("/workflows"),
                headers=self._headers,
                params={"limit": 1},
                timeout=5.0,
            )
            version = (
                resp.headers.get("x-n8n-version")
                or resp.headers.get("x-powered-by", "")
                or "?"
            )
            if resp.status_code in (401, 403):
                return False, "auth_error"
            if resp.status_code >= 400:
                return False, version
            return True, version
        except httpx.HTTPError:
            return False, "unreachable"
