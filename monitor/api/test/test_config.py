#!/usr/bin/env python3


from pathlib import Path

import pytest
import yaml
from monitor.config import ConfigError, load_config, validate_config
from monitor.worker_monitor_config import worker_monitor_config_from_raw

TRACKED_INTEGRATIONS = (
    Path(__file__).resolve().parents[1] / "monitor" / "integrations.yaml"
)


def test_tracked_integrations_yaml_feeds_worker_monitor_config():
    raw = yaml.safe_load(TRACKED_INTEGRATIONS.read_text(encoding="utf-8")) or {}
    config = worker_monitor_config_from_raw(raw)
    repos = {item["repo"] for item in config["integrations"]}

    assert config["poll_in_seconds"] == 60
    assert "thameslink-ticker" in repos
    assert "gpio-build-monitor" in repos
    assert "your-repo" not in repos


def test_worker_monitor_config_from_raw_maps_github_integrations():
    config = worker_monitor_config_from_raw(
        {
            "poll_in_seconds": 60,
            "integrations": [
                {
                    "type": "GITHUB",
                    "username": "mzworthington",
                    "repo": "Thameslink-Ticker",
                    "branch": "main",
                },
                {
                    "type": "GITHUB",
                    "username": "your-github-org",
                    "repo": "your-repo",
                    "branch": "main",
                },
                {"type": "CIRCLECI", "username": "org", "repo": "svc"},
                "skip-me",
            ],
        }
    )

    assert config == {
        "poll_in_seconds": 60,
        "integrations": [
            {
                "type": "GITHUB",
                "username": "mzworthington",
                "repo": "Thameslink-Ticker",
                "branch": "main",
            },
            {"type": "CIRCLECI", "username": "org", "repo": "svc"},
        ],
    }


def test_validate_config_accepts_valid_config(tmp_path):
    config = validate_config({
        "poll_in_seconds": 30,
        "integrations": [
            {"type": "GITHUB", "username": "org", "repo": "repo"},
        ],
    })

    assert config["poll_in_seconds"] == 30
    assert len(config["integrations"]) == 1


def test_validate_config_rejects_unknown_integration_type():
    with pytest.raises(ConfigError, match="unsupported"):
        validate_config({
            "poll_in_seconds": 30,
            "integrations": [
                {"type": "BLURGH", "username": "org", "repo": "repo"},
            ],
        })


def test_validate_config_rejects_missing_integrations():
    with pytest.raises(ConfigError, match="integrations"):
        validate_config({"poll_in_seconds": 30})


def test_validate_tokens_requires_github_token(monkeypatch):
    monkeypatch.delenv("GITHUB_TOKEN", raising=False)
    with pytest.raises(ConfigError, match="GITHUB_TOKEN"):
        validate_config({
            "poll_in_seconds": 30,
            "integrations": [
                {"type": "GITHUB", "username": "org", "repo": "repo"},
            ],
        })


def test_validate_tokens_requires_circleci_token(monkeypatch):
    monkeypatch.setenv("GITHUB_TOKEN", "secret")
    monkeypatch.delenv("CIRCLE_CI_TOKEN", raising=False)
    with pytest.raises(ConfigError, match="CIRCLE_CI_TOKEN"):
        validate_config({
            "poll_in_seconds": 30,
            "integrations": [
                {"type": "GITHUB", "username": "org", "repo": "repo"},
                {"type": "CIRCLECI", "username": "org", "repo": "repo"},
            ],
        })


def test_load_config_reads_file(tmp_path, monkeypatch):
    monkeypatch.setenv("GITHUB_TOKEN", "secret")
    config_path = tmp_path / "integrations.yaml"
    config_path.write_text(
        "poll_in_seconds: 45\n"
        "integrations:\n"
        "  - type: GITHUB\n"
        "    username: org\n"
        "    repo: repo\n",
        encoding="utf-8",
    )

    config = load_config(config_path)

    assert config["poll_in_seconds"] == 45


def test_load_config_missing_file(tmp_path):
    with pytest.raises(ConfigError, match="not found"):
        load_config(tmp_path / "missing.yaml")


def test_load_config_rejects_invalid_yaml(tmp_path, monkeypatch):
    monkeypatch.setenv("GITHUB_TOKEN", "secret")
    config_path = tmp_path / "integrations.yaml"
    config_path.write_text("poll_in_seconds: [\n", encoding="utf-8")

    with pytest.raises(ConfigError, match="Invalid YAML"):
        load_config(config_path)


def test_validate_webhooks_optional_and_defaults():
    config = validate_config({
        "poll_in_seconds": 30,
        "webhooks": {"enabled": False},
        "integrations": [
            {"type": "GITHUB", "username": "org", "repo": "repo"},
        ],
    })
    assert config["webhooks"] == {
        "enabled": False,
        "host": "0.0.0.0",
        "port": 8080,
    }


def test_validate_webhooks_requires_secrets_when_enabled(monkeypatch):
    monkeypatch.delenv("GITHUB_WEBHOOK_SECRET", raising=False)
    with pytest.raises(ConfigError, match="GITHUB_WEBHOOK_SECRET"):
        validate_config({
            "poll_in_seconds": 300,
            "webhooks": {"enabled": True, "port": 9090},
            "integrations": [
                {"type": "GITHUB", "username": "org", "repo": "repo"},
            ],
        })


def test_validate_webhooks_accepts_enabled_with_secrets(monkeypatch):
    monkeypatch.setenv("GITHUB_WEBHOOK_SECRET", "hook-secret")
    config = validate_config({
        "poll_in_seconds": 300,
        "webhooks": {"enabled": True, "host": "127.0.0.1", "port": 9090},
        "integrations": [
            {"type": "GITHUB", "username": "org", "repo": "repo"},
        ],
    })
    assert config["webhooks"]["enabled"] is True
    assert config["webhooks"]["port"] == 9090


def test_validate_webhooks_rejects_bad_port():
    with pytest.raises(ConfigError, match="webhooks.port"):
        validate_config({
            "poll_in_seconds": 30,
            "webhooks": {"enabled": False, "port": 70000},
            "integrations": [
                {"type": "GITHUB", "username": "org", "repo": "repo"},
            ],
        })


def test_validate_outputs_defaults_to_websocket_only():
    config = validate_config({
        "poll_in_seconds": 30,
        "integrations": [
            {"type": "GITHUB", "username": "org", "repo": "repo"},
        ],
    })
    assert "gpio" not in config["outputs"]
    assert config["outputs"]["websocket"]["enabled"] is True
    assert config["integrations"][0]["branch"] == "main"


def test_validate_github_branch_override():
    config = validate_config({
        "poll_in_seconds": 30,
        "integrations": [
            {"type": "GITHUB", "username": "org", "repo": "repo", "branch": "develop"},
        ],
    })
    assert config["integrations"][0]["branch"] == "develop"


def test_validate_github_branch_all():
    config = validate_config({
        "poll_in_seconds": 30,
        "integrations": [
            {"type": "GITHUB", "username": "org", "repo": "repo", "branch": "*"},
        ],
    })
    assert config["integrations"][0]["branch"] == "*"


def test_validate_excluded_workflow_patterns():
    config = validate_config({
        "poll_in_seconds": 30,
        "integrations": [
            {
                "type": "GITHUB",
                "username": "org",
                "repo": "repo",
                "excluded_workflow_patterns": ["* - Update #*"],
            },
        ],
    })
    assert config["integrations"][0]["excluded_workflow_patterns"] == [
        "* - Update #*"
    ]


def test_validate_excluded_workflow_patterns_rejects_empty_string():
    with pytest.raises(ConfigError, match="excluded_workflow_patterns"):
        validate_config({
            "poll_in_seconds": 30,
            "integrations": [
                {
                    "type": "GITHUB",
                    "username": "org",
                    "repo": "repo",
                    "excluded_workflow_patterns": [""],
                },
            ],
        })


def test_validate_outputs_accepts_websocket():
    config = validate_config({
        "poll_in_seconds": 30,
        "outputs": {
            "websocket": {"enabled": True, "host": "127.0.0.1", "port": 9090},
        },
        "integrations": [
            {"type": "GITHUB", "username": "org", "repo": "repo"},
        ],
    })
    assert config["outputs"]["websocket"] == {
        "enabled": True,
        "host": "127.0.0.1",
        "port": 9090,
    }


def test_validate_websocket_cors_origins_for_pages():
    config = validate_config({
        "poll_in_seconds": 30,
        "outputs": {
            "websocket": {
                "enabled": True,
                "host": "127.0.0.1",
                "port": 9090,
                "cors_origins": ["https://monitor.mzworthington.co.uk"],
            },
        },
        "integrations": [
            {"type": "GITHUB", "username": "org", "repo": "repo"},
        ],
    })
    assert config["outputs"]["websocket"]["cors_origins"] == [
        "https://monitor.mzworthington.co.uk",
    ]


def test_validate_outputs_requires_websocket_enabled():
    with pytest.raises(ConfigError, match="outputs.websocket.enabled must be true"):
        validate_config({
            "poll_in_seconds": 30,
            "outputs": {
                "websocket": {"enabled": False},
            },
            "integrations": [
                {"type": "GITHUB", "username": "org", "repo": "repo"},
            ],
        })


def test_worker_monitor_config_preserves_label_and_site():
    from monitor.worker_monitor_config import worker_monitor_config_from_raw

    payload = worker_monitor_config_from_raw({
        "poll_in_seconds": 60,
        "integrations": [
            {
                "type": "GITHUB",
                "username": "mzworthington",
                "repo": "archlens",
                "branch": "main",
                "label": "ArchLens",
                "site": "archlens.dev",
            },
        ],
    })
    assert payload["integrations"] == [
        {
            "type": "GITHUB",
            "username": "mzworthington",
            "repo": "archlens",
            "branch": "main",
            "label": "ArchLens",
            "site": "archlens.dev",
        }
    ]
