import {
  aggregate,
  emptyPayload,
  fetchAllBuilds,
  githubPollDelaySeconds,
  keepLastValidPayload,
  parseMonitorConfig,
  type AggregateStatus,
  type StatusPayload,
} from './ci';
import {
  failureNotificationMessage,
  hashedPushSubscriptionKey,
  isPushSubscription,
  parsePushSubscription,
  recoveryNotificationMessage,
  sendWebPush,
  statusToRemember,
  SUB_KEY_PREFIX,
  vapidFromEnv,
  publicVapidKeyBody,
  pushCorsPreflight,
  runStatusPushDelivery,
  withPushCors,
  type StoredPushSubscription,
} from './api/push';
import type { PushMessage } from '@block65/webcrypto-web-push';
import { handleBuildMonitorMcp, isMcpPath } from './api/mcp';
import { posthogConfigResponse } from './api/posthogConfig';
import { statusSnapshotResponse, withRepoMeta } from './api/snapshot';
import { statusHubInternalPath } from './api/statusHubRoutes';
import { isPythonApiPath, pythonApiUrl } from './api/pythonApi';
import { handleWebhook } from './api/webhooks';
import { stampOpenGraph } from './web/openGraph';

export interface Env {
  ASSETS: Fetcher;
  STATUS: DurableObjectNamespace;
  MONITOR_CONFIG?: string;
  GITHUB_TOKEN?: string;
  CIRCLE_CI_TOKEN?: string;
  SONARQUBE_TOKEN?: string;
  SONARQUBE_ORG?: string;
  GITHUB_WEBHOOK_SECRET?: string;
  CIRCLE_CI_WEBHOOK_SECRET?: string;
  VAPID_PUBLIC_KEY?: string;
  VAPID_PRIVATE_KEY?: string;
  VAPID_SUBJECT?: string;
  POSTHOG_TOKEN?: string;
  POSTHOG_HOST?: string;
  PYTHON_API_ORIGIN?: string;
}

const LAST_STATUS_KEY = 'last_status';
const LAST_PAYLOAD_KEY = 'last_payload';
const PUBLIC_ORIGIN_KEY = 'public_origin';
const DEFAULT_PUBLIC_ORIGIN = 'https://monitor.mzworthington.co.uk';

/** Single DO that polls CI and fans out status over WebSockets (+ optional Web Push). */
export class StatusHub implements DurableObject {
  private readonly state: DurableObjectState;
  private readonly env: Env;
  private payload: StatusPayload;
  private refreshInFlight: Promise<void> | null = null;

  constructor(state: DurableObjectState, env: Env) {
    this.state = state;
    this.env = env;
    const config = parseMonitorConfig(env.MONITOR_CONFIG);
    this.payload = emptyPayload(config.poll_in_seconds);
    void this.state.blockConcurrencyWhile(async () => {
      const stored = await this.state.storage.get<StatusPayload>(LAST_PAYLOAD_KEY);
      this.payload = keepLastValidPayload(stored, this.payload);
    });
  }

  async fetch(request: Request): Promise<Response> {
    const url = new URL(request.url);
    await this.rememberPublicOrigin(url.origin);

    if (url.pathname === '/ws') {
      if (request.headers.get('Upgrade') !== 'websocket') {
        return new Response('Expected WebSocket', { status: 426 });
      }
      const pair = new WebSocketPair();
      const [client, server] = Object.values(pair);
      this.state.acceptWebSocket(server);
      server.send(JSON.stringify(withRepoMeta(this.payload, parseMonitorConfig(this.env.MONITOR_CONFIG))));
      // Avoid a fetch flash on every connect/reconnect; alarm owns the cadence.
      if (this.isStale()) {
        this.state.waitUntil(this.refresh());
      }
      return new Response(null, { status: 101, webSocket: client });
    }

    if (url.pathname === '/refresh' && request.method === 'POST') {
      await this.refresh();
      return Response.json(this.payload);
    }

    if (url.pathname === '/status') {
      if (request.method !== 'GET') {
        return new Response('Method not allowed', { status: 405 });
      }
      if (this.isStale()) {
        this.state.waitUntil(this.refresh());
      }
      return statusSnapshotResponse(request, this.payload, parseMonitorConfig(this.env.MONITOR_CONFIG));
    }

    if (url.pathname === '/push/subscribe' && request.method === 'POST') {
      return this.subscribe(request);
    }

    if (url.pathname === '/push/subscribe' && request.method === 'DELETE') {
      return this.unsubscribe(request);
    }

    return new Response('Not found', { status: 404 });
  }

  async webSocketMessage(): Promise<void> {
    // Clients are receive-only.
  }

  async webSocketClose(): Promise<void> {
    // Hibernation API tracks sockets; nothing to clear.
  }

  async webSocketError(): Promise<void> {
    // Hibernation API tracks sockets; nothing to clear.
  }

  async alarm(): Promise<void> {
    await this.refresh();
  }

  /** True when we have never checked, or the reconcile window has elapsed. */
  private isStale(): boolean {
    if (this.payload.last_checked_at == null) return true;
    if (this.payload.next_check_at == null) return true;
    return Date.now() / 1000 >= this.payload.next_check_at;
  }

  private async rememberPublicOrigin(origin: string): Promise<void> {
    // Internal stub fetches use placeholder hosts; ignore those.
    let hostname: string;
    try {
      hostname = new URL(origin).hostname;
    } catch {
      return;
    }
    if (hostname === 'monitor') return;
    await this.state.storage.put(PUBLIC_ORIGIN_KEY, origin);
  }

  private async publicOrigin(): Promise<string> {
    return (
      (await this.state.storage.get<string>(PUBLIC_ORIGIN_KEY)) || DEFAULT_PUBLIC_ORIGIN
    );
  }

  async refresh(): Promise<void> {
    if (this.refreshInFlight) return this.refreshInFlight;
    const run = this.refreshOnce().finally(() => {
      this.refreshInFlight = null;
    });
    this.refreshInFlight = run;
    return run;
  }

  private async refreshOnce(): Promise<void> {
    const config = parseMonitorConfig(this.env.MONITOR_CONFIG);
    // Signal fetch without resetting countdown / wiping status payload fields.
    this.payload = {
      ...this.payload,
      fetching: true,
      poll_in_seconds: config.poll_in_seconds,
    };
    this.broadcast();

    const builds = await fetchAllBuilds(config, {
      githubToken: this.env.GITHUB_TOKEN,
      circleToken: this.env.CIRCLE_CI_TOKEN,
      sonarToken: this.env.SONARQUBE_TOKEN,
      sonarOrg: this.env.SONARQUBE_ORG,
    });
    const { status, is_running } = aggregate(builds);
    const previous = await this.state.storage.get<AggregateStatus>(LAST_STATUS_KEY);
    const now = Date.now() / 1000;
    const delay = githubPollDelaySeconds(config.poll_in_seconds);
    this.payload = keepLastValidPayload(this.payload, {
      type: 'status',
      fetching: false,
      status,
      is_running,
      builds,
      poll_in_seconds: config.poll_in_seconds,
      last_checked_at: now,
      next_check_at: now + delay,
    });
    this.broadcast();
    await this.state.storage.put(
      LAST_STATUS_KEY,
      statusToRemember(previous, this.payload.status, this.payload.is_running),
    );
    if (this.payload.builds.length > 0) {
      await this.state.storage.put(LAST_PAYLOAD_KEY, this.payload);
    }
    await this.state.storage.setAlarm(Date.now() + delay * 1000);

    await runStatusPushDelivery({
      previous,
      next: status,
      isRunning: is_running,
      notifyFailure: () => this.notifyFailure(),
      notifyRecovery: () => this.notifyRecovery(),
    });
  }

  private async subscribe(request: Request): Promise<Response> {
    if (!vapidFromEnv(this.env)) {
      return Response.json({ error: 'push not configured' }, { status: 503 });
    }
    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return Response.json({ error: 'invalid json' }, { status: 400 });
    }
    const sub = parsePushSubscription(body);
    if (!sub) {
      return Response.json({ error: 'invalid subscription' }, { status: 400 });
    }
    const key = await hashedPushSubscriptionKey(sub.endpoint);
    await this.state.storage.put(key, sub);
    return Response.json({ status: 'subscribed' });
  }

  private async unsubscribe(request: Request): Promise<Response> {
    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return Response.json({ error: 'invalid json' }, { status: 400 });
    }
    const endpoint =
      body && typeof body === 'object' && typeof (body as { endpoint?: unknown }).endpoint === 'string'
        ? (body as { endpoint: string }).endpoint
        : null;
    if (!endpoint) {
      return Response.json({ error: 'endpoint required' }, { status: 400 });
    }
    const key = await hashedPushSubscriptionKey(endpoint);
    await this.state.storage.delete(key);
    return Response.json({ status: 'unsubscribed' });
  }

  private async notifyFailure(): Promise<void> {
    await this.notifySubscribers(
      failureNotificationMessage(this.payload.builds, await this.publicOrigin()),
    );
  }

  private async notifyRecovery(): Promise<void> {
    await this.notifySubscribers(recoveryNotificationMessage(await this.publicOrigin()));
  }

  private async notifySubscribers(message: PushMessage): Promise<void> {
    const vapid = vapidFromEnv(this.env);
    if (!vapid) return;

    const listed = await this.state.storage.list<StoredPushSubscription>({
      prefix: SUB_KEY_PREFIX,
    });

    for (const [key, value] of listed) {
      if (!isPushSubscription(value)) {
        await this.state.storage.delete(key);
        continue;
      }
      try {
        const result = await sendWebPush(value, message, vapid);
        if (result.gone) {
          await this.state.storage.delete(key);
        }
      } catch {
        // Best-effort: a single bad subscription must not block others.
      }
    }
  }

  private broadcast(): void {
    const message = JSON.stringify(withRepoMeta(this.payload, parseMonitorConfig(this.env.MONITOR_CONFIG)));
    for (const ws of this.state.getWebSockets()) {
      try {
        ws.send(message);
      } catch {
        // Closed sockets are dropped by the runtime.
      }
    }
  }
}

function statusStub(env: Env) {
  return env.STATUS.get(env.STATUS.idFromName('monitor'));
}

async function homepageWithOpenGraph(request: Request, env: Env): Promise<Response> {
  const asset = await env.ASSETS.fetch(request);
  const contentType = asset.headers.get('content-type') ?? '';
  if (!asset.ok) {
    return asset;
  }
  if (contentType && !contentType.includes('text/html')) {
    return asset;
  }
  let builds: StatusPayload['builds'] = [];
  try {
    const status = await statusStub(env).fetch(new Request(new URL('/status', request.url)));
    if (status.ok) {
      const payload = (await status.json()) as StatusPayload;
      builds = payload.builds ?? [];
    }
  } catch {
    return asset;
  }
  const headers = new Headers(asset.headers);
  headers.set('cache-control', 'public, max-age=60');
  return new Response(stampOpenGraph(await asset.text(), builds), {
    status: asset.status,
    headers,
  });
}

export default {
  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    const url = new URL(request.url);

    if (isPythonApiPath(url.pathname) && env.PYTHON_API_ORIGIN) {
      return fetch(new Request(pythonApiUrl(request.url, env.PYTHON_API_ORIGIN), request));
    }

    if (isMcpPath(url.pathname)) {
      return handleBuildMonitorMcp(request, env, ctx);
    }

    const hubPath = statusHubInternalPath(url.pathname);
    if (hubPath) {
      const hubUrl = new URL(request.url);
      hubUrl.pathname = hubPath;
      return statusStub(env).fetch(new Request(hubUrl, request));
    }

    if (url.pathname === '/api/push/vapid-public-key') {
      if (request.method === 'OPTIONS') return pushCorsPreflight(request);
      return withPushCors(request, Response.json(publicVapidKeyBody(env)));
    }

    if (url.pathname === '/api/push/subscribe') {
      // Forward to the DO so subscriptions sit with the FAIL edge trigger.
      const method = request.method;
      if (method === 'OPTIONS') return pushCorsPreflight(request);
      if (method !== 'POST' && method !== 'DELETE') {
        return new Response('Method not allowed', { status: 405 });
      }
      return withPushCors(
        request,
        await statusStub(env).fetch(
          new Request(new URL('/push/subscribe', request.url), {
            method,
            headers: request.headers,
            body: request.body,
          }),
        ),
      );
    }

    if (url.pathname === '/posthog-config.json') {
      return posthogConfigResponse(env);
    }

    if (url.pathname === '/privacy' || url.pathname === '/privacy/') {
      return env.ASSETS.fetch(new URL('/privacy.html', request.url));
    }

    if (url.pathname === '/health') {
      return Response.json({ status: 'ok' });
    }

    if (url.pathname === '/' || url.pathname === '/index.html') {
      return homepageWithOpenGraph(request, env);
    }

    if (url.pathname === '/webhooks/github' && request.method === 'POST') {
      const { response, decision } = await handleWebhook(request, 'github', env);
      if (decision === 'refresh') {
        ctx.waitUntil(statusStub(env).fetch(new Request('https://monitor/refresh', { method: 'POST' })));
      }
      return response;
    }

    if (url.pathname === '/webhooks/circleci' && request.method === 'POST') {
      const { response, decision } = await handleWebhook(request, 'circleci', env);
      if (decision === 'refresh') {
        ctx.waitUntil(statusStub(env).fetch(new Request('https://monitor/refresh', { method: 'POST' })));
      }
      return response;
    }

    if (url.pathname === '/monitor.js') {
      const asset = await env.ASSETS.fetch(request);
      if (!asset.ok) return asset;
      const headers = new Headers(asset.headers);
      headers.set('cache-control', 'no-cache');
      return new Response(asset.body, { status: asset.status, headers });
    }

    return env.ASSETS.fetch(request);
  },
} satisfies ExportedHandler<Env>;
