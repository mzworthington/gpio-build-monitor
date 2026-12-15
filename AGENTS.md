# Agent Handshake

Standards and lifecycle agents live in `~/.agents` ([Waykit](https://github.com/mzworthington/waykit)).

Start from `~/.agents/AGENTS.md`. Do not bulk-read philosophy, SOPs, or skills. Do not copy the kit routing table into this file.

## Project notes

- Raspberry Pi GPIO follower lives in `monitor/device/pi` (`gpio_pi`). It follows `https://monitor.mzworthington.co.uk/api` and does not poll CI.
- For the status of the repos this monitor watches, call the build-monitor MCP at `https://monitor.mzworthington.co.uk/mcp` (`/api/mcp` is the same server). See [docs/agents.md](docs/agents.md). Do not poll GitHub Actions or CircleCI.
- Hosted status API + UI is a Cloudflare Worker (`monitor/device/web/`) on `monitor.mzworthington.co.uk` (`infra/cloudflare` Pulumi). Pages still exists for `*.pages.dev`. The Python package `monitor/api` is a local hub for development.
- Xteink X3 runs CrossPoint plus a Build monitor overlay (`monitor/device/eink/`). Do not run the Pi poller on the ESP32.
- Conventional commit-msg: `.githooks/commit-msg` (`git config core.hooksPath .githooks` once per clone).

## Toolchain

Declared in `mise.toml` (Python). Cloudflare infra uses Node/pnpm under `infra/cloudflare` and `monitor/device/web/`.

MCP: kit `default` in `.cursor/mcp.json`. Do not stack Cloudflare onto that file. For live CF work, `wk mcp cloudflare-ops --project`, then restore `wk mcp default --project`.

Before handover of infra changes: `cd infra/cloudflare && pnpm install && pnpm typecheck` (and `pulumi preview` with stack selected when credentials are available).
