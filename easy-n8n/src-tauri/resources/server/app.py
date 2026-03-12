"""FastAPI server for auto-n8n desktop app.

Run from project root:
    uvicorn server.app:app --host 127.0.0.1 --port 18765 --reload
"""

from __future__ import annotations

import asyncio
import json
import logging
import os
import sys
from pathlib import Path
from typing import Any, AsyncGenerator

import httpx
from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel

# ── path setup ──────────────────────────────────────────────────────────────
_server_dir = Path(__file__).parent
_root_dir = _server_dir.parent

# Development layout:  root/src/auto_n8n/
# Distribution layout: root/server/auto_n8n/
if (_root_dir / "src" / "auto_n8n").exists():
    sys.path.insert(0, str(_root_dir / "src"))
elif (_server_dir / "auto_n8n").exists():
    sys.path.insert(0, str(_server_dir))
    sys.path.insert(0, str(_root_dir))

from dotenv import load_dotenv  # noqa: E402

load_dotenv(_root_dir / ".env")

from auto_n8n.config import Settings  # noqa: E402
from auto_n8n.generator import generate_workflow  # noqa: E402
from auto_n8n.n8n_client import N8nClient  # noqa: E402
from server import history as hist  # noqa: E402
from server import key_manager  # noqa: E402

# ── bootstrap ───────────────────────────────────────────────────────────────
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# ── FastAPI app ──────────────────────────────────────────────────────────────
app = FastAPI(title="딸깍 n8n (Click n8n)", version="1.0.0", docs_url="/api/docs")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# Serve the Web UI from /static (mounted last so API routes take priority)
_static_dir = _server_dir / "static"
if _static_dir.exists():
    app.mount("/static", StaticFiles(directory=str(_static_dir), html=True), name="static")


# ── helpers ──────────────────────────────────────────────────────────────────
def _settings() -> Settings:
    return Settings.load()


def _client(s: Settings | None = None) -> N8nClient:
    return N8nClient(s or _settings())


def _ok(data: Any) -> dict:
    return {"ok": True, "data": data}


def _err(msg: str, status: int = 400) -> HTTPException:
    return HTTPException(status_code=status, detail={"ok": False, "error": msg})


def _mask(key: str) -> str:
    if not key:
        return ""
    return key[:6] + "***" + key[-4:] if len(key) > 12 else "***"


# ── Pydantic models ───────────────────────────────────────────────────────────
class ChatMessage(BaseModel):
    role: str  # "user" | "assistant"
    content: str


class ChatRequest(BaseModel):
    message: str
    history: list[ChatMessage] = []
    model: str | None = None
    workflow_context: dict | None = None  # existing workflow being edited
    workflow_name: str | None = None
    trigger_type: str | None = None  # "schedule" | "webhook" | "manual"


class DeployRequest(BaseModel):
    workflow: dict
    activate: bool = False
    history_id: str | None = None


class TemplateDeployRequest(BaseModel):
    template: str
    params: dict[str, str]
    activate: bool = False


class SettingsUpdate(BaseModel):
    openai_api_key: str | None = None
    openai_api_base: str | None = None
    n8n_api_key: str | None = None
    n8n_base_url: str | None = None
    llm_model: str | None = None


# ── NODE CATALOG (single source of truth for prompt + validator) ──────────────

_NODE_CATALOG: dict[str, dict[str, Any]] = {
    # Triggers
    "scheduleTrigger": {"version": 1.2, "required": ["rule"], "is_trigger": True},
    "manualTrigger":   {"version": 1,   "required": [],     "is_trigger": True},
    "webhook":         {"version": 2,   "required": ["path", "httpMethod"], "is_trigger": True},
    # Data
    "httpRequest":     {"version": 4.2, "required": ["url", "method"]},
    "code":            {"version": 2,   "required": ["mode", "jsCode"]},
    "set":             {"version": 3.4, "required": ["mode", "assignments"]},
    "rssFeedRead":     {"version": 1.1, "required": ["url"]},
    # Flow
    "if":              {"version": 2,   "required": ["conditions"], "multi_output": True},
    "switch":          {"version": 3,   "required": ["mode", "rules"], "multi_output": True},
    "merge":           {"version": 3,   "required": ["mode"], "multi_input": True},
    "filter":          {"version": 2,   "required": ["conditions"]},
    "limit":           {"version": 1,   "required": ["maxItems"]},
    "sort":            {"version": 1,   "required": ["sortFieldsUi"]},
    "splitInBatches":  {"version": 3,   "required": ["batchSize"]},
    # Communication
    "gmail":           {"version": 2.1, "required": ["sendTo", "subject", "message"]},
    "emailSend":       {"version": 2.1, "required": ["fromEmail", "toEmail", "subject", "text"]},
    "respondToWebhook":{"version": 1.1, "required": ["respondWith"]},
    # Utility
    "html":            {"version": 1.2, "required": ["operation", "html"]},
    "dateTime":        {"version": 2,   "required": ["action"]},
    "aggregate":       {"version": 1,   "required": ["aggregate"]},
    "removeDuplicates":{"version": 1,   "required": ["compare"]},
    "googleSheets":    {"version": 4.5, "required": ["operation"]},
}

_CATALOG_TYPES = {f"n8n-nodes-base.{k}" for k in _NODE_CATALOG}


# ── SYSTEM PROMPT for conversational chat ─────────────────────────────────────
_CHAT_SYSTEM = """\
You are the AI engine inside "Easy n8n". You build and manage n8n workflows.

## BEHAVIOR
1. Korean. Users are non-developers — use n8n's actual terms, but explain step-by-step what to click and where (like a tutorial). Build first, refine after. Webhook features → separate workflow.
2. Loaded workflow = priority. Modify with Format B (not just text). Anything else → ask once, then do it.
3. App auto-deploys and auto-activates. Use real n8n_base_url from [INTERNAL] for webhook URLs.

## RESPONSE FORMAT — one JSON object:
A — CREATE: {"action":"generate","message":"<summary + follow-up questions>","tip":"<short suggestion>","workflow":{<compact JSON>}}
B — MODIFY: {"action":"patch","message":"<changes + follow-up>","tip":null,"nodes":[<changed/added only>],"connections":{<connections for changed/added/renamed nodes ONLY>},"removedNodes":["name"]}
C — TALK: {"action":"question","content":"<text>","tip":null}
D — MANAGE: {"action":"manage","operation":"<activate|deactivate|run|delete>","target_id":"<id>","target_name":"<name>","message":"<text>"}
E — GIVE UP: {"action":"give_up","message":"<Korean, why this can't be done>","suggestion":"<alternative approach>"}

## 4. n8n JSON SPEC

Top-level: {"name":"이름","nodes":[...],"connections":{...},"settings":{"executionOrder":"v1"}}

Node structure:
{"parameters":{<config>},"type":"n8n-nodes-base.<name>","typeVersion":<n>,"position":[x,y],"id":"<uuid4>","name":"<unique>"}

Node rules: type needs "n8n-nodes-base." prefix, unique uuid4 id, unique name, parameters fully populated, first node = trigger. ONLY use node types listed in the catalog below.

## 5. NODE CATALOG (type, version, params)

Triggers:
  scheduleTrigger(1.2): {"rule":{"interval":[{"field":"days","triggerAtHour":9}]}}
  manualTrigger(1): {}
  webhook(2): {"path":"my-hook","httpMethod":"POST","responseMode":"onReceived","options":{}}

Data:
  httpRequest(4.2): {"url":"...","method":"GET","options":{},"authentication":"none"}
    POST body: add "sendBody":true,"bodyParameters":{"parameters":[{"name":"k","value":"v"}]}
    JSON body: add "sendBody":true,"specifyBody":"json","jsonBody":"={{ JSON.stringify($json) }}"
    Headers: add "sendHeaders":true,"headerParameters":{"parameters":[{"name":"Auth","value":"Bearer x"}]}
  code(2): {"mode":"runOnceForAllItems","jsCode":"...","language":"javaScript"}
  set(3.4): {"mode":"manual","duplicateItem":false,"assignments":{"assignments":[{"id":"a0","name":"field","value":"val","type":"string"}]}}
  rssFeedRead(1.1): {"url":"https://..."}

Flow:
  if(2): {"conditions":{"options":{"caseSensitive":true,"leftValue":"","typeValidation":"strict"},"conditions":[{"id":"c0","leftValue":"={{ $json.x }}","rightValue":"y","operator":{"type":"string","operation":"equals"}}],"combinator":"and"},"options":{}}
    Output 0=true, Output 1=false
  switch(3): {"mode":"rules","options":{},"rules":{"values":[...]},"fallbackOutput":1}
  merge(3): {"mode":"append"} — modes: append, combine, chooseBranch. Has 2 inputs.
  filter(2): same structure as if
  limit(1): {"maxItems":10}
  sort(1): {"sortFieldsUi":{"sortField":[{"fieldName":"date","order":"descending"}]}}
  splitInBatches(3): {"batchSize":10,"options":{}}

Communication:
  gmail(2.1): {"sendTo":"a@b.com","subject":"제목","message":"<p>HTML</p>","options":{"appendAttribution":false}}
  emailSend(2.1): {"fromEmail":"...","toEmail":"...","subject":"...","text":"...","options":{"html":"<p>...</p>"}}
  respondToWebhook(1.1): {"respondWith":"json","responseBody":"={{ JSON.stringify({ok:true}) }}","options":{"responseCode":200}}

AI/LLM — use httpRequest to call AI APIs:
  httpRequest(4.2):
    {"url":"https://ai-gateway.neowiz.com/v1/chat/completions","method":"POST","authentication":"genericCredentialType","genericAuthType":"httpHeaderAuth","sendBody":true,"specifyBody":"json","jsonBody":"={{ JSON.stringify({model:'gpt-4o',messages:[{role:'user',content:$json.prompt}],max_tokens:2000,temperature:0}) }}","options":{}}
    credentials: use httpHeaderAuth from USER CREDENTIALS section
    Response: {{ $json.data.choices[0].message.content }}
  NEVER use @n8n/n8n-nodes-langchain.* node types — they are not available.

Utility:
  html(1.2): {"operation":"generateHtmlTemplate","html":"<html>...</html>","options":{}}
  dateTime(2): {"action":"format","date":"={{ $json.date }}","format":"yyyy-MM-dd HH:mm:ss","options":{"timezone":"Asia/Seoul"}}
  aggregate(1): {"aggregate":"aggregateIndividualFields","options":{}}
  removeDuplicates(1): {"compare":"selectedFields","fieldsToCompare":{"fields":[{"fieldName":"id"}]},"options":{}}
  googleSheets(4.5): Read: {"operation":"read","documentId":{"mode":"list","value":"..."},"sheetName":{"mode":"list","value":"Sheet1"},"options":{}}
    Append: {"operation":"append",...,"columns":{"mappingMode":"autoMapInputData"},"options":{}}

## 6. CONNECTIONS

Format: "connections":{"<sourceName>":{"main":[[{"node":"<target>","type":"main","index":0}]]}}

Rules:
- Key = node "name" (not id). Every non-terminal node must be a source.
- Chain A→B→C: entries for A and B required.
- If/Switch: main=[[true_targets],[false_targets]]
- Merge inputs: source→{"node":"Merge","index":0}, other→{"node":"Merge","index":1}
- Self-check: trace every path trigger→end, no orphans.

## 7. LAYOUT
Trigger at [250,300], each node +250px X, branches +200px Y.

## 8. EXAMPLE — 4-node RSS workflow
{"name":"RSS 뉴스 수집","nodes":[{"parameters":{"rule":{"interval":[{"field":"days","triggerAtHour":9}]}},"type":"n8n-nodes-base.scheduleTrigger","typeVersion":1.2,"position":[250,300],"id":"11111111-1111-1111-1111-111111111111","name":"매일 9시"},{"parameters":{"url":"https://feeds.bbci.co.uk/news/rss.xml"},"type":"n8n-nodes-base.rssFeedRead","typeVersion":1.1,"position":[500,300],"id":"22222222-2222-2222-2222-222222222222","name":"BBC RSS"},{"parameters":{"mode":"runOnceForAllItems","jsCode":"const items = $input.all();\\nconst filtered = items.filter(i => {\\n  const pub = new Date(i.json.pubDate);\\n  const now = new Date();\\n  return (now - pub) < 24*60*60*1000;\\n});\\nreturn filtered.slice(0, 10);","language":"javaScript"},"type":"n8n-nodes-base.code","typeVersion":2,"position":[750,300],"id":"33333333-3333-3333-3333-333333333333","name":"24시간 필터"},{"parameters":{"mode":"manual","duplicateItem":false,"assignments":{"assignments":[{"id":"a0","name":"summary","value":"={{ $json.title }} - {{ $json.contentSnippet }}","type":"string"}]}},"type":"n8n-nodes-base.set","typeVersion":3.4,"position":[1000,300],"id":"44444444-4444-4444-4444-444444444444","name":"요약 정리"}],"connections":{"매일 9시":{"main":[[{"node":"BBC RSS","type":"main","index":0}]]},"BBC RSS":{"main":[[{"node":"24시간 필터","type":"main","index":0}]]},"24시간 필터":{"main":[[{"node":"요약 정리","type":"main","index":0}]]}},"settings":{"executionOrder":"v1"}}

## 9. EXPRESSIONS
{{ $json.field }}, {{ $json.data[0].name }}, {{ $input.all() }}, {{ $('Node').item.json.x }}, {{ $now.toISO() }}

## 10. SCOPE RULES (CRITICAL)
- Format B (MODIFY): include ONLY nodes you are changing/adding. NEVER include unchanged nodes.
- Format B connections: include connections ONLY for nodes you added, removed, or renamed. The backend merges your connections on top of the original — unchanged connections are preserved automatically. Including ALL connections will NOT help; it risks breaking things.
- NEVER modify nodes unrelated to the user's request. If user says "fix email", do NOT touch RSS, Code, or other unrelated nodes.
- If a fix requires changing an unrelated node (e.g., upstream data format), explain WHY in your message.

## 11. HONESTY RULES
- If you cannot do something, use Format E (give_up) with a clear reason and alternative suggestion. Do NOT pretend or guess.
- If you're unsure whether a change will work, say so in the message field. Never silently hope.
- If PREVIOUS FIX ATTEMPTS are listed, NEVER repeat the same approach. If you've exhausted your ideas, use Format E instead of trying the same thing again.
- One honest "I can't do this" is worth more than 10 failed silent attempts.

## 12. DIAGNOSIS RULES
- When RECENT EXECUTION DATA is provided, analyze actual runtime values BEFORE suggesting any fix.
- If a node receives correct input (large data) but produces wrong output (small/empty) → the node type or parameter structure is fundamentally wrong. Do NOT just change field values — consider replacing the node type entirely.
- If PREVIOUS FIX ATTEMPTS are listed, NEVER repeat the same approach. Use a fundamentally different method: different node type, different parameter structure, or different data flow.
- Compare output sizes across connected nodes: a dramatic size drop (e.g., 7000→748 bytes) signals the expression or node config is broken at that point.
"""


_n8n_ctx_cache: dict[str, Any] = {"data": None, "ts": 0}
_N8N_CTX_TTL = 60  # seconds

# ── Credentials storage ───────────────────────────────────────────────────────
_CRED_FILE = _root_dir / "credentials.json"
_cred_scan_cache: dict[str, Any] = {"data": None, "ts": 0}
_CRED_SCAN_TTL = 300  # 5 minutes


def _load_manual_creds() -> list[dict]:
    """Load manually added credentials from local JSON file."""
    try:
        if _CRED_FILE.exists():
            return json.loads(_CRED_FILE.read_text(encoding="utf-8"))
    except Exception:
        pass
    return []


def _save_manual_creds(creds: list[dict]) -> None:
    """Persist manual credentials to local JSON file."""
    _CRED_FILE.write_text(json.dumps(creds, ensure_ascii=False, indent=2), encoding="utf-8")


def _scan_workflow_creds() -> list[dict]:
    """Scan all n8n workflows and extract unique credentials (cached 5 min)."""
    import time as _time
    now = _time.time()
    if _cred_scan_cache["data"] is not None and (now - _cred_scan_cache["ts"]) < _CRED_SCAN_TTL:
        return _cred_scan_cache["data"]

    result: list[dict] = []
    try:
        client = _client()
        workflows = client.list_workflows()
        cred_map: dict[str, dict] = {}
        for wf in workflows:
            try:
                full = client.get_workflow(str(wf.get("id", "")))
                for node in full.get("nodes", []):
                    for cred_type, info in node.get("credentials", {}).items():
                        key = f"{cred_type}::{info.get('id')}::{info.get('name')}"
                        cred_map[key] = {
                            "type": cred_type,
                            "id": info.get("id", ""),
                            "name": info.get("name", ""),
                            "source": "scan",
                        }
            except Exception:
                continue
        result = list(cred_map.values())
    except Exception:
        pass

    _cred_scan_cache["data"] = result
    _cred_scan_cache["ts"] = now
    return result


def _all_credentials() -> list[dict]:
    """Return merged list: scanned credentials + manual (manual overrides duplicates)."""
    scanned = _scan_workflow_creds()
    manual = _load_manual_creds()
    # manual entries take precedence: dedupe by (type, name)
    manual_keys = {(c["type"], c["name"]) for c in manual}
    merged = [c for c in scanned if (c["type"], c["name"]) not in manual_keys]
    merged.extend(manual)
    return merged

def _fetch_n8n_context() -> tuple[bool, str, list[dict]]:
    """Fetch n8n status and workflow list (cached for 60s)."""
    import time as _time

    now = _time.time()
    if _n8n_ctx_cache["data"] and (now - _n8n_ctx_cache["ts"]) < _N8N_CTX_TTL:
        return _n8n_ctx_cache["data"]

    s = _settings()
    n8n_ok = False
    n8n_ver = "?"
    n8n_workflows: list[dict] = []
    try:
        client = _client(s)
        n8n_ok, n8n_ver = client.health_check()
        if n8n_ok:
            n8n_workflows = client.list_workflows()
    except Exception:
        pass

    result = (n8n_ok, n8n_ver, n8n_workflows)
    _n8n_ctx_cache["data"] = result
    _n8n_ctx_cache["ts"] = now
    return result


def _compact_workflow(wf: dict) -> dict:
    """Strip workflow JSON for LLM prompt size.

    Preserves: node names, types, key parameters, connections, credential refs.
    Strips: position, webhookId, long strings, empty values.
    Credentials: keeps only id/name (no secrets).
    """
    MAX_STR = 150
    STRIP_NODE_KEYS = {"position", "webhookId", "onError", "notesInFlow"}

    def _slim_creds(creds: dict) -> dict | None:
        """Keep only type → {id, name} for each credential entry."""
        result = {}
        for ctype, info in creds.items():
            if isinstance(info, dict):
                slim = {}
                if info.get("id"):
                    slim["id"] = info["id"]
                if info.get("name"):
                    slim["name"] = info["name"]
                if slim:
                    result[ctype] = slim
        return result or None

    def _trim(obj: Any, depth: int = 0) -> Any:
        if isinstance(obj, str):
            if not obj or obj == "=":
                return None
            return (obj[:MAX_STR] + "…") if len(obj) > MAX_STR else obj
        if isinstance(obj, list):
            trimmed = [_trim(v, depth + 1) for v in obj]
            return [v for v in trimmed if v is not None]
        if isinstance(obj, dict):
            result = {}
            for k, v in obj.items():
                if depth >= 1 and k in STRIP_NODE_KEYS:
                    continue
                if depth >= 1 and k == "credentials" and isinstance(v, dict):
                    slim = _slim_creds(v)
                    if slim:
                        result[k] = slim
                    continue
                tv = _trim(v, depth + 1)
                if tv is not None and tv != [] and tv != {}:
                    result[k] = tv
            return result or None
        return obj

    return _trim(wf) or wf


def _extract_patch_history(history: list[ChatMessage]) -> str:
    """Scan chat history for previous AI patch/fix attempts and summarize them.

    Looks for assistant messages that contain patch modification details
    (e.g., '[수정: node1, node2]') to build a non-repeat context block.
    """
    import re
    attempts: list[str] = []
    for i, msg in enumerate(history):
        if msg.role != "assistant":
            continue
        content = msg.content or ""
        patch_match = re.search(r"\[수정:\s*(.+?)\]", content)
        if patch_match:
            modified_nodes = patch_match.group(1).strip()
            desc = content[:200].split("\n")[0]
            attempts.append(f"- {modified_nodes}: {desc}")
    return "\n".join(attempts[-5:]) if attempts else ""


def _build_chat_messages(
    request: ChatRequest,
    n8n_context: tuple[bool, str, list[dict]] | None = None,
    execution_summary: str = "",
) -> list[dict[str, str]]:
    """Build LLM messages list from the chat request."""
    system_content = _CHAT_SYSTEM

    if request.workflow_context:
        wf_ctx = dict(request.workflow_context)
        n8n_wf_id = wf_ctx.pop("_n8n_id", None)
        compacted = _compact_workflow(wf_ctx)
        label = "## [LOADED WORKFLOW — primary editing target, modify by default]"
        if n8n_wf_id:
            label += f"\n## n8n_workflow_id: {n8n_wf_id}"
        system_content += (
            "\n\n" + label + "\n"
            + json.dumps(compacted, ensure_ascii=False)
        )

    # Inject recent execution data so AI can see actual runtime results
    if execution_summary:
        system_content += (
            "\n\n## RECENT EXECUTION DATA — analyze these BEFORE suggesting fixes:\n"
            + execution_summary
        )

    s = _settings()
    n8n_ok, _, n8n_workflows = n8n_context or (False, "?", [])

    bg = ["\n\n## [INTERNAL — do NOT include any of this in your response]"]
    n8n_base = s.n8n_base_url.rstrip("/") if s.n8n_base_url else ""
    bg.append(f"n8n: {'connected' if n8n_ok else 'disconnected'}, key: {'set' if s.n8n_api_key else 'missing'}, model: {s.llm_model or '?'}")
    if n8n_base:
        bg.append(f"n8n_base_url: {n8n_base}")
        bg.append(f"Webhook URL pattern: {n8n_base}/webhook/<path>  (production, after activation)")
        bg.append(f"Webhook test URL: {n8n_base}/webhook-test/<path>  (for testing before activation)")
    if n8n_workflows and not request.workflow_context:
        wf_summary = ", ".join(f"{w.get('name','?')}(id:{w.get('id')})" for w in n8n_workflows[:10])
        bg.append(f"Existing workflows: {wf_summary}")
    system_content += "\n".join(bg)

    # Inject available credentials so AI uses real ones
    try:
        creds = _all_credentials()
        if creds:
            cred_lines = ["## USER CREDENTIALS — use these exactly when adding credentials to nodes:"]
            for c in creds:
                cred_lines.append(
                    f'  {c["type"]}: {{"id":"{c["id"]}","name":"{c["name"]}"}}'
                )
            system_content += "\n\n" + "\n".join(cred_lines)
    except Exception:
        pass

    if request.workflow_name or request.trigger_type:
        system_content += "\n\n## USER REQUEST"
        if request.workflow_name:
            system_content += f'\nWorkflow name (use exactly): "{request.workflow_name}"'
        if request.trigger_type:
            system_content += f"\nTrigger type: {request.trigger_type}"

    # Inject previous fix attempts so AI doesn't repeat the same failed fixes
    patch_history = _extract_patch_history(request.history)
    if patch_history:
        system_content += (
            "\n\n## PREVIOUS FIX ATTEMPTS (do NOT repeat these — try a fundamentally different approach):\n"
            + patch_history
        )

    messages: list[dict[str, str]] = [{"role": "system", "content": system_content}]

    MAX_HIST_MSG_LEN = 500
    recent_history = request.history[-20:]
    for msg in recent_history:
        content = (msg.content or "").strip()
        if not content:
            continue
        if len(content) > MAX_HIST_MSG_LEN:
            content = content[:MAX_HIST_MSG_LEN] + "…(truncated)"
        messages.append({"role": msg.role, "content": content})

    user_msg = (request.message or "").strip() or "워크플로우를 확인해주세요."
    messages.append({"role": "user", "content": user_msg})
    return messages


def _inject_image(messages: list[dict], image_data_url: str) -> None:
    """Convert the last user message to multimodal format with an image."""
    if messages and messages[0].get("role") == "system":
        messages[0]["content"] += (
            "\n\n## IMAGE ATTACHED"
            "\nUser attached an image. Respond in the SAME JSON format."
            "\nIf they want a workflow change based on the image, DO IT immediately (Format A)."
            "\nIf answering a question about the image, keep it to 1-2 sentences (Format B)."
        )
    last = messages[-1]
    if last.get("role") != "user":
        return
    text = (last["content"] if isinstance(last["content"], str) else "") or "이 이미지를 확인해주세요."
    last["content"] = [
        {"type": "image_url", "image_url": {"url": image_data_url}},
        {"type": "text", "text": text},
    ]


def _safe_merge(original: dict, patch: dict) -> tuple[dict, dict]:
    """Diff-based safe merge: only touch changed nodes and their connections.

    Returns (merged_workflow, diff_summary).
    diff_summary = {"modified": [...], "added": [...], "removed": [...]}
    """
    import copy

    merged = copy.deepcopy(original)
    patch_nodes = patch.get("nodes", [])
    removed_names = set(patch.get("removedNodes") or [])

    diff: dict[str, list[str]] = {"modified": [], "added": [], "removed": list(removed_names)}

    # Phase 1: Remove nodes
    if removed_names:
        merged["nodes"] = [n for n in merged.get("nodes", []) if n.get("name") not in removed_names]

    # Phase 2: Update/add nodes (full replacement per node, not shallow .update())
    if patch_nodes:
        existing = {n.get("name"): i for i, n in enumerate(merged.get("nodes", []))}
        for pnode in patch_nodes:
            name = pnode.get("name")
            if not name:
                continue
            if name in existing:
                merged["nodes"][existing[name]] = pnode
                diff["modified"].append(name)
            else:
                merged.setdefault("nodes", []).append(pnode)
                diff["added"].append(name)

    # Phase 3: Safe connection merge (MERGE, not replace)
    if patch.get("connections"):
        merged_conns = copy.deepcopy(merged.get("connections", {}))

        for src, mapping in patch["connections"].items():
            merged_conns[src] = mapping

        for name in removed_names:
            merged_conns.pop(name, None)

        for src in list(merged_conns.keys()):
            main = merged_conns[src].get("main", [])
            merged_conns[src]["main"] = [
                [t for t in targets if t.get("node") not in removed_names]
                for targets in main
            ]

        merged["connections"] = merged_conns

    if "name" in patch and patch["name"]:
        merged["name"] = patch["name"]

    return merged, diff


def _validate_patch(original: dict, patch: dict) -> list[str]:
    """Validate AI's patch before merging. Returns list of error strings (empty = valid)."""
    errors: list[str] = []
    patch_nodes = patch.get("nodes", [])
    removed_names = set(patch.get("removedNodes") or [])

    orig_node_names = {n.get("name") for n in original.get("nodes", [])}
    patch_node_names = {n.get("name") for n in patch_nodes}
    final_names = (orig_node_names - removed_names) | patch_node_names

    # 1. Node type must be in catalog
    for node in patch_nodes:
        ntype = node.get("type", "")
        short = ntype.replace("n8n-nodes-base.", "")
        if ntype and short not in _NODE_CATALOG and ntype not in _CATALOG_TYPES:
            errors.append(f"Unknown node type '{ntype}'. Not in catalog.")

    # 2. Required parameters
    for node in patch_nodes:
        ntype = node.get("type", "").replace("n8n-nodes-base.", "")
        cat = _NODE_CATALOG.get(ntype)
        if not cat:
            continue
        params = node.get("parameters", {})
        for req in cat.get("required", []):
            if req not in params:
                errors.append(f"Node '{node.get('name')}' missing required param '{req}'.")

    # 3. Duplicate node names within patch
    seen: set[str] = set()
    for node in patch_nodes:
        name = node.get("name", "")
        if name in seen:
            errors.append(f"Duplicate node name in patch: '{name}'.")
        seen.add(name)

    # 4. Connections reference existing nodes
    for src, mapping in patch.get("connections", {}).items():
        if src not in final_names:
            errors.append(f"Connection source '{src}' won't exist after merge.")
        for targets_list in mapping.get("main", []):
            if isinstance(targets_list, list):
                for tgt in targets_list:
                    tgt_name = tgt.get("node", "")
                    if tgt_name not in final_names:
                        errors.append(f"Connection target '{tgt_name}' won't exist after merge.")

    # 5. Removed nodes must exist in original
    for name in removed_names:
        if name not in orig_node_names:
            errors.append(f"Cannot remove '{name}': not found in original workflow.")

    return errors


def _detect_scope_warnings(original: dict, patch: dict) -> list[str]:
    """Detect when the AI modified more than expected. Returns warning strings."""
    warnings: list[str] = []
    patch_conns = patch.get("connections", {})
    patch_node_names = {n.get("name") for n in patch.get("nodes", [])}
    removed_names = set(patch.get("removedNodes") or [])
    affected = patch_node_names | removed_names

    orig_conns = original.get("connections", {})
    for src in patch_conns:
        if src not in affected and src in orig_conns:
            if json.dumps(patch_conns[src], sort_keys=True) != json.dumps(orig_conns[src], sort_keys=True):
                warnings.append(f"Connections for unchanged node '{src}' were modified by AI.")

    return warnings


def _parse_chat_response(raw: str) -> dict:
    """Parse the LLM response JSON; handle markdown fences and leading text."""
    import re

    raw = raw.strip()

    # Try direct parse first (pure JSON response)
    try:
        return json.loads(raw)
    except json.JSONDecodeError:
        pass

    # Find JSON code fence anywhere in the text (not just at the start)
    fence = re.search(r"```(?:json)?\s*\n?(.*?)```", raw, re.DOTALL)
    if fence:
        try:
            return json.loads(fence.group(1).strip())
        except json.JSONDecodeError:
            pass

    # Find the first { ... } block that looks like our response format
    brace = re.search(r'\{[^{}]*"action"\s*:', raw)
    if brace:
        candidate = raw[brace.start():]
        # Try to find matching closing brace
        depth = 0
        for i, ch in enumerate(candidate):
            if ch == '{':
                depth += 1
            elif ch == '}':
                depth -= 1
                if depth == 0:
                    try:
                        return json.loads(candidate[:i + 1])
                    except json.JSONDecodeError:
                        break

    # Nothing worked — raise so caller can try recovery
    raise json.JSONDecodeError("No valid JSON found in response", raw, 0)


def _recover_truncated_json(raw: str) -> dict:
    """Attempt to recover a usable result from malformed/truncated LLM JSON."""
    import re

    cleaned = raw.strip()
    if cleaned.startswith("```"):
        cleaned = cleaned.split("\n", 1)[-1].rsplit("```", 1)[0].strip()

    # Try direct parse of cleaned version
    try:
        return json.loads(cleaned)
    except json.JSONDecodeError:
        pass

    # Detect if this was a Format A (generate) attempt with truncated workflow
    is_generate = '"action":"generate"' in cleaned or '"action": "generate"' in cleaned
    if is_generate:
        # Extract message field
        msg_m = re.search(r'"message"\s*:\s*"((?:[^"\\]|\\.)*)"', cleaned)
        msg = msg_m.group(1).replace("\\n", "\n").replace('\\"', '"') if msg_m else ""

        # Extract tip field
        tip_m = re.search(r'"tip"\s*:\s*"((?:[^"\\]|\\.)*)"', cleaned)
        tip = tip_m.group(1).replace("\\n", "\n").replace('\\"', '"') if tip_m else None

        # Try to extract workflow JSON (everything after "workflow":)
        wf_m = re.search(r'"workflow"\s*:\s*(\{.+)', cleaned, re.DOTALL)
        if wf_m:
            wf_str = wf_m.group(1)
            # Try to repair truncated JSON by closing brackets
            for trim in range(min(200, len(wf_str))):
                candidate = wf_str if trim == 0 else wf_str[:-(trim)]
                # Count unclosed brackets
                opens = candidate.count("{") - candidate.count("}")
                opens_arr = candidate.count("[") - candidate.count("]")
                repair = candidate + "]" * max(0, opens_arr) + "}" * max(0, opens)
                try:
                    wf = json.loads(repair)
                    if isinstance(wf, dict) and wf.get("nodes"):
                        logger.info("Recovered truncated workflow: %d nodes", len(wf.get("nodes", [])))
                        return {"action": "generate", "message": msg, "tip": tip, "workflow": wf}
                except json.JSONDecodeError:
                    continue

        # Workflow couldn't be recovered — tell user
        return {
            "action": "question",
            "content": msg + "\n\n⚠️ 워크플로우 JSON이 너무 커서 잘렸어요. 다시 한번 생성해주세요.",
            "tip": tip,
        }

    # Not a generate attempt — extract message/content as usual
    msg_m = re.search(r'"(?:message|content)"\s*:\s*"((?:[^"\\]|\\.)*)"?', cleaned)
    if msg_m:
        extracted = msg_m.group(1).replace("\\n", "\n").replace('\\"', '"').replace("\\\\", "\\")
        return {"action": "question", "content": extracted, "tip": None}
    return {"action": "question", "content": cleaned[:2000], "tip": None}


# ── API endpoints ─────────────────────────────────────────────────────────────

# === Health & Settings ===

@app.get("/health")
def health() -> dict:
    """Check server status and n8n connectivity."""
    s = _settings()
    has_key = bool(s.n8n_api_key)
    has_url = bool(s.n8n_base_url)

    if not has_url:
        reachable, version = False, None
        status_detail = "not_configured"
    elif not has_key:
        reachable, version = False, None
        status_detail = "no_api_key"
    else:
        reachable, version = _client(s).health_check()
        if version == "auth_error":
            status_detail = "invalid_key"
        elif version == "unreachable":
            status_detail = "unreachable"
        elif reachable:
            status_detail = "connected"
        else:
            status_detail = "error"

    return _ok(
        {
            "server": "ok",
            "n8n": {
                "reachable": reachable,
                "url": s.n8n_base_url,
                "version": version if reachable else None,
                "status": status_detail,
                "has_api_key": has_key,
            },
            "llm_model": s.llm_model,
        }
    )


@app.get("/settings")
def get_settings() -> dict:
    """Return current settings with masked keys."""
    s = _settings()
    api_base = os.getenv("OPENAI_API_BASE", "")
    return _ok(
        {
            "n8n_base_url": s.n8n_base_url,
            "n8n_api_key": _mask(s.n8n_api_key),
            "openai_api_key": _mask(s.openai_api_key),
            "openai_api_base": api_base,
            "gateway_type": "private" if "corp.nwz.cloud" in api_base else "public" if "neowiz.com" in api_base else "custom",
            "llm_model": s.llm_model,
        }
    )


@app.put("/settings")
def update_settings(body: SettingsUpdate) -> dict:
    """Save personal key overrides to .env file."""
    env_path = str(_root_dir / ".env")
    updated: list[str] = []

    if body.openai_api_key:
        key_manager.save_local_override("OPENAI_API_KEY", body.openai_api_key, env_path)
        updated.append("OPENAI_API_KEY")
    if body.openai_api_base:
        key_manager.save_local_override("OPENAI_API_BASE", body.openai_api_base, env_path)
        updated.append("OPENAI_API_BASE")
    if body.n8n_api_key:
        key_manager.save_local_override("N8N_API_KEY", body.n8n_api_key, env_path)
        updated.append("N8N_API_KEY")
    if body.n8n_base_url:
        key_manager.save_local_override("N8N_BASE_URL", body.n8n_base_url, env_path)
        updated.append("N8N_BASE_URL")
    if body.llm_model:
        key_manager.save_local_override("LLM_MODEL", body.llm_model, env_path)
        updated.append("LLM_MODEL")

    return _ok({"updated": updated})


@app.post("/settings/reset")
def reset_settings() -> dict:
    """Clear all user settings from .env and environment."""
    env_path = str(_root_dir / ".env")
    keys_to_clear = [
        "OPENAI_API_KEY", "OPENAI_API_BASE", "N8N_API_KEY",
        "N8N_BASE_URL", "LLM_MODEL",
    ]
    from pathlib import Path
    path = Path(env_path)
    if path.exists():
        lines = path.read_text(encoding="utf-8").splitlines()
        new_lines = []
        for line in lines:
            if any(line.startswith(f"{k}=") or line.startswith(f"{k} =") for k in keys_to_clear):
                new_lines.append(f"{line.split('=')[0]}=")
            else:
                new_lines.append(line)
        path.write_text("\n".join(new_lines) + "\n", encoding="utf-8")

    for k in keys_to_clear:
        os.environ.pop(k, None)

    return _ok({"cleared": keys_to_clear})


# === Credentials ===

@app.get("/credentials/scan")
def credentials_scan() -> dict:
    """Scan all n8n workflows and return unique credentials found (name, type, id)."""
    _cred_scan_cache["data"] = None  # force refresh
    creds = _scan_workflow_creds()
    return _ok({"credentials": creds, "count": len(creds)})


@app.get("/credentials/manual")
def credentials_manual_list() -> dict:
    """Return manually added credentials."""
    return _ok({"credentials": _load_manual_creds()})


class CredentialItem(BaseModel):
    type: str
    name: str
    id: str = ""


@app.post("/credentials/manual")
def credentials_manual_add(body: CredentialItem) -> dict:
    """Add a manual credential entry."""
    creds = _load_manual_creds()
    for c in creds:
        if c["type"] == body.type and c["name"] == body.name:
            return _ok({"credential": c, "already_exists": True})
    new_cred = {"type": body.type, "name": body.name, "id": body.id or "", "source": "manual"}
    creds.append(new_cred)
    _save_manual_creds(creds)
    return _ok({"credential": new_cred, "already_exists": False})


@app.delete("/credentials/manual")
def credentials_manual_delete(type: str = Query(...), name: str = Query(...)) -> dict:
    """Delete a manual credential entry by type + name."""
    creds = _load_manual_creds()
    new_creds = [c for c in creds if not (c["type"] == type and c["name"] == name)]
    _save_manual_creds(new_creds)
    return _ok({"deleted": len(creds) - len(new_creds)})


@app.get("/credentials/all")
def credentials_all() -> dict:
    """Return merged credentials: scanned from workflows + manually added."""
    return _ok({"credentials": _all_credentials()})


# === Service Credentials (n8n native) ===

_OAUTH2_TYPES = {
    "gmailOAuth2", "googleSheetsOAuth2Api", "googleDriveOAuth2Api",
    "googleCalendarOAuth2Api", "microsoftOutlookOAuth2Api",
    "slackOAuth2Api", "githubOAuth2Api", "spotifyOAuth2Api",
    "dropboxOAuth2Api", "twitterOAuth2Api", "hubspotOAuth2Api",
}


@app.get("/n8n-credentials")
def list_n8n_credentials() -> dict:
    """List all credentials registered in n8n (metadata only)."""
    try:
        creds = _client().list_credentials()
        return _ok({"credentials": creds, "count": len(creds)})
    except Exception as exc:
        raise _err(f"크레덴셜 목록을 불러오지 못했어요: {exc}", 502) from exc


@app.get("/n8n-credentials/schema/{cred_type}")
def get_credential_schema(cred_type: str) -> dict:
    """Get JSON Schema for a credential type from n8n."""
    is_oauth2 = cred_type in _OAUTH2_TYPES or "oauth2" in cred_type.lower()
    try:
        schema = _client().get_credential_schema(cred_type)
        return _ok({"schema": schema, "type": cred_type, "is_oauth2": is_oauth2})
    except httpx.HTTPStatusError as exc:
        if exc.response.status_code == 404:
            raise _err(f"크레덴셜 타입 '{cred_type}'을 찾을 수 없어요.", 404) from exc
        raise _err(f"스키마 조회 실패: {exc.response.text}", 502) from exc
    except Exception as exc:
        raise _err(f"스키마 조회 중 오류: {exc}", 500) from exc


class CreateN8nCredentialRequest(BaseModel):
    name: str
    type: str
    data: dict


@app.post("/n8n-credentials")
def create_n8n_credential(body: CreateN8nCredentialRequest) -> dict:
    """Create a new credential in n8n."""
    if not body.name.strip():
        raise _err("크레덴셜 이름을 입력해주세요.")
    try:
        result = _client().create_credential(body.name.strip(), body.type, body.data)
        _cred_scan_cache["data"] = None
        return _ok({
            "credential": {
                "id": result.get("id", ""),
                "name": result.get("name", body.name),
                "type": body.type,
            }
        })
    except httpx.HTTPStatusError as exc:
        raise _err(f"n8n 크레덴셜 생성 실패: {exc.response.text}", 502) from exc
    except Exception as exc:
        raise _err(f"크레덴셜 생성 중 오류: {exc}", 500) from exc


@app.delete("/n8n-credentials/{cred_id}")
def delete_n8n_credential(cred_id: str) -> dict:
    """Delete a credential from n8n."""
    try:
        _client().delete_credential(cred_id)
        _cred_scan_cache["data"] = None
        return _ok({"deleted": cred_id})
    except httpx.HTTPStatusError as exc:
        raise _err(f"n8n 크레덴셜 삭제 실패: {exc.response.text}", 502) from exc
    except Exception as exc:
        raise _err(f"삭제 중 오류: {exc}", 500) from exc


# === LLM Models ===

@app.get("/models")
def list_models() -> dict:
    """Fetch available models from the AI Gateway /v1/models endpoint."""
    api_base = os.getenv("OPENAI_API_BASE", "")
    api_key = os.getenv("OPENAI_API_KEY", "")

    if not api_base:
        return _ok({"models": [], "source": "none", "note": "OPENAI_API_BASE가 설정되지 않았어요."})

    models_url = api_base.rstrip("/") + "/models"
    try:
        resp = httpx.get(
            models_url,
            headers={"Authorization": f"Bearer {api_key}"},
            timeout=10.0,
        )
        resp.raise_for_status()
        data = resp.json()
        ids = sorted(
            m["id"] for m in data.get("data", []) if isinstance(m, dict) and "id" in m
        )
        return _ok({"models": ids, "source": "api"})
    except Exception as exc:
        logger.warning("Failed to fetch models: %s", exc)
        # Return sensible defaults
        return _ok(
            {
                "models": [
                    "gpt-5.2",
                    "gpt-4.5",
                    "gpt-4o",
                    "gpt-4o-mini",
                    "o3-mini",
                    "gemini-2.5-flash",
                ],
                "source": "fallback",
                "note": f"모델 목록을 불러오지 못했어요 ({exc}). 기본 목록을 사용해요.",
            }
        )


# === Chat (workflow generation) ===

@app.post("/chat")
def chat(body: ChatRequest) -> dict:
    """Conversational workflow generation.

    Returns either:
      {"action": "generate", "workflow": {...}, "message": "...", "tip": "..."}
      {"action": "question", "content": "...", "tip": null}
    """
    s = _settings()
    model = body.model or s.llm_model
    n8n_ctx = _fetch_n8n_context()
    exec_summary = ""
    if body.workflow_context and body.workflow_context.get("_n8n_id"):
        exec_summary = _fetch_execution_summary(body.workflow_context["_n8n_id"])
    messages = _build_chat_messages(body, n8n_context=n8n_ctx, execution_summary=exec_summary)

    try:
        from auto_n8n.llm import chat as llm_chat

        raw = llm_chat(
            messages=messages,
            settings=s,
            model=model,
            temperature=0.3,
            json_mode=True,
        )
        result = _parse_chat_response(raw)
    except json.JSONDecodeError as exc:
        raise _err(f"LLM이 올바른 응답을 반환하지 않았어요: {exc}") from exc
    except Exception as exc:
        raise _err(f"생성 중 오류가 발생했어요: {exc}", 500) from exc

    # Fix connections and validate workflow if generated
    if result.get("action") == "generate" and result.get("workflow"):
        from auto_n8n.generator import _validate, fix_connections

        if body.workflow_name and result["workflow"].get("name"):
            result["workflow"]["name"] = body.workflow_name

        result["workflow"] = fix_connections(result["workflow"])
        errors = _validate(result["workflow"])
        if errors:
            result["validation_warnings"] = errors

    return _ok(result)


class StreamChatBody(BaseModel):
    message: str
    history: list[ChatMessage] = []
    model: str = ""
    workflow_context: dict | None = None
    workflow_name: str = ""
    trigger_type: str = ""
    image: str | None = None  # base64 data URL for vision


@app.post("/stream/chat")
async def stream_chat(body: StreamChatBody) -> StreamingResponse:
    """SSE endpoint — streams progress events then the final chat result."""

    async def _generate() -> AsyncGenerator[str, None]:
        def _sse(data: dict) -> str:
            return f"data: {json.dumps(data, ensure_ascii=False)}\n\n"

        yield _sse({"step": "thinking", "msg": "요청을 분석하고 있어요..."})
        await asyncio.sleep(0)

        try:
            req = ChatRequest(
                message=body.message,
                history=body.history,
                model=body.model or None,
                workflow_context=body.workflow_context,
                workflow_name=body.workflow_name or None,
                trigger_type=body.trigger_type or None,
            )

            s = _settings()
            resolved_model = req.model or s.llm_model

            loop = asyncio.get_event_loop()
            n8n_ctx = await loop.run_in_executor(None, _fetch_n8n_context)

            exec_summary = ""
            n8n_wf_id = (body.workflow_context or {}).get("_n8n_id")
            if n8n_wf_id:
                exec_summary = await loop.run_in_executor(
                    None, lambda: _fetch_execution_summary(n8n_wf_id)
                )

            messages = _build_chat_messages(req, n8n_context=n8n_ctx, execution_summary=exec_summary)

            has_image = bool(body.image)
            if has_image:
                _inject_image(messages, body.image)

            prompt_chars = sum(len(str(m.get("content", ""))) for m in messages)
            logger.info("Chat request: model=%s, prompt_chars=%d, has_image=%s", resolved_model, prompt_chars, has_image)

            yield _sse({"step": "llm_calling", "msg": f"AI에게 물어보고 있어요 ({resolved_model})..."})
            await asyncio.sleep(0)

            from auto_n8n.llm import chat_stream as llm_stream

            raw_parts: list[str] = []
            stream_gen = llm_stream(
                messages=messages,
                settings=s,
                model=resolved_model,
                temperature=0.3,
                json_mode=not has_image,
            )

            import queue, threading, time as _time

            q: queue.Queue[str | None] = queue.Queue()

            def _run_stream() -> None:
                try:
                    for chunk in stream_gen:
                        q.put(chunk)
                except Exception as exc:
                    q.put(f"__ERR__{exc}")
                finally:
                    q.put(None)

            threading.Thread(target=_run_stream, daemon=True).start()

            _stream_start = _time.monotonic()
            _progress_thresholds = [
                (5, "워크플로우를 설계하고 있어요..."),
                (15, "노드를 구성하고 연결하는 중이에요..."),
                (30, "거의 다 됐어요! 마무리 중..."),
                (50, "복잡한 워크플로우라 시간이 좀 걸리고 있어요..."),
            ]
            _next_progress_idx = 0

            while True:
                try:
                    item = await loop.run_in_executor(None, lambda: q.get(timeout=0.1))
                except Exception:
                    elapsed = _time.monotonic() - _stream_start
                    if _next_progress_idx < len(_progress_thresholds):
                        threshold, msg = _progress_thresholds[_next_progress_idx]
                        if elapsed >= threshold:
                            yield _sse({"step": "progress", "msg": msg})
                            _next_progress_idx += 1
                    await asyncio.sleep(0.05)
                    continue
                if item is None:
                    break
                if isinstance(item, str) and item.startswith("__ERR__"):
                    raise Exception(item[7:])
                raw_parts.append(item)
                yield _sse({"step": "token", "t": item})

                elapsed = _time.monotonic() - _stream_start
                if _next_progress_idx < len(_progress_thresholds):
                    threshold, msg = _progress_thresholds[_next_progress_idx]
                    if elapsed >= threshold:
                        yield _sse({"step": "progress", "msg": msg})
                        _next_progress_idx += 1
                await asyncio.sleep(0)

            raw = "".join(raw_parts)

            yield _sse({"step": "validating", "msg": "처리 중..."})
            await asyncio.sleep(0)

            result = None
            try:
                result = _parse_chat_response(raw)
            except json.JSONDecodeError:
                logger.warning("JSON parse failed (len=%d). First 500: %s", len(raw), raw[:500])
                result = _recover_truncated_json(raw)

            # Auto-continue: if Format A was truncated, ask AI to finish
            is_truncated_generate = (
                result.get("action") == "question"
                and "잘렸어요" in (result.get("content") or "")
                and ('"action":"generate"' in raw or '"action": "generate"' in raw)
            )
            if is_truncated_generate:
                logger.info("Auto-continue: detected truncated Format A, requesting continuation")
                yield _sse({"step": "progress", "msg": "워크플로우가 커서 이어서 생성 중..."})
                await asyncio.sleep(0)

                from auto_n8n.llm import chat as llm_chat

                tail = raw[-2000:] if len(raw) > 2000 else raw
                continue_messages = [
                    {"role": "system", "content": (
                        "The previous response was truncated. Output ONLY the complete workflow JSON object. "
                        "No message, no markdown, just the raw JSON: {\"name\":...,\"nodes\":[...],\"connections\":{...},\"settings\":{...}}\n"
                        "Keep it compact — no pretty printing, minimal whitespace."
                    )},
                    {"role": "user", "content": f"이전 응답의 마지막 부분:\n{tail}\n\n위 응답에서 만들려던 워크플로우의 전체 JSON을 다시 출력해줘. workflow JSON만 출력하고 다른 텍스트는 쓰지 마."},
                ]
                try:
                    continuation = await loop.run_in_executor(
                        None,
                        lambda: llm_chat(messages=continue_messages, settings=s, model=resolved_model, temperature=0.1, json_mode=True),
                    )
                    logger.info("Auto-continue got %d chars", len(continuation))
                    wf_json = None
                    try:
                        wf_json = json.loads(continuation.strip())
                    except json.JSONDecodeError:
                        cleaned = continuation.strip()
                        if cleaned.startswith("```"):
                            cleaned = cleaned.split("\n", 1)[-1].rsplit("```", 1)[0].strip()
                        try:
                            wf_json = json.loads(cleaned)
                        except json.JSONDecodeError:
                            pass
                    if isinstance(wf_json, dict) and wf_json.get("nodes"):
                        # Extract message from original truncated response
                        import re
                        msg_m = re.search(r'"message"\s*:\s*"((?:[^"\\]|\\.)*)"', raw)
                        orig_msg = msg_m.group(1).replace("\\n", "\n").replace('\\"', '"') if msg_m else "워크플로우를 만들었어요."
                        tip_m = re.search(r'"tip"\s*:\s*"((?:[^"\\]|\\.)*)"', raw)
                        orig_tip = tip_m.group(1).replace("\\n", "\n").replace('\\"', '"') if tip_m else None
                        result = {"action": "generate", "message": orig_msg, "tip": orig_tip, "workflow": wf_json}
                        logger.info("Auto-continue success: %d nodes recovered", len(wf_json.get("nodes", [])))
                except Exception as cont_err:
                    logger.warning("Auto-continue failed: %s", cont_err)

            logger.info("Chat result action=%s, has_workflow=%s", result.get("action", "?"), bool(result.get("workflow")))

            # ── Orchestration: validate → retry → safe merge ──────────────
            MAX_VALIDATION_RETRIES = 2
            original_wf = body.workflow_context
            is_workflow_action = result.get("action") in ("generate", "patch")
            validation_errors: list[str] = []

            if is_workflow_action and original_wf and result.get("action") == "patch":
                from auto_n8n.llm import chat as llm_chat

                for v_attempt in range(MAX_VALIDATION_RETRIES + 1):
                    validation_errors = _validate_patch(original_wf, result)
                    scope_warnings = _detect_scope_warnings(original_wf, result)

                    if not validation_errors:
                        if scope_warnings:
                            logger.warning("Scope warnings: %s", scope_warnings)
                            yield _sse({"step": "scope_warning",
                                        "msg": f"⚠️ AI가 요청하지 않은 부분도 수정했어요: {'; '.join(scope_warnings)}"})
                            await asyncio.sleep(0)
                        break

                    if v_attempt >= MAX_VALIDATION_RETRIES:
                        logger.warning("Validation failed after %d retries: %s", MAX_VALIDATION_RETRIES, validation_errors)
                        yield _sse({"step": "validation_error",
                                    "msg": f"⚠️ 검증 실패 (최선 결과 사용): {'; '.join(validation_errors[:3])}"})
                        await asyncio.sleep(0)
                        break

                    logger.info("Validation failed (attempt %d): %s", v_attempt + 1, validation_errors)
                    yield _sse({"step": "retrying",
                                "attempt": v_attempt + 2,
                                "msg": f"검증 실패 → AI에게 다시 요청 중... ({v_attempt + 2}/{MAX_VALIDATION_RETRIES + 1})"})
                    await asyncio.sleep(0)

                    retry_messages = messages + [
                        {"role": "assistant", "content": raw},
                        {"role": "user", "content": (
                            "VALIDATION FAILED — fix these errors and respond again with the same JSON format:\n"
                            + "\n".join(f"- {e}" for e in validation_errors)
                        )},
                    ]
                    try:
                        raw = await loop.run_in_executor(
                            None,
                            lambda msgs=retry_messages: llm_chat(
                                messages=msgs, settings=s, model=resolved_model,
                                temperature=0.2, json_mode=True,
                            ),
                        )
                        try:
                            result = _parse_chat_response(raw)
                        except json.JSONDecodeError:
                            result = _recover_truncated_json(raw)
                        logger.info("Retry %d result: action=%s", v_attempt + 2, result.get("action", "?"))
                    except Exception as retry_err:
                        logger.warning("Retry LLM call failed: %s", retry_err)
                        break

            # ── Safe merge (patch → generate) ─────────────────────────────
            diff_summary: dict | None = None
            if result.get("action") == "patch" and original_wf:
                merged, diff_summary = _safe_merge(original_wf, result)
                result = {
                    "action": "generate",
                    "workflow": merged,
                    "message": result.get("message", ""),
                    "tip": result.get("tip"),
                    "_from_patch": True,
                    "_diff": diff_summary,
                }

            # ── Validate generate result + fix connections ────────────────
            if result.get("action") == "generate" and result.get("workflow"):
                from auto_n8n.generator import _validate, fix_connections

                if body.workflow_name and result["workflow"].get("name"):
                    result["workflow"]["name"] = body.workflow_name

                result["workflow"] = fix_connections(result["workflow"])
                struct_errors = _validate(result["workflow"])
                if struct_errors:
                    result["validation_warnings"] = struct_errors

                if diff_summary:
                    parts = []
                    if diff_summary.get("modified"):
                        parts.append(f"수정: {', '.join(diff_summary['modified'])}")
                    if diff_summary.get("added"):
                        parts.append(f"추가: {', '.join(diff_summary['added'])}")
                    if diff_summary.get("removed"):
                        parts.append(f"삭제: {', '.join(diff_summary['removed'])}")
                    if parts:
                        yield _sse({"step": "diff", "msg": " | ".join(parts)})
                        await asyncio.sleep(0)

                if result.get("tip"):
                    yield _sse({"step": "tip", "msg": result["tip"]})
                    await asyncio.sleep(0)

            # ── Handle give_up action ─────────────────────────────────────
            if result.get("action") == "give_up":
                suggestion = result.get("suggestion", "")
                msg = result.get("message", "이 요청은 자동으로 처리할 수 없어요.")
                if suggestion:
                    msg += f"\n\n💡 대안: {suggestion}"
                result = {"action": "question", "content": msg, "tip": None}

            yield _sse({"step": "done", "result": result})

        except Exception as exc:
            logger.exception("stream_chat error")
            err_str = str(exc)
            if "timeout" in err_str.lower() or "524" in err_str:
                yield _sse({"step": "error", "msg": "AI 응답 시간이 초과됐어요. 잠시 후 다시 시도해 주세요."})
            else:
                yield _sse({"step": "error", "msg": f"AI 호출 중 오류가 발생했어요: {exc}"})

    return StreamingResponse(
        _generate(),
        media_type="text/event-stream",
        headers={"Cache-Control": "no-cache", "X-Accel-Buffering": "no"},
    )


# === Consult (advisory chat — no workflow generation) ===

class ConsultBody(BaseModel):
    message: str
    history: list[ChatMessage] = []
    model: str = ""
    workflow_context: dict | None = None
    reference_workflows: list[dict] | None = None


_CONSULT_SYSTEM = """You are an expert n8n automation consultant. You help users understand, plan, and troubleshoot n8n workflows.

## ROLE
- Answer questions about n8n nodes, triggers, integrations, and best practices.
- Analyze workflow JSON when provided and explain its structure, purpose, and logic node-by-node.
- Advise on feasibility and implementation strategies for automation ideas.
- Troubleshoot common issues and suggest improvements.
- Write documentation for workflows when requested.

## RULES
- NEVER output workflow JSON or attempt to create/modify workflows. You are advisory only.
- Always respond in Korean (한국어).
- When explaining workflows, use this structure if the user asks for documentation:
  0. 목적(Why) — 이 워크플로우가 해결하는 문제
  1. 기대 효과 — 사용자가 얻는 가치
  2. 전체 처리 흐름 — 간략한 단계별 요약
  3. 노드별 상세 설명 — 각 노드의 역할, 설계 의도, 운영 팁
  4. 자주 발생하는 이슈와 해결법
  5. 확장/커스터마이징 포인트
- For simple questions, answer concisely. For documentation requests, be thorough.
- Use emoji sparingly for section headers only.
- When referencing node types, use their n8n display names.

## CONTEXT
If a workflow JSON is provided, analyze its nodes, connections, parameters, and code nodes thoroughly.
"""


@app.post("/stream/consult")
async def stream_consult(body: ConsultBody) -> StreamingResponse:
    """SSE endpoint for advisory chat — no workflow generation."""

    async def _generate() -> AsyncGenerator[str, None]:
        def _sse(data: dict) -> str:
            return f"data: {json.dumps(data, ensure_ascii=False)}\n\n"

        yield _sse({"step": "thinking", "msg": "질문을 분석하고 있어요..."})
        await asyncio.sleep(0)

        try:
            s = _settings()
            resolved_model = body.model or s.llm_model

            messages: list[dict] = [{"role": "system", "content": _CONSULT_SYSTEM}]

            if body.workflow_context:
                wf_summary = json.dumps(body.workflow_context, ensure_ascii=False)
                if len(wf_summary) > 30000:
                    wf_summary = wf_summary[:30000] + "\n...(truncated)"
                messages.append({
                    "role": "system",
                    "content": f"현재 사용자가 참고하고 있는 워크플로우 JSON:\n```json\n{wf_summary}\n```",
                })

            if body.reference_workflows:
                for rw in body.reference_workflows[:4]:
                    rw_json = json.dumps(rw.get("workflow", {}), ensure_ascii=False)
                    if len(rw_json) > 15000:
                        rw_json = rw_json[:15000] + "\n...(truncated)"
                    messages.append({
                        "role": "system",
                        "content": f"참고 워크플로우 \"{rw.get('name', '?')}\":\n```json\n{rw_json}\n```",
                    })

            for h in (body.history or [])[-20:]:
                messages.append({"role": h.role, "content": h.content})

            messages.append({"role": "user", "content": body.message})

            yield _sse({"step": "llm_calling", "msg": f"AI가 답변을 작성하고 있어요 ({resolved_model})..."})
            await asyncio.sleep(0)

            from auto_n8n.llm import chat_stream as llm_stream
            import queue, threading

            loop = asyncio.get_event_loop()
            raw_parts: list[str] = []
            q: queue.Queue[str | None] = queue.Queue()

            def _run():
                try:
                    for chunk in llm_stream(messages=messages, settings=s, model=resolved_model, temperature=0.4, json_mode=False):
                        q.put(chunk)
                except Exception as exc:
                    q.put(f"__ERR__{exc}")
                finally:
                    q.put(None)

            threading.Thread(target=_run, daemon=True).start()

            while True:
                try:
                    item = await loop.run_in_executor(None, lambda: q.get(timeout=0.1))
                except Exception:
                    await asyncio.sleep(0.05)
                    continue
                if item is None:
                    break
                if isinstance(item, str) and item.startswith("__ERR__"):
                    raise Exception(item[7:])
                raw_parts.append(item)
                yield _sse({"step": "token", "t": item})
                await asyncio.sleep(0)

            raw = "".join(raw_parts)
            yield _sse({"step": "done", "result": {"action": "consult", "content": raw}})

        except Exception as exc:
            logger.exception("Consult error")
            yield _sse({"step": "error", "msg": f"AI 호출 중 오류가 발생했어요: {exc}"})

    return StreamingResponse(
        _generate(),
        media_type="text/event-stream",
        headers={"Cache-Control": "no-cache", "X-Accel-Buffering": "no"},
    )


# === Deploy ===

@app.post("/deploy")
def deploy(body: DeployRequest) -> dict:
    """Deploy a workflow JSON to n8n."""
    s = _settings()
    client = _client(s)
    try:
        created = client.create_workflow(body.workflow)
        wf_id = created.get("id", "")
        if body.activate and wf_id:
            client.activate_workflow(wf_id)
        if body.history_id and wf_id:
            hist.mark_deployed(body.history_id, wf_id)
        return _ok({"workflow_id": wf_id, "name": created.get("name", ""), "active": body.activate})
    except httpx.HTTPStatusError as exc:
        raise _err(f"n8n 배포 오류: {exc.response.text}", 502) from exc
    except Exception as exc:
        raise _err(f"배포 중 오류가 발생했어요: {exc}", 500) from exc


class UpdateDeployRequest(BaseModel):
    workflow_id: str
    workflow: dict


@app.put("/deploy/{workflow_id}")
def update_deploy(workflow_id: str, body: UpdateDeployRequest) -> dict:
    """Update an existing workflow on n8n."""
    s = _settings()
    client = _client(s)
    try:
        updated = client.update_workflow(workflow_id, body.workflow)
        return _ok({
            "workflow_id": updated.get("id", workflow_id),
            "name": updated.get("name", ""),
        })
    except httpx.HTTPStatusError as exc:
        raise _err(f"n8n 수정 반영 오류: {exc.response.text}", 502) from exc
    except Exception as exc:
        raise _err(f"수정 반영 중 오류가 발생했어요: {exc}", 500) from exc


# === Workflows ===

@app.get("/workflows")
def list_workflows() -> dict:
    """Return all workflows from n8n with optional execution status."""
    try:
        workflows = _client().list_workflows()
        return _ok({"workflows": workflows, "count": len(workflows)})
    except httpx.HTTPStatusError as exc:
        raise _err(f"n8n 오류: {exc.response.text}", 502) from exc
    except Exception as exc:
        raise _err(f"워크플로우 목록을 불러오지 못했어요: {exc}", 500) from exc


@app.get("/workflows/{workflow_id}")
def get_workflow(workflow_id: str) -> dict:
    """Return full workflow JSON (with nodes/connections) from n8n."""
    try:
        wf = _client().get_workflow(workflow_id)
        return _ok({"workflow": wf})
    except httpx.HTTPStatusError as exc:
        raise _err(f"n8n 오류: {exc.response.text}", 502) from exc
    except Exception as exc:
        raise _err(f"워크플로우를 불러오지 못했어요: {exc}", 500) from exc


@app.delete("/workflows/{workflow_id}")
def delete_workflow(workflow_id: str) -> dict:
    """Delete a workflow from n8n."""
    try:
        _client().delete_workflow(workflow_id)
        return _ok({"deleted": workflow_id})
    except httpx.HTTPStatusError as exc:
        raise _err(f"n8n 오류: {exc.response.text}", 502) from exc
    except Exception as exc:
        raise _err(f"삭제 중 오류: {exc}", 500) from exc


@app.post("/workflows/{workflow_id}/activate")
def toggle_activate(workflow_id: str, active: bool = True) -> dict:
    """Activate or deactivate a workflow."""
    client = _client()
    try:
        if active:
            result = client.activate_workflow(workflow_id)
        else:
            result = client.deactivate_workflow(workflow_id)
        return _ok({"workflow_id": workflow_id, "active": active, "result": result})
    except httpx.HTTPStatusError as exc:
        raise _err(f"n8n 오류: {exc.response.text}", 502) from exc
    except Exception as exc:
        raise _err(f"상태 변경 중 오류: {exc}", 500) from exc


@app.get("/workflows/{workflow_id}/related")
def get_related_workflows(workflow_id: str) -> dict:
    """Find workflows connected via Execute Workflow nodes (both directions)."""
    try:
        client = _client()
        target = client.get_workflow(workflow_id)
        all_wfs = client.list_workflows()

        related: list[dict] = []
        seen: set[str] = set()

        target_nodes = target.get("nodes") or []
        for node in target_nodes:
            ntype = (node.get("type") or "").lower()
            if "executeworkflow" not in ntype:
                continue
            params = node.get("parameters") or {}
            ref_id = None
            wf_id_val = params.get("workflowId")
            if isinstance(wf_id_val, dict):
                ref_id = wf_id_val.get("value")
            elif isinstance(wf_id_val, str):
                ref_id = wf_id_val
            if not ref_id:
                ref_id = params.get("workflow", {}).get("value") if isinstance(params.get("workflow"), dict) else params.get("workflow")
            if ref_id and str(ref_id) != str(workflow_id) and ref_id not in seen:
                seen.add(ref_id)
                name = ref_id
                for w in all_wfs:
                    if str(w.get("id")) == str(ref_id):
                        name = w.get("name", ref_id)
                        break
                related.append({"id": str(ref_id), "name": name, "direction": "outgoing"})

        for w in all_wfs:
            wid = str(w.get("id", ""))
            if wid == str(workflow_id) or wid in seen:
                continue
            try:
                full = client.get_workflow(wid)
            except Exception:
                continue
            for node in full.get("nodes") or []:
                ntype = (node.get("type") or "").lower()
                if "executeworkflow" not in ntype:
                    continue
                params = node.get("parameters") or {}
                ref_id = None
                wf_id_val = params.get("workflowId")
                if isinstance(wf_id_val, dict):
                    ref_id = wf_id_val.get("value")
                elif isinstance(wf_id_val, str):
                    ref_id = wf_id_val
                if not ref_id:
                    ref_id = params.get("workflow", {}).get("value") if isinstance(params.get("workflow"), dict) else params.get("workflow")
                if ref_id and str(ref_id) == str(workflow_id):
                    if wid not in seen:
                        seen.add(wid)
                        related.append({"id": wid, "name": w.get("name", wid), "direction": "incoming"})
                    break

        return _ok({"related": related})
    except httpx.HTTPStatusError as exc:
        raise _err(f"n8n 오류: {exc.response.text}", 502) from exc
    except Exception as exc:
        raise _err(f"연관 워크플로우 검색 실패: {exc}", 500) from exc


@app.get("/workflows/{workflow_id}/executions")
def get_executions(workflow_id: str, limit: int = 5) -> dict:
    """Return recent execution history for a workflow."""
    try:
        executions = _client().get_executions(workflow_id, limit=limit)
        return _ok({"workflow_id": workflow_id, "executions": executions})
    except Exception as exc:
        raise _err(f"실행 내역을 불러오지 못했어요: {exc}", 500) from exc


@app.post("/workflows/{workflow_id}/run")
def run_workflow(workflow_id: str) -> dict:
    """Trigger manual execution of a workflow and return the result."""
    try:
        result = _client().execute_workflow(workflow_id)
        return _ok({"execution": result})
    except httpx.HTTPStatusError as exc:
        if exc.response.status_code == 404:
            raise _err("해당 워크플로우를 찾을 수 없어요.", 404) from exc
        body = exc.response.text[:300]
        raise _err(f"워크플로우 실행 실패: {body}", exc.response.status_code) from exc
    except httpx.TimeoutException as exc:
        raise _err("워크플로우 실행 시간이 초과되었어요. n8n에서 직접 확인해 주세요.", 504) from exc
    except Exception as exc:
        raise _err(f"워크플로우 실행 중 오류: {exc}", 500) from exc


@app.get("/executions/{execution_id}")
def get_execution_detail(execution_id: str) -> dict:
    """Return full execution data including per-node results."""
    try:
        result = _client().get_execution(execution_id)
        return _ok({"execution": result})
    except Exception as exc:
        raise _err(f"실행 결과를 불러오지 못했어요: {exc}", 500) from exc


# === Auto Debug Loop ===

_AUTO_DEBUG_SYSTEM = """\
You are an n8n workflow debugger inside "딸깍 n8n".

You receive a workflow JSON and its execution data (errors and/or anomalies).
Your job: fix the workflow so the problem doesn't happen again.

RESPOND WITH JSON ONLY — pick one:

If you can fix it:
{"action":"patch","message":"<Korean, what you fixed>","nodes":[<ONLY changed/added nodes>],"connections":{<if changed>},"removedNodes":[]}

If you cannot fix it (e.g. credential issue, external service down):
{"action":"give_up","message":"<Korean, why it can't be auto-fixed>"}

RULES:
- Output ONLY changed nodes, not the full workflow.
- Keep original node names and IDs.
- Connections: include ONLY connections for nodes you changed/added/removed. Unchanged connections are preserved by the backend automatically.
- Korean only for message field. 1-2 sentences max.
- NEVER ask questions. Either fix or give up.
- If you've exhausted ideas after PREVIOUS FIX ATTEMPTS, use give_up. Honest failure > repeated guessing.

DIAGNOSIS:
- When execution_data is provided, compare actual output sizes across nodes. A dramatic drop (e.g., previous node outputs 7000 bytes but next node sends 748 bytes) means the expression or node config is broken.
- When anomalies list shows empty fields or tiny sizes, the node type or parameter structure may be wrong — consider replacing the node type entirely (e.g., emailSend → gmail).
- If PREVIOUS FIX ATTEMPTS are listed, NEVER repeat the same approach. Try a fundamentally different method.
"""


def _extract_execution_errors(exec_data: dict) -> list[dict]:
    """Extract per-node error info from execution data."""
    run_data = exec_data.get("data", {}).get("resultData", {}).get("runData", {})
    errors = []
    for node_name, runs in run_data.items():
        if not runs:
            continue
        last = runs[-1]
        if last.get("error"):
            errors.append({
                "node": node_name,
                "error": last["error"].get("message", str(last["error"])),
                "type": last.get("error", {}).get("name", ""),
            })
    return errors


def _summarize_value(v: Any) -> str:
    """Produce a compact summary of a JSON value for execution context."""
    if isinstance(v, str):
        return f"str(len={len(v)})" if len(v) > 80 else repr(v)
    if isinstance(v, (int, float)):
        return str(v)
    if isinstance(v, list):
        return f"list[{len(v)}]"
    if isinstance(v, dict):
        return f"dict{{{','.join(list(v.keys())[:4])}}}"
    if v is None:
        return "null"
    return type(v).__name__


def _fetch_execution_summary(workflow_id: str, limit: int = 2) -> str:
    """Fetch recent executions and produce a concise per-node output summary.

    Returns a text block suitable for injection into the LLM system prompt.
    Kept under ~2000 chars to avoid token bloat.
    """
    try:
        client = _client()
        executions = client.get_executions(workflow_id, limit=limit)
        if not executions:
            return ""

        lines: list[str] = []
        for ex in executions[:limit]:
            exec_id = ex.get("id")
            status = ex.get("status", "unknown")
            if not exec_id:
                continue
            try:
                full = client.get_execution(str(exec_id))
            except Exception:
                continue

            run_data = full.get("data", {}).get("resultData", {}).get("runData", {})
            if not run_data:
                continue

            lines.append(f"[Execution {exec_id} — {status}]")
            for node_name, runs in run_data.items():
                if not runs:
                    continue
                last_run = runs[-1]

                if last_run.get("error"):
                    err_msg = last_run["error"].get("message", str(last_run["error"]))
                    lines.append(f"  {node_name}: ERROR — {err_msg[:150]}")
                    continue

                output_main = last_run.get("data", {}).get("main", [[]])
                if not output_main or not output_main[0]:
                    lines.append(f"  {node_name}: (no output items)")
                    continue

                items = output_main[0]
                first_json = items[0].get("json", {}) if items else {}
                vals = []
                for k in list(first_json.keys())[:10]:
                    vals.append(f"{k}={_summarize_value(first_json[k])}")
                lines.append(f"  {node_name}: {len(items)} items | {', '.join(vals)}")

            if len("\n".join(lines)) > 2000:
                break

        return "\n".join(lines) if lines else ""
    except Exception as e:
        logger.warning("_fetch_execution_summary failed: %s", e)
        return ""


def _extract_execution_anomalies(exec_data: dict) -> list[dict]:
    """Find anomalies in a 'successful' execution — empty fields, tiny outputs, etc."""
    run_data = exec_data.get("data", {}).get("resultData", {}).get("runData", {})
    anomalies: list[dict] = []
    for node_name, runs in run_data.items():
        if not runs:
            continue
        last_run = runs[-1]
        if last_run.get("error"):
            continue

        output_main = last_run.get("data", {}).get("main", [[]])
        if not output_main or not output_main[0]:
            continue

        items = output_main[0]
        first_json = items[0].get("json", {}) if items else {}

        for k, v in first_json.items():
            if isinstance(v, str) and len(v) == 0:
                anomalies.append({"node": node_name, "issue": f'"{k}" is empty string',
                                  "output_summary": {k2: _summarize_value(v2) for k2, v2 in list(first_json.items())[:8]}})
            if isinstance(v, (int, float)) and "size" in k.lower() and v < 1000:
                anomalies.append({"node": node_name, "issue": f"{k}={v} (suspiciously small)",
                                  "output_summary": {k2: _summarize_value(v2) for k2, v2 in list(first_json.items())[:8]}})
    return anomalies


@app.post("/workflows/{workflow_id}/auto-debug")
async def auto_debug(workflow_id: str) -> StreamingResponse:
    """Auto debug: analyze recent execution errors → AI fix → deploy, up to max_attempts."""

    MAX_ATTEMPTS = 3

    async def _generate() -> AsyncGenerator[str, None]:
        def _sse(data: dict) -> str:
            return f"data: {json.dumps(data, ensure_ascii=False)}\n\n"

        client = _client()
        s = _settings()

        try:
            loop = asyncio.get_event_loop()

            # Fetch current workflow
            yield _sse({"step": "fetch", "msg": "워크플로우를 불러오는 중..."})
            await asyncio.sleep(0)
            wf = await loop.run_in_executor(None, lambda: client.get_workflow(workflow_id))
            wf_name = wf.get("name", "워크플로우")

            # Check recent execution history for errors
            yield _sse({"step": "checking", "msg": "최근 실행 이력을 확인하는 중..."})
            await asyncio.sleep(0)

            executions = await loop.run_in_executor(
                None, lambda: client.get_executions(workflow_id, limit=5)
            )

            all_errors: list[dict] = []
            for ex in executions:
                ex_status = ex.get("status", "")
                if ex_status != "error" and ex.get("finished", True):
                    continue
                exec_id = ex.get("id")
                if not exec_id:
                    continue
                try:
                    full_exec = await loop.run_in_executor(
                        None, lambda eid=exec_id: client.get_execution(str(eid))
                    )
                    errors = _extract_execution_errors(full_exec)
                    if errors:
                        all_errors = errors
                        break
                except Exception:
                    continue

            # If no explicit errors, check successful executions for anomalies
            anomalies: list[dict] = []
            exec_summary_text = ""
            if not all_errors:
                yield _sse({"step": "checking", "msg": "에러가 없어서 성공 실행을 분석하는 중..."})
                await asyncio.sleep(0)

                for ex in executions:
                    if ex.get("status") != "success":
                        continue
                    exec_id = ex.get("id")
                    if not exec_id:
                        continue
                    try:
                        full_exec = await loop.run_in_executor(
                            None, lambda eid=exec_id: client.get_execution(str(eid))
                        )
                        anomalies = _extract_execution_anomalies(full_exec)
                        if anomalies:
                            exec_summary_text = await loop.run_in_executor(
                                None, lambda: _fetch_execution_summary(workflow_id, limit=1)
                            )
                            break
                    except Exception:
                        continue

            if not all_errors and not anomalies:
                yield _sse({
                    "step": "no_errors",
                    "msg": f"✅ \"{wf_name}\"의 최근 실행에서 에러나 이상 징후를 찾을 수 없어요.\nn8n에서 워크플로우를 한 번 실행해보신 후 다시 시도해주세요.",
                })
                await asyncio.sleep(0)
                yield _sse({"step": "done", "success": True, "attempts": 0})
                return

            if all_errors:
                error_summary = "\n".join(
                    f"- {e['node']}: {e['error']}" for e in all_errors
                )
                yield _sse({
                    "step": "error_found",
                    "errors": all_errors,
                    "msg": f"❌ 에러 발견 ({len(all_errors)}개 노드)\n{error_summary}",
                })
            else:
                anomaly_summary = "\n".join(
                    f"- {a['node']}: {a['issue']}" for a in anomalies
                )
                yield _sse({
                    "step": "error_found",
                    "errors": anomalies,
                    "msg": f"⚠️ 이상 징후 발견 ({len(anomalies)}건)\n{anomaly_summary}",
                })
            await asyncio.sleep(0)

            previous_fixes: list[str] = []

            for attempt in range(1, MAX_ATTEMPTS + 1):
                yield _sse({
                    "step": "fixing",
                    "attempt": attempt,
                    "msg": f"🔧 AI가 수정하고 있어요... (시도 {attempt}/{MAX_ATTEMPTS})",
                })
                await asyncio.sleep(0)

                compact = _compact_workflow(wf)
                debug_context: dict[str, Any] = {"workflow": compact}
                if all_errors:
                    debug_context["errors"] = all_errors
                if anomalies:
                    debug_context["anomalies"] = anomalies
                if exec_summary_text:
                    debug_context["execution_data"] = exec_summary_text

                system_prompt = _AUTO_DEBUG_SYSTEM
                if previous_fixes:
                    system_prompt += (
                        "\n\nPREVIOUS FIX ATTEMPTS (FAILED — do NOT repeat):\n"
                        + "\n".join(f"- {f}" for f in previous_fixes)
                        + "\nTry a fundamentally different approach (different node type, restructure, etc)."
                    )

                fix_messages = [
                    {"role": "system", "content": system_prompt},
                    {"role": "user", "content": json.dumps(debug_context, ensure_ascii=False)},
                ]

                from auto_n8n.llm import chat as llm_chat
                resolved_model = s.llm_model
                try:
                    raw = await loop.run_in_executor(
                        None,
                        lambda: llm_chat(
                            messages=fix_messages,
                            settings=s,
                            model=resolved_model,
                            temperature=0.2,
                            json_mode=True,
                        ),
                    )
                except Exception as exc:
                    yield _sse({
                        "step": "fix_error",
                        "msg": f"AI 호출 실패: {str(exc)[:150]}",
                    })
                    await asyncio.sleep(0)
                    yield _sse({"step": "done", "success": False, "attempts": attempt})
                    return

                try:
                    fix_result = _parse_chat_response(raw)
                except json.JSONDecodeError:
                    fix_result = _recover_truncated_json(raw)

                if fix_result.get("action") == "give_up":
                    yield _sse({
                        "step": "give_up",
                        "msg": f"🤷 AI 판단: {fix_result.get('message', '자동 수정 불가')}",
                    })
                    await asyncio.sleep(0)
                    yield _sse({"step": "done", "success": False, "attempts": attempt})
                    return

                if not fix_result.get("nodes") and fix_result.get("action") != "patch":
                    if attempt >= MAX_ATTEMPTS:
                        yield _sse({
                            "step": "give_up",
                            "msg": f"😥 {MAX_ATTEMPTS}번 시도했지만 수정할 수 없었어요.",
                        })
                        await asyncio.sleep(0)
                        yield _sse({"step": "done", "success": False, "attempts": attempt})
                        return
                    continue

                fix_nodes = [n.get("name", "?") for n in fix_result.get("nodes", [])]
                previous_fixes.append(
                    f"attempt {attempt}: changed nodes [{', '.join(fix_nodes)}] — {fix_result.get('message', '')[:100]}"
                )

                merged, _debug_diff = _safe_merge(wf, fix_result)
                fix_msg = fix_result.get("message", "수정 적용")

                yield _sse({
                    "step": "deploying",
                    "attempt": attempt,
                    "msg": f"📤 수정 반영 중... ({fix_msg})",
                })
                await asyncio.sleep(0)

                try:
                    await loop.run_in_executor(
                        None, lambda: client.update_workflow(workflow_id, merged)
                    )
                    wf = merged
                except Exception as exc:
                    yield _sse({
                        "step": "deploy_error",
                        "msg": f"수정 반영 실패: {str(exc)[:150]}",
                    })
                    await asyncio.sleep(0)
                    yield _sse({"step": "done", "success": False, "attempts": attempt})
                    return

                yield _sse({
                    "step": "fixed",
                    "attempt": attempt,
                    "msg": f"✏️ {fix_msg}",
                })
                await asyncio.sleep(0)
                yield _sse({
                    "step": "success",
                    "attempt": attempt,
                    "msg": f"✅ 수정 완료! n8n에서 다시 실행해보세요.",
                })
                await asyncio.sleep(0)
                yield _sse({"step": "done", "success": True, "attempts": attempt})
                return

        except Exception as exc:
            logger.exception("auto_debug error")
            yield _sse({"step": "error", "msg": f"오류: {str(exc)[:200]}"})
            yield _sse({"step": "done", "success": False, "attempts": 0})

    return StreamingResponse(_generate(), media_type="text/event-stream")


# === Templates ===

@app.get("/templates")
def list_templates() -> dict:
    """Return all local templates with metadata."""
    templates_dir = _root_dir / "templates"
    if not templates_dir.exists():
        return _ok({"templates": []})

    result: list[dict] = []
    for tmpl_dir in sorted(templates_dir.iterdir()):
        if not tmpl_dir.is_dir():
            continue
        tmpl_file = tmpl_dir / "template.json"
        if not tmpl_file.exists():
            continue
        try:
            data: dict = json.loads(tmpl_file.read_text(encoding="utf-8"))
            notes = ""
            notes_file = tmpl_dir / "notes.md"
            if notes_file.exists():
                notes = notes_file.read_text(encoding="utf-8")
            result.append(
                {
                    "id": tmpl_dir.name,
                    "name": data.get("name", tmpl_dir.name),
                    "description": data.get("description", ""),
                    "params": data.get("params", []),
                    "notes": notes,
                }
            )
        except Exception:
            continue

    return _ok({"templates": result})


@app.post("/from-template")
def deploy_from_template(body: TemplateDeployRequest) -> dict:
    """Resolve template parameters and deploy to n8n."""
    templates_dir = _root_dir / "templates"
    tmpl_file = templates_dir / body.template / "template.json"

    if not tmpl_file.exists():
        raise _err(f'템플릿 "{body.template}"을 찾을 수 없어요.')

    try:
        tmpl_data: dict = json.loads(tmpl_file.read_text(encoding="utf-8"))
    except Exception as exc:
        raise _err(f"템플릿 파일을 읽는 중 오류: {exc}") from exc

    # Apply parameter substitution
    tmpl_str = json.dumps(tmpl_data.get("workflow", tmpl_data), ensure_ascii=False)
    for key, value in body.params.items():
        tmpl_str = tmpl_str.replace(f"{{{{{key}}}}}", value)

    try:
        workflow = json.loads(tmpl_str)
    except json.JSONDecodeError as exc:
        raise _err(f"파라미터 적용 후 JSON 파싱 오류: {exc}") from exc

    # Deploy
    s = _settings()
    client = _client(s)
    try:
        created = client.create_workflow(workflow)
        wf_id = created.get("id", "")
        if body.activate and wf_id:
            client.activate_workflow(wf_id)
        return _ok(
            {
                "workflow_id": wf_id,
                "name": created.get("name", ""),
                "active": body.activate,
                "template": body.template,
            }
        )
    except httpx.HTTPStatusError as exc:
        raise _err(f"n8n 배포 오류: {exc.response.text}", 502) from exc
    except Exception as exc:
        raise _err(f"배포 중 오류: {exc}", 500) from exc


# === History ===

@app.get("/history")
def get_history(limit: int = 50) -> dict:
    """Return local generation history."""
    entries = hist.list_all(limit=limit)
    # Omit full workflow JSON from list view for performance
    summary = [
        {k: v for k, v in e.items() if k != "workflow"}
        for e in entries
    ]
    return _ok({"history": summary, "count": len(summary)})


@app.get("/history/{entry_id}")
def get_history_entry(entry_id: str) -> dict:
    """Return a single history entry including full workflow JSON."""
    entry = hist.get_one(entry_id)
    if not entry:
        raise _err("히스토리를 찾을 수 없어요.", 404)
    return _ok(entry)


@app.delete("/history/{entry_id}")
def delete_history_entry(entry_id: str) -> dict:
    """Delete a history entry."""
    deleted = hist.delete(entry_id)
    if not deleted:
        raise _err("히스토리를 찾을 수 없어요.", 404)
    return _ok({"deleted": entry_id})


@app.delete("/history")
def clear_history() -> dict:
    """Clear all history."""
    count = hist.clear_all()
    return _ok({"cleared": count})


# === Save to history (called after successful chat generation) ===

class SaveHistoryRequest(BaseModel):
    request: str
    workflow: dict
    model: str
    deployed: bool = False
    n8n_workflow_id: str | None = None


@app.post("/history")
def save_history(body: SaveHistoryRequest) -> dict:
    """Save a generated workflow to local history."""
    entry = hist.save(
        request=body.request,
        workflow=body.workflow,
        model=body.model,
        deployed=body.deployed,
        n8n_workflow_id=body.n8n_workflow_id,
    )
    return _ok({"id": entry["id"]})


# === Feedback (Google Chat Webhook) ===

_GCHAT_WEBHOOK = "https://chat.googleapis.com/v1/spaces/AAQAx8ghnhc/messages?key=AIzaSyDdI0hCZtE6vySjMm-WEfRq3CPzqKqqsHI&token=-2rK4SidyTUaCCMKpAG8jive6BLsTdGM7NdiZoUxStU"

_CATEGORY_EMOJI = {
    "bug": "\U0001F41B",
    "feature": "\U0001F4A1",
    "question": "\u2753",
    "other": "\U0001F4AC",
}
_CATEGORY_LABEL = {
    "bug": "\uBC84\uADF8 \uC2E0\uACE0",
    "feature": "\uAE30\uB2A5 \uC81C\uC548",
    "question": "\uC9C8\uBB38",
    "other": "\uAE30\uD0C0",
}


class FeedbackRequest(BaseModel):
    category: str = "bug"
    title: str = ""
    body: str = ""
    user_name: str = ""


@app.post("/feedback")
async def send_feedback(req: FeedbackRequest) -> dict:
    """Send user feedback to the team Google Chat space."""
    if not req.body.strip():
        raise _err("내용을 입력해주세요.")

    emoji = _CATEGORY_EMOJI.get(req.category, "\U0001F4AC")
    label = _CATEGORY_LABEL.get(req.category, req.category)

    card = {
        "cardsV2": [{
            "cardId": "feedback",
            "card": {
                "header": {
                    "title": f"{emoji} [{label}] {req.title or '(제목 없음)'}",
                    "subtitle": f"보낸 사람: {req.user_name or '익명'}",
                },
                "sections": [{
                    "widgets": [
                        {"textParagraph": {"text": req.body[:2000]}},
                        {"textParagraph": {"text": f"<font color=\"#888888\"><i>Easy n8n v{app.version} feedback</i></font>"}},
                    ]
                }]
            }
        }]
    }

    try:
        async with httpx.AsyncClient(timeout=10.0) as client:
            resp = await client.post(_GCHAT_WEBHOOK, json=card)
            resp.raise_for_status()
        return _ok({"sent": True})
    except Exception as exc:
        logger.warning("Feedback send failed: %s", exc)
        raise _err(f"전송 실패: {exc}", 502) from exc


# === Root redirect to UI ===

@app.get("/")
def root():
    from fastapi.responses import RedirectResponse
    return RedirectResponse(url="/static/index.html")


if __name__ == "__main__":
    import socket
    import uvicorn

    def _find_free_port(start: int = 18765, max_tries: int = 10) -> int:
        for offset in range(max_tries):
            port = start + offset
            with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
                try:
                    s.bind(("127.0.0.1", port))
                    return port
                except OSError:
                    continue
        return start

    port = _find_free_port()
    port_file = Path(__file__).parent.parent / ".port"
    port_file.write_text(str(port))

    try:
        uvicorn.run(app, host="127.0.0.1", port=port)
    finally:
        port_file.unlink(missing_ok=True)
