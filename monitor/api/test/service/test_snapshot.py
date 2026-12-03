#!/usr/bin/env python3

from monitor.ci_gateway.constants import CiResult
from monitor.service.aggregator_service import OverallStatus
from monitor.service.snapshot import (
    agent_payload,
    agent_repo_payload,
    agent_repo_status,
    eink_payload,
    eink_repo_payload,
    sleep_seconds,
    snapshot_etag,
    snapshot_headers,
)


def test_sleep_seconds_favours_running_over_green():
    assert sleep_seconds("PASS", is_running=True) == 120
    assert sleep_seconds("PASS", is_running=False) == 900


def test_sleep_seconds_shortens_when_attention_is_needed():
    assert sleep_seconds("FAIL", is_running=False) == 180
    assert sleep_seconds("UNKNOWN", is_running=False) == 180
    assert sleep_seconds("APPROVAL", is_running=False) == 180
    assert sleep_seconds("CONNECTION_ERROR", is_running=False) == 300
    assert sleep_seconds("NONE", is_running=False) == 900


def test_snapshot_etag_ignores_poll_timestamps():
    builds = [
        {
            "repo": "acme/web",
            "workflow": "CI",
            "status": "FAIL",
            "url": "https://example.com/1",
        }
    ]
    first = snapshot_etag("FAIL", is_running=True, builds=builds)
    second = snapshot_etag("FAIL", is_running=True, builds=builds)
    assert first == second
    assert first.startswith('W/"')
    assert snapshot_etag("PASS", is_running=True, builds=builds) != first


def test_eink_payload_omits_builds_open_prs_and_nested_workflows():
    payload = eink_payload(
        {
            "type": "status",
            "fetching": True,
            "status": "FAIL",
            "is_running": True,
            "builds": [
                {
                    "repo": "acme/web",
                    "workflow": "CI",
                    "status": "FAIL",
                    "url": "https://example.com/1",
                },
                {
                    "repo": "acme/web",
                    "workflow": "Deploy",
                    "status": "PASS",
                    "url": "https://example.com/2",
                },
                {
                    "repo": "acme/api",
                    "workflow": "CI",
                    "status": "RUNNING",
                    "url": "https://example.com/3",
                },
            ],
            "poll_in_seconds": 30,
            "last_checked_at": 100.0,
            "next_check_at": 130.0,
        }
    )
    assert payload["sleep_seconds"] == 120
    assert payload["fetching"] is False
    assert payload["status"] == "FAIL"
    assert "builds" not in payload
    assert "open_prs" not in payload
    assert payload["repos"][0]["repo"] == "acme/api"
    assert "workflows" not in payload["repos"][0]


def test_eink_payload_uses_running_when_nothing_has_settled():
    payload = eink_payload(
        {
            "type": "status",
            "fetching": False,
            "status": "NONE",
            "is_running": True,
            "builds": [
                {
                    "repo": "acme/web",
                    "workflow": "CI",
                    "status": "RUNNING",
                    "url": "https://example.com/1",
                }
            ],
            "poll_in_seconds": 30,
            "last_checked_at": 100.0,
            "next_check_at": 130.0,
        }
    )
    assert payload["status"] == "RUNNING"
    assert payload["is_running"] is True
    assert payload["repos"][0]["status"] == "RUNNING"


def test_eink_payload_uses_waiting_when_only_waiting_jobs():
    payload = eink_payload(
        {
            "type": "status",
            "fetching": False,
            "status": "NONE",
            "is_running": True,
            "builds": [
                {
                    "repo": "acme/web",
                    "workflow": "CI",
                    "status": "WAITING",
                    "url": "https://example.com/1",
                }
            ],
        }
    )
    assert payload["status"] == "WAITING"
    assert payload["repos"][0]["status"] == "WAITING"


def test_eink_payload_uses_unknown_when_settled_status_is_unresolved():
    payload = eink_payload(
        {
            "type": "status",
            "fetching": False,
            "status": "PASS",
            "is_running": False,
            "builds": [
                {
                    "repo": "acme/web",
                    "workflow": "CI",
                    "status": "UNKNOWN",
                    "url": "https://example.com/1",
                }
            ],
        }
    )
    assert payload["status"] == "UNKNOWN"
    assert payload["repos"][0]["status"] == "UNKNOWN"


def test_eink_payload_shapes_aggregator_builds_without_rebuilding_rows():
    import monitor.service.snapshot as snapshot

    assert not hasattr(snapshot, "_details_from_payload_builds")
    overall: OverallStatus = {
        "type": "AGGREGATED",
        "is_running": False,
        "status": CiResult.FAIL,
        "builds": [
            {
                "repo": "acme/web",
                "workflow": "CI",
                "status": "FAIL",
                "url": "https://example.com/1",
                "pull_requests": {
                    "count": 2,
                    "url": "https://github.com/acme/web/pulls",
                    "items": [],
                },
            }
        ],
    }
    payload = eink_payload(overall)
    assert payload["status"] == "FAIL"
    assert payload["sleep_seconds"] == 180
    assert payload["repos"][0]["repo"] == "acme/web"
    assert payload["repos"][0]["pr_count"] == 2


def test_eink_payload_lists_every_checked_repo_with_action_and_pr_counts():
    payload = eink_payload(
        {
            "type": "status",
            "fetching": False,
            "status": "FAIL",
            "is_running": False,
            "builds": [
                {
                    "repo": "acme/web",
                    "workflow": "CI",
                    "status": "FAIL",
                    "url": "https://example.com/1",
                    "pull_requests": {
                        "count": 0,
                        "url": "https://github.com/acme/web/pulls",
                        "items": [],
                    },
                },
                {
                    "repo": "acme/web",
                    "workflow": "Deploy",
                    "status": "PASS",
                    "url": "https://example.com/2",
                    "pull_requests": {
                        "count": 0,
                        "url": "https://github.com/acme/web/pulls",
                        "items": [],
                    },
                },
                {
                    "repo": "acme/api",
                    "workflow": "CI",
                    "status": "PASS",
                    "url": "https://example.com/3",
                    "pull_requests": {
                        "count": 2,
                        "url": "https://github.com/acme/api/pulls",
                        "items": [
                            {
                                "number": 1,
                                "title": "One",
                                "url": "https://github.com/acme/api/pull/1",
                                "draft": False,
                            },
                            {
                                "number": 2,
                                "title": "Two",
                                "url": "https://github.com/acme/api/pull/2",
                                "draft": True,
                            },
                        ],
                    },
                },
            ],
            "poll_in_seconds": 30,
            "last_checked_at": 100.0,
            "next_check_at": 130.0,
        }
    )
    assert payload["repos"] == [
        {
            "repo": "acme/api",
            "status": "PASS",
            "workflow_count": 1,
            "pr_count": 2,
            "security_count": 0,
            "is_running": False,
        },
        {
            "repo": "acme/web",
            "status": "FAIL",
            "workflow_count": 2,
            "pr_count": 0,
            "security_count": 0,
            "is_running": False,
        },
    ]


def test_eink_repo_payload_includes_capped_workflows():
    builds = [
        {
            "repo": "acme/web",
            "workflow": f"W{i:02d}",
            "status": "PASS" if i else "FAIL",
            "url": f"https://example.com/{i}",
        }
        for i in range(18)
    ]
    payload = eink_repo_payload(
        {
            "type": "status",
            "fetching": False,
            "status": "FAIL",
            "is_running": False,
            "builds": builds,
            "poll_in_seconds": 30,
            "last_checked_at": 100.0,
            "next_check_at": 130.0,
        },
        "acme/web",
    )
    assert payload["repos"][0]["workflow_count"] == 18
    assert len(payload["repos"][0]["workflows"]) == 16
    assert payload["repos"][0]["workflows"][0] == {"workflow": "W00", "status": "FAIL"}


def test_eink_repo_payload_shapes_aggregator_builds_without_rebuilding_rows():
    overall: OverallStatus = {
        "type": "AGGREGATED",
        "is_running": False,
        "status": CiResult.FAIL,
        "builds": [
            {
                "repo": "acme/web",
                "workflow": "CI",
                "status": "FAIL",
                "url": "https://example.com/1",
                "pull_requests": {
                    "count": 2,
                    "url": "https://github.com/acme/web/pulls",
                    "items": [],
                },
            },
            {
                "repo": "acme/api",
                "workflow": "CI",
                "status": "PASS",
                "url": "https://example.com/2",
            },
        ],
    }
    payload = eink_repo_payload(overall, "acme/web")
    assert payload["status"] == "FAIL"
    assert payload["repos"] == [
        {
            "repo": "acme/web",
            "status": "FAIL",
            "workflow_count": 1,
            "pr_count": 2,
            "security_count": 0,
            "is_running": False,
            "workflows": [{"workflow": "CI", "status": "FAIL"}],
        }
    ]


def test_eink_payload_keeps_pr_count_on_green_repos():
    payload = eink_payload(
        {
            "type": "status",
            "fetching": False,
            "status": "PASS",
            "is_running": False,
            "builds": [
                {
                    "repo": "acme/web",
                    "workflow": "CI",
                    "status": "PASS",
                    "url": "https://example.com/1",
                    "pull_requests": {
                        "count": 4,
                        "url": "https://github.com/acme/web/pulls",
                        "items": [
                            {
                                "number": 4,
                                "title": "Four",
                                "url": "https://github.com/acme/web/pull/4",
                                "draft": False,
                            }
                        ] * 4,
                    },
                },
            ],
            "poll_in_seconds": 30,
            "last_checked_at": 100.0,
            "next_check_at": 130.0,
        }
    )
    assert payload["repos"] == [
        {
            "repo": "acme/web",
            "status": "PASS",
            "workflow_count": 1,
            "pr_count": 4,
            "security_count": 0,
            "is_running": False,
        }
    ]
    assert "builds" not in payload
    assert "open_prs" not in payload


def test_snapshot_etag_changes_when_only_pr_count_changes():
    builds = [
        {
            "repo": "acme/web",
            "workflow": "CI",
            "status": "PASS",
            "url": "https://example.com/1",
            "pull_requests": {
                "count": 0,
                "url": "https://github.com/acme/web/pulls",
                "items": [],
            },
        }
    ]
    first = snapshot_etag("PASS", is_running=False, builds=builds)
    second = snapshot_etag(
        "PASS",
        is_running=False,
        builds=[{
            **builds[0],
            "pull_requests": {
                "count": 2,
                "url": "https://github.com/acme/web/pulls",
                "items": [
                    {
                        "number": 1,
                        "title": "One",
                        "url": "https://github.com/acme/web/pull/1",
                        "draft": False,
                    },
                    {
                        "number": 2,
                        "title": "Two",
                        "url": "https://github.com/acme/web/pull/2",
                        "draft": True,
                    },
                ],
            },
        }],
    )
    assert first != second


def test_snapshot_etag_changes_when_only_security_count_changes():
    builds = [
        {
            "repo": "acme/web",
            "workflow": "CI",
            "status": "PASS",
            "url": "https://example.com/1",
            "security": {
                "count": 0,
                "url": "https://github.com/acme/web/security",
                "vulnerabilities": {
                    "count": 0,
                    "url": "https://github.com/acme/web/security/dependabot",
                    "items": [],
                },
                "codeql": {
                    "count": 0,
                    "url": "https://github.com/acme/web/security/code-scanning",
                    "items": [],
                },
            },
        }
    ]
    first = snapshot_etag("PASS", is_running=False, builds=builds)
    second = snapshot_etag(
        "PASS",
        is_running=False,
        builds=[{
            **builds[0],
            "security": {
                **builds[0]["security"],
                "count": 2,
                "vulnerabilities": {
                    **builds[0]["security"]["vulnerabilities"],
                    "count": 2,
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
            },
        }],
    )
    assert first != second


def test_eink_payload_keeps_security_count_on_green_repos():
    payload = eink_payload(
        {
            "type": "status",
            "fetching": False,
            "status": "PASS",
            "is_running": False,
            "builds": [
                {
                    "repo": "acme/web",
                    "workflow": "CI",
                    "status": "PASS",
                    "url": "https://example.com/1",
                    "security": {
                        "count": 5,
                        "url": "https://github.com/acme/web/security",
                        "vulnerabilities": {
                            "count": 2,
                            "url": "https://github.com/acme/web/security/dependabot",
                            "items": [],
                        },
                        "codeql": {
                            "count": 3,
                            "url": "https://github.com/acme/web/security/code-scanning",
                            "items": [],
                        },
                    },
                },
            ],
        }
    )
    assert payload["repos"] == [
        {
            "repo": "acme/web",
            "status": "PASS",
            "workflow_count": 1,
            "pr_count": 0,
            "security_count": 5,
            "is_running": False,
        }
    ]


def test_snapshot_headers_include_retry_after_and_etag():
    headers = snapshot_headers(
        "PASS",
        is_running=False,
        builds=[],
    )
    assert headers["ETag"] == snapshot_etag("PASS", is_running=False, builds=[])
    assert headers["Retry-After"] == "900"
    assert headers["Cache-Control"] == "no-store"


def test_eink_repos_takes_build_details():
    from collections.abc import Sequence
    from typing import get_type_hints

    from monitor.service.aggregator_service import BuildDetail
    from monitor.service.snapshot import eink_repos

    hints = get_type_hints(eink_repos)
    assert hints["builds"] == Sequence[BuildDetail] | None


def test_agent_payload_is_a_glance_with_retry_after():
    payload = agent_payload(
        {
            "type": "status",
            "fetching": True,
            "status": "FAIL",
            "is_running": True,
            "builds": [
                {
                    "repo": "acme/web",
                    "workflow": "CI",
                    "status": "FAIL",
                    "url": "https://example.com/1",
                },
                {
                    "repo": "acme/api",
                    "workflow": "CI",
                    "status": "RUNNING",
                    "url": "https://example.com/3",
                },
            ],
            "poll_in_seconds": 30,
            "last_checked_at": 100.0,
            "next_check_at": 130.0,
        }
    )
    assert payload["retry_after_seconds"] == 120
    assert payload["status"] == "FAIL"
    assert payload["last_checked_at"] == 100.0
    assert "builds" not in payload
    assert [row["repo"] for row in payload["repos"]] == ["acme/api", "acme/web"]


def test_agent_repo_payload_includes_workflow_urls_and_empty_unknown_repo():
    source = {
        "type": "status",
        "fetching": False,
        "status": "FAIL",
        "is_running": False,
        "builds": [
            {
                "repo": "acme/web",
                "workflow": "Deploy",
                "status": "PASS",
                "url": "https://example.com/2",
            },
            {
                "repo": "acme/web",
                "workflow": "CI",
                "status": "FAIL",
                "url": "https://example.com/1",
                "pull_requests": {
                    "count": 1,
                    "url": "https://github.com/acme/web/pulls",
                    "items": [
                        {
                            "number": 9,
                            "title": "Fix the lights",
                            "url": "https://github.com/acme/web/pull/9",
                            "draft": False,
                        }
                    ],
                },
            },
        ],
        "poll_in_seconds": 30,
        "last_checked_at": 100.0,
        "next_check_at": 130.0,
    }
    detail = agent_repo_status(source, "acme/web")
    assert detail is not None
    assert detail["workflows"] == [
        {"workflow": "CI", "status": "FAIL", "url": "https://example.com/1"},
        {"workflow": "Deploy", "status": "PASS", "url": "https://example.com/2"},
    ]
    assert detail["pull_requests"] == [
        {
            "number": 9,
            "title": "Fix the lights",
            "url": "https://github.com/acme/web/pull/9",
            "draft": False,
        }
    ]
    assert agent_repo_status(source, "missing/repo") is None
    assert agent_repo_payload(source, "missing/repo")["status"] == "NONE"
    assert agent_repo_payload(source, "missing/repo")["workflows"] == []


def test_agent_payload_includes_labels_sites_and_config_order():
    source: OverallStatus = {
        "type": "status",
        "fetching": False,
        "status": "FAIL",
        "is_running": True,
        "builds": [
            {"repo": "acme/api", "workflow": "CI", "status": "RUNNING", "url": "https://example.com/1"},
            {"repo": "acme/web", "workflow": "CI", "status": "FAIL", "url": "https://example.com/2"},
        ],
        "poll_in_seconds": 30,
        "last_checked_at": 100.0,
        "next_check_at": 130.0,
    }
    glance = agent_payload(
        source,
        [
            {"type": "GITHUB", "username": "acme", "repo": "web", "label": "Acme Web", "site": "acme.dev"},
            {"type": "GITHUB", "username": "acme", "repo": "api", "label": "Acme API"},
        ],
    )
    assert [row["repo"] for row in glance["repos"]] == ["acme/web", "acme/api"]
    assert glance["repos"][0]["label"] == "Acme Web"
    assert glance["repos"][0]["site"] == "acme.dev"
    assert glance["repos"][0]["status_label"] == "Needs attention"
    assert glance["repos"][1]["label"] == "Acme API"
    assert glance["repos"][1]["status_label"] == "Running"
    assert "site" not in glance["repos"][1]
