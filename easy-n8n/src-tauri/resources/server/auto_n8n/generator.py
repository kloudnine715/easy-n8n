"""Generate and validate n8n workflow JSON from natural language."""

from __future__ import annotations

import json
import re
from dataclasses import dataclass, field

from auto_n8n.config import Settings
from auto_n8n.llm import chat
from auto_n8n.prompts.workflow import build_fix_messages, build_messages

MAX_RETRIES = 2


@dataclass
class GenerationResult:
    workflow: dict
    raw_json: str
    retries: int = 0
    errors: list[str] = field(default_factory=list)


def generate_workflow(
    description: str,
    settings: Settings,
    *,
    model: str | None = None,
) -> GenerationResult:
    """Generate a workflow JSON, validate, and auto-fix up to MAX_RETRIES times."""
    messages = build_messages(description)
    raw = chat(messages=messages, settings=settings, model=model, json_mode=True)
    workflow_json = _extract_json(raw)
    errors = _validate(workflow_json)

    retries = 0
    while errors and retries < MAX_RETRIES:
        retries += 1
        fix_messages = build_fix_messages(json.dumps(workflow_json, indent=2), errors)
        raw = chat(messages=fix_messages, settings=settings, model=model, json_mode=True)
        workflow_json = _extract_json(raw)
        errors = _validate(workflow_json)

    return GenerationResult(
        workflow=workflow_json,
        raw_json=json.dumps(workflow_json, indent=2, ensure_ascii=False),
        retries=retries,
        errors=errors,
    )


def _extract_json(text: str) -> dict:
    """Extract a JSON object from LLM output, stripping markdown fences."""
    text = text.strip()
    fence = re.match(r"```(?:json)?\s*\n?(.*?)```", text, re.DOTALL)
    if fence:
        text = fence.group(1).strip()
    return json.loads(text)


def fix_connections(workflow: dict) -> dict:
    """Auto-fix broken/missing connections and sanitize node structure."""
    nodes = workflow.get("nodes", [])
    if len(nodes) < 2:
        return workflow

    # --- Phase 1: sanitize nodes (ensure required fields) ---
    import uuid as _uuid

    seen_ids: set[str] = set()
    seen_names: set[str] = set()
    for node in nodes:
        if not node.get("id") or node["id"] in seen_ids:
            node["id"] = str(_uuid.uuid4())
        seen_ids.add(node["id"])

        ntype = node.get("type", "")
        if ntype and not ntype.startswith("n8n-nodes-base."):
            node["type"] = f"n8n-nodes-base.{ntype}"

        if not node.get("name"):
            node["name"] = ntype.replace("n8n-nodes-base.", "") or f"Node_{len(seen_names)}"
        if node["name"] in seen_names:
            node["name"] = f"{node['name']} {len(seen_names)}"
        seen_names.add(node["name"])

        if not node.get("position"):
            node["position"] = [250 + len(seen_names) * 250, 300]

        if "parameters" not in node:
            node["parameters"] = {}

        if "typeVersion" not in node:
            node["typeVersion"] = 1

    # --- Phase 2: fix connections ---
    connections = workflow.get("connections") or {}
    node_names = {n["name"] for n in nodes}

    # Remove connections referencing non-existent nodes
    clean_connections: dict = {}
    for src, mapping in connections.items():
        if src not in node_names:
            continue
        if not isinstance(mapping, dict):
            continue
        clean_main = []
        for targets_list in mapping.get("main", []):
            if isinstance(targets_list, list):
                clean_targets = [t for t in targets_list if t.get("node") in node_names]
                clean_main.append(clean_targets)
            else:
                clean_main.append([])
        if any(clean_main):
            clean_connections[src] = {"main": clean_main}

    # Find orphan nodes (not connected as source or target)
    connected_as_source = set(clean_connections.keys())
    connected_as_target: set[str] = set()
    for mapping in clean_connections.values():
        for targets_list in mapping.get("main", []):
            for tgt in targets_list:
                connected_as_target.add(tgt.get("node", ""))

    all_connected = connected_as_source | connected_as_target
    orphans = node_names - all_connected

    if len(orphans) <= 1 and len(connected_as_source) >= len(nodes) - 2:
        workflow["connections"] = clean_connections
        return workflow

    # Too many orphans — rebuild connections by position
    sorted_nodes = sorted(
        nodes,
        key=lambda n: (n.get("position", [0, 0])[0], n.get("position", [0, 0])[1]),
    )

    new_connections = dict(clean_connections)
    for i in range(len(sorted_nodes) - 1):
        src_name = sorted_nodes[i].get("name", "")
        nxt_name = sorted_nodes[i + 1].get("name", "")
        if not src_name or not nxt_name:
            continue
        if src_name in new_connections:
            continue

        new_connections[src_name] = {
            "main": [[{"node": nxt_name, "type": "main", "index": 0}]]
        }

    workflow["connections"] = new_connections

    # --- Phase 3: ensure settings ---
    if "settings" not in workflow:
        workflow["settings"] = {"executionOrder": "v1"}

    return workflow


def _validate(workflow: dict) -> list[str]:
    """Return a list of structural errors (empty list == valid)."""
    errors: list[str] = []

    if "nodes" not in workflow or not isinstance(workflow.get("nodes"), list):
        errors.append("Missing or invalid 'nodes' array.")
        return errors

    if len(workflow["nodes"]) == 0:
        errors.append("Workflow has zero nodes.")
        return errors

    node_names: set[str] = set()
    has_trigger = False
    for idx, node in enumerate(workflow["nodes"]):
        name = node.get("name")
        if not name:
            errors.append(f"Node at index {idx} has no 'name'.")
        elif name in node_names:
            errors.append(f"Duplicate node name: '{name}'.")
        else:
            node_names.add(name)

        ntype = node.get("type", "")
        if not ntype:
            errors.append(f"Node '{name}' has no 'type'.")
        if "trigger" in ntype.lower() or "webhook" in ntype.lower():
            has_trigger = True

        if "position" not in node:
            errors.append(f"Node '{name}' missing 'position'.")

    if not has_trigger:
        errors.append("Workflow has no trigger node. The first node must be a trigger.")

    connections = workflow.get("connections")
    if connections is not None and isinstance(connections, dict):
        for src, mapping in connections.items():
            if src not in node_names:
                errors.append(f"Connection source '{src}' not found in nodes.")
            if isinstance(mapping, dict):
                for targets_list in mapping.get("main", []):
                    if isinstance(targets_list, list):
                        for tgt in targets_list:
                            tgt_name = tgt.get("node", "")
                            if tgt_name not in node_names:
                                errors.append(
                                    f"Connection target '{tgt_name}' not found in nodes."
                                )

    return errors
