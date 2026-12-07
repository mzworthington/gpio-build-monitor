#!/usr/bin/env python3

import ast
from pathlib import Path

from menu_bar import last_valid_payload, plugin_output, snapshot_headers, title_for


def test_isinstance_checks_do_not_use_pep604_unions():
    source = (Path(__file__).resolve().parents[1] / "menu_bar.py").read_text(encoding="utf-8")
    tree = ast.parse(source)
    unions = []
    for node in ast.walk(tree):
        if not isinstance(node, ast.Call):
            continue
        func = node.func
        if not isinstance(func, ast.Name) or func.id != "isinstance":
            continue
        for arg in node.args[1:]:
            if isinstance(arg, ast.BinOp) and isinstance(arg.op, ast.BitOr):
                unions.append(ast.unparse(arg))
    assert unions == []


def test_title_maps_like_gpio_lights():
    assert title_for({"status": "PASS", "is_running": False, "fetching": False}) == (
        "PASS",
        "green",
        "checkmark.circle.fill",
    )
    assert title_for({"status": "FAIL", "is_running": False, "fetching": False}) == (
        "FAIL",
        "red",
        "xmark.octagon.fill",
    )
    assert title_for({"status": "FAIL", "is_running": True, "fetching": False}) == (
        "FAIL",
        "red",
        "xmark.octagon.fill",
    )
    assert title_for({"status": "PASS", "is_running": True, "fetching": False}) == (
        "RUN",
        "yellow",
        "arrow.triangle.2.circlepath",
    )
    assert title_for({"status": "CONNECTION_ERROR", "is_running": False, "fetching": False}) == (
        "ERR",
        "purple",
        "exclamationmark.triangle.fill",
    )
    assert title_for({"status": "APPROVAL", "is_running": False, "fetching": False}) == (
        "WAIT",
        "yellow",
        "hand.raised.fill",
    )
    assert title_for({"status": "NONE", "is_running": False, "fetching": True}) == (
        "…",
        "blue",
        "ellipsis.circle.fill",
    )
    assert title_for({"status": "NONE", "is_running": False, "fetching": False}) == (
        "IDLE",
        "gray",
        "circle",
    )
    assert title_for({"status": "UNKNOWN", "is_running": False, "fetching": False}) == (
        "UNK",
        "red",
        "questionmark.diamond.fill",
    )


def test_plugin_title_is_an_sf_symbol_not_run_text():
    text = plugin_output(
        {"status": "PASS", "is_running": True, "fetching": False, "builds": []},
        dashboard_url="https://monitor.mzworthington.co.uk",
    )
    title = text.splitlines()[0]
    assert "RUN" not in title.split("|")[0]
    assert title.startswith("\u200b | ")
    assert "sfimage=arrow.triangle.2.circlepath" in title
    assert "sfcolor=yellow" in title
    assert "tooltip=RUN" in title


def test_plugin_output_groups_attention_and_repos():
    text = plugin_output(
        {
            "status": "FAIL",
            "is_running": True,
            "fetching": False,
            "builds": [
                {
                    "repo": "mzworthington/edge-dns",
                    "workflow": "Pulumi",
                    "status": "PASS",
                    "url": "https://github.com/mzworthington/edge-dns/actions/1",
                },
                {
                    "repo": "mzworthington/archlens",
                    "workflow": "CI",
                    "status": "FAIL",
                    "url": "https://github.com/mzworthington/archlens/actions/2",
                },
                {
                    "repo": "mzworthington/archlens",
                    "workflow": "CodeQL Analysis",
                    "status": "RUNNING",
                    "url": "https://github.com/mzworthington/archlens/actions/3",
                },
            ],
        },
        dashboard_url="https://monitor.mzworthington.co.uk",
    )
    lines = text.splitlines()
    assert lines[0].startswith("\u200b | ")
    assert "sfimage=xmark.octagon.fill" in lines[0]
    assert "Needs attention" in text
    assert "archlens · CI" in text
    assert "sfimage=xmark.octagon.fill" in [line for line in lines if "archlens · CI" in line][0]
    assert "Watched" in text
    assert any(
        line.startswith("archlens") and "sfimage=" in line and not line.startswith("--") for line in lines
    )
    assert any(
        line.startswith("-- CI") and "href=https://github.com/mzworthington/archlens/actions/2" in line
        for line in lines
    )
    assert any(line.startswith("-- CodeQL Analysis") for line in lines)
    assert any(line.startswith("edge-dns") for line in lines)
    assert any(line.startswith("-- Pulumi") for line in lines)
    assert any(
        line.startswith("-- Open on GitHub") and "href=https://github.com/mzworthington/archlens" in line
        for line in lines
    )
    assert "mzworthington/archlens CI FAIL |" not in text
    assert any(
        line.startswith("Open monitor") and "href=https://monitor.mzworthington.co.uk" in line for line in lines
    )
    assert any(line.startswith("Refresh") and "refresh=true" in line for line in lines)


def test_plugin_output_shows_open_prs_only_when_positive():
    text = plugin_output(
        {
            "status": "PASS",
            "is_running": False,
            "fetching": False,
            "builds": [
                {
                    "repo": "acme/web",
                    "workflow": "CI",
                    "status": "PASS",
                    "url": "https://github.com/acme/web/actions/1",
                    "pull_requests": {
                        "count": 2,
                        "url": "https://github.com/acme/web/pulls",
                        "items": [
                            {
                                "number": 1,
                                "title": "Ready",
                                "url": "https://github.com/acme/web/pull/1",
                                "draft": False,
                            },
                            {
                                "number": 2,
                                "title": "WIP",
                                "url": "https://github.com/acme/web/pull/2",
                                "draft": True,
                            },
                        ],
                    },
                },
                {
                    "repo": "acme/ops",
                    "workflow": "CI",
                    "status": "PASS",
                    "url": "https://github.com/acme/ops/actions/1",
                    "pull_requests": {
                        "count": 0,
                        "url": "https://github.com/acme/ops/pulls",
                        "items": [],
                    },
                },
            ],
        },
    )
    assert any(
        "-- 2 open PRs" in line and "href=https://github.com/acme/web/pulls" in line
        for line in text.splitlines()
    )
    assert any(
        "---- Ready" in line and "href=https://github.com/acme/web/pull/1" in line
        for line in text.splitlines()
    )
    assert any("---- WIP (draft)" in line for line in text.splitlines())
    assert "open PR" not in "\n".join(
        line for line in text.splitlines() if line.startswith("ops") or line.startswith("--") and "ops" in line
    )
    assert "-- 0 open" not in text


def test_plugin_output_shows_security_findings_only_when_positive():
    text = plugin_output(
        {
            "status": "PASS",
            "is_running": False,
            "fetching": False,
            "builds": [
                {
                    "repo": "acme/web",
                    "workflow": "CI",
                    "status": "PASS",
                    "url": "https://github.com/acme/web/actions/1",
                    "security": {
                        "count": 3,
                        "url": "https://github.com/acme/web/security",
                        "vulnerabilities": {
                            "count": 2,
                            "url": "https://github.com/acme/web/security/dependabot",
                            "items": [
                                {
                                    "number": 1,
                                    "title": "XSS",
                                    "severity": "high",
                                    "url": "https://github.com/acme/web/security/dependabot/1",
                                    "state": "open",
                                },
                                {
                                    "number": 2,
                                    "title": "RCE",
                                    "severity": "critical",
                                    "url": "https://github.com/acme/web/security/dependabot/2",
                                    "state": "open",
                                },
                            ],
                        },
                        "codeql": {
                            "count": 1,
                            "url": "https://github.com/acme/web/security/code-scanning",
                            "items": [
                                {
                                    "number": 9,
                                    "title": "SQL injection",
                                    "severity": "high",
                                    "url": "https://github.com/acme/web/security/code-scanning/9",
                                    "state": "open",
                                },
                            ],
                        },
                    },
                },
                {
                    "repo": "acme/ops",
                    "workflow": "CI",
                    "status": "PASS",
                    "url": "https://github.com/acme/ops/actions/1",
                    "security": None,
                },
            ],
        },
    )
    assert any(
        "-- 3 security findings" in line
        and "href=https://github.com/acme/web/security" in line
        for line in text.splitlines()
    )
    assert any("---- XSS (high)" in line for line in text.splitlines())
    assert any("---- SQL injection (high)" in line for line in text.splitlines())
    assert "-- 0 security" not in text


def test_plugin_output_empty_builds():
    text = plugin_output(
        {"status": "NONE", "is_running": False, "fetching": False, "builds": []},
        dashboard_url="https://monitor.example",
    )
    assert "No builds yet" in text
    assert "Needs attention" not in text
    assert "Watched" not in text


def test_snapshot_headers_identify_the_client():
    headers = snapshot_headers()
    assert headers["Accept"] == "application/json"
    assert "gpio-build-monitor" in headers["User-Agent"]


def test_last_valid_payload_keeps_builds_when_next_is_empty():
    previous = {
        "status": "FAIL",
        "is_running": False,
        "fetching": False,
        "builds": [
            {
                "repo": "acme/web",
                "workflow": "CI",
                "status": "FAIL",
                "url": "https://github.com/acme/web/actions/1",
            }
        ],
    }
    next_payload = {"status": "NONE", "is_running": False, "fetching": False, "builds": []}
    kept = last_valid_payload(previous, next_payload)
    text = plugin_output(kept, dashboard_url="https://monitor.example")
    assert "No builds yet" not in text
    assert "CI" in text
    assert kept["status"] == "FAIL"


def test_plugin_output_colors_repo_yellow_when_in_progress_with_passing_workflows():
    text = plugin_output(
        {
            "status": "PASS",
            "is_running": True,
            "fetching": False,
            "builds": [
                {
                    "repo": "mzworthington/archlens",
                    "workflow": "CI & Deployment Pipeline",
                    "status": "WAITING",
                    "url": "https://github.com/mzworthington/archlens/actions/1",
                },
                {
                    "repo": "mzworthington/archlens",
                    "workflow": "CodeQL Analysis",
                    "status": "PASS",
                    "url": "https://github.com/mzworthington/archlens/actions/2",
                },
                {
                    "repo": "mzworthington/edge-dns",
                    "workflow": "CI",
                    "status": "RUNNING",
                    "url": "https://github.com/mzworthington/edge-dns/actions/3",
                },
                {
                    "repo": "mzworthington/edge-dns",
                    "workflow": "Lint",
                    "status": "PASS",
                    "url": "https://github.com/mzworthington/edge-dns/actions/4",
                },
                {
                    "repo": "mzworthington/broken",
                    "workflow": "CI",
                    "status": "FAIL",
                    "url": "https://github.com/mzworthington/broken/actions/5",
                },
                {
                    "repo": "mzworthington/broken",
                    "workflow": "Deploy",
                    "status": "WAITING",
                    "url": "https://github.com/mzworthington/broken/actions/6",
                },
            ],
        },
        dashboard_url="https://monitor.mzworthington.co.uk",
    )
    lines = text.splitlines()
    archlens_line = next(line for line in lines if line.startswith("archlens | "))
    edge_dns_line = next(line for line in lines if line.startswith("edge-dns | "))
    broken_line = next(line for line in lines if line.startswith("broken | "))

    assert "color=yellow" in archlens_line
    assert "sfcolor=yellow" in archlens_line
    assert "sfimage=clock.fill" in archlens_line

    assert "color=yellow" in edge_dns_line
    assert "sfcolor=yellow" in edge_dns_line
    assert "sfimage=arrow.triangle.2.circlepath" in edge_dns_line

    assert "color=red" in broken_line


