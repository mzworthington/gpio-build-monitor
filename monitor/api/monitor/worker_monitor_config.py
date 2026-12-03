#!/usr/bin/env python3

"""Build Worker MONITOR_CONFIG payloads without hub runtime deps (aiohttp, tokens)."""

from typing import Any


def worker_monitor_config_from_raw(raw: Any) -> dict[str, Any]:
    """Build Worker MONITOR_CONFIG JSON payload from integrations.yaml content.

    Skips tokens, template placeholders, and local-only fields (outputs/webhooks).
    """
    data = raw if isinstance(raw, dict) else {}
    integrations: list[dict[str, Any]] = []
    for item in data.get("integrations") or []:
        if not isinstance(item, dict):
            continue
        kind = str(item.get("type", "")).upper()
        username = str(item.get("username") or "").strip()
        repo = str(item.get("repo") or "").strip()
        if not kind or not username or not repo:
            continue
        if username.startswith("your-") or repo.startswith("your-"):
            continue
        entry: dict[str, Any] = {"type": kind, "username": username, "repo": repo}
        for optional_key in ("label", "site"):
            raw_value = item.get(optional_key)
            if isinstance(raw_value, str) and raw_value.strip():
                entry[optional_key] = raw_value.strip()
        if kind == "GITHUB":
            branch = item.get("branch")
            if branch:
                entry["branch"] = branch
            patterns = item.get("excluded_workflow_patterns") or []
            if patterns:
                entry["excluded_workflow_patterns"] = list(patterns)
            excluded = item.get("excluded_workflows") or []
            if excluded:
                entry["excluded_workflows"] = list(excluded)
        elif kind == "CIRCLECI":
            excluded = item.get("excluded_workflows") or []
            if excluded:
                entry["excluded_workflows"] = list(excluded)
        else:
            continue
        integrations.append(entry)

    poll = data.get("poll_in_seconds", 30)
    try:
        poll_in_seconds = int(poll)
    except (TypeError, ValueError):
        poll_in_seconds = 30
    if poll_in_seconds <= 0:
        poll_in_seconds = 30

    return {"poll_in_seconds": poll_in_seconds, "integrations": integrations}
