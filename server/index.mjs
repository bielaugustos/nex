// Protótipo local: sem autenticação de contas, persistência ou exposição pública.
import http from 'node:http';
import { createHash, randomUUID, timingSafeEqual } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import webpush from 'web-push';
import {
  allowedToSend, CATEGORIES, normalizePrefs, validSubscription,
} from './pushPolicy.mjs';
import {
  cookieFromRequest, fingerprint, matchesFingerprint, originPermitted,
  sessionCookie, token,
} from './sessionPolicy.mjs';
import { openPushStore } from './persistentStore.mjs';
import { createPushGate } from './supabasePushGate33_2.mjs'; // NEXO_33_2_AUTH_GATE
import { dispatchReminders, validReminder } from './reminderScheduler.mjs';
import { createDeliveryDiagnostics } from './deliveryDiagnostics.mjs';

const {
  VAPID_PUBLIC_KEY,
  VAPID_PRIVATE_KEY,
  VAPID_SUBJECT,
  NEXO_PUSH_ADMIN_TOKEN,
  NEXO_PUSH_ALLOWED_ORIGIN,
  NEXO_PUSH_PORT = '8787',
  NEXO_SUPABASE_URL,
  NEXO_SUPABASE_SERVICE_ROLE_KEY,
} = process.env;

if (
  ![
    VAPID_PUBLIC_KEY,
    VAPID_PRIVATE_KEY,
    VAPID_SUBJECT,
    NEXO_PUSH_ADMIN_TOKEN,
    NEXO_PUSH_ALLOWED_ORIGIN,
  ].every(Boolean)
  || NEXO_PUSH_ADMIN_TOKEN.length < 24
) {
  console.error(
    'Configure VAPID_PUBLIC_KEY/PRIVATE_KEY/SUBJECT, '
    + 'NEXO_PUSH_ADMIN_TOKEN (mín. 24 caracteres) e NEXO_PUSH_ALLOWED_ORIGIN.',
  );
  process.exit(1);
}

webpush.setVapidDetails(VAPID_SUBJECT, VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY);

const INVITE_MS = 10 * 60 * 1000;
const SESSION_MS = 8 * 60 * 60 * 1000;
const adminToken = Buffer.from(NEXO_PUSH_ADMIN_TOKEN);
const secureCookies = NEXO_PUSH_ALLOWED_ORIGIN.startsWith('https://');
const identifyPushOwner = createPushGate({
  url: process.env.NEXO_SUPABASE_URL,
  publishableKey: process.env.NEXO_SUPABASE_PUBLISHABLE_KEY,
});
const defaultDbPath = fileURLToPath(
  new URL('./.nexo-push-data/notifications.sqlite', import.meta.url),
);
const pushStore = openPushStore(
  process.env.NEXO_PUSH_DB_PATH || defaultDbPath,
);
const { devices, invites, sessions, reminders, deliveryEvents } = pushStore;
const deliveryDiagnostics = createDeliveryDiagnostics(deliveryEvents);
const lastProbeByDevice = new Map();
let reminderTickRunning = false;
pushStore.expire();

function adminAuthorized(request) {
  const header = request.headers.authorization || '';
  if (!header.startsWith('Bearer ')) return false;
  const received = Buffer.from(header.slice('Bearer '.length));
  return received.length === adminToken.length
    && timingSafeEqual(received, adminToken);
}

const moderationFields = [
  'id', 'owner_id', 'title', 'company_name', 'location_label', 'area',
  'modality', 'contract_type', 'salary', 'description', 'application_url',
  'created_at', 'updated_at', 'moderation_status', 'visibility',
].join(',');

async function supabaseModerationRequest(path, options = {}) {
  if (!NEXO_SUPABASE_URL || !NEXO_SUPABASE_SERVICE_ROLE_KEY) {
    throw new Error('moderation_not_configured');
  }
  return fetch(`${NEXO_SUPABASE_URL.replace(/\/$/, '')}/rest/v1/${path}`, {
    ...options,
    headers: {
      apikey: NEXO_SUPABASE_SERVICE_ROLE_KEY,
      Authorization: `Bearer ${NEXO_SUPABASE_SERVICE_ROLE_KEY}`,
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
  });
}

async function reportSupabaseFailure(response, operation) {
  let detail = '';
  try {
    const payload = await response.json();
    detail = payload?.code || payload?.message || '';
  } catch {
    // Keep the client-facing error generic if Supabase does not return JSON.
  }
  console.error(
    `[NEXO] ${operation} falhou no Supabase: HTTP ${response.status}${detail ? ` (${detail})` : ''}`,
  );
}

function reply(response, status, data, extra = {}) {
  response.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
    Vary: 'Origin',
    ...extra,
  });
  response.end(JSON.stringify(data));
}

async function body(request) {
  let size = 0;
  const chunks = [];
  for await (const chunk of request) {
    size += chunk.length;
    if (size > 12_000) throw new Error('payload_large');
    chunks.push(chunk);
  }
  return JSON.parse(Buffer.concat(chunks).toString('utf8'));
}

const deviceId = (endpoint) => createHash('sha256')
  .update(endpoint)
  .digest('hex')
  .slice(0, 24);

function sessionOwner(request) {
  const raw = cookieFromRequest(request);
  if (!raw) return null;
  const key = fingerprint(raw);
  const session = sessions.get(key);
  if (!session) return null;
  if (session.expiry <= Date.now()) {
    sessions.delete(key);
    return null;
  }
  return session.ownerId;
}

function devicesFor(ownerId) {
  return [...devices].filter(([, device]) => device.ownerId === ownerId);
}

function publicDevice(endpoint, device) {
  return {
    deviceId: deviceId(endpoint),
    preferences: device.preferences,
  };
}

function ownedDevice(ownerId, id) {
  return [...devices].find(([endpoint, device]) => (
    device.ownerId === ownerId && deviceId(endpoint) === id
  ));
}

function removeDeviceReminders(endpoint) {
  for (const [key, reminder] of reminders) {
    if (reminder.endpoint === endpoint) reminders.delete(key);
  }
}

const server = http.createServer(async (request, response) => {
  pushStore.expire();
  const origin = request.headers.origin;
  if (origin && origin !== NEXO_PUSH_ALLOWED_ORIGIN) {
    reply(response, 403, { error: 'Origem não permitida.' });
    return;
  }

  if (request.method === 'OPTIONS') {
    reply(response, 405, {
      error: 'Sem CORS público. Use origem permitida e proxy de desenvolvimento.',
    });
    return;
  }

  const write = ['POST', 'PATCH', 'DELETE', 'PUT'].includes(request.method);
  if (write && !originPermitted(request, NEXO_PUSH_ALLOWED_ORIGIN)) {
    reply(response, 403, { error: 'Origem obrigatória para gravação.' });
    return;
  }

  const admin = adminAuthorized(request);
  let ownerId = null; // 34.5: sessão legada não autentica contas Supabase

  try {
    if (request.url === '/admin/invite' || request.url === '/session/exchange') {
      reply(response, 410, { error: 'Convites Push legados desativados.' });
      return;
    }

    if (request.url !== '/config' && !request.url.startsWith('/admin/')) {
      const gate = await identifyPushOwner(request);
      if (gate.status !== 200) {
        reply(response, gate.status, {
          error: gate.status === 403
            ? 'Acesso ao beta não autorizado.'
            : 'Conta Supabase necessária.',
        });
        return;
      }
      ownerId = gate.ownerId;
    }

    if (request.method === 'GET' && request.url === '/config') {
      reply(response, 200, { vapidPublicKey: VAPID_PUBLIC_KEY });
      return;
    }

    if (request.method === 'POST' && request.url === '/admin/invite') {
      if (!admin) {
        reply(response, 401, { error: 'Administração necessária.' });
        return;
      }
      const input = await body(request);
      if (
        typeof input.ownerId !== 'string'
        || !/^[A-Za-z0-9_-]{3,64}$/.test(input.ownerId)
      ) {
        reply(response, 400, { error: 'Identificador inválido.' });
        return;
      }
      const invite = token();
      invites.set(fingerprint(invite), {
        ownerId: input.ownerId,
        expiry: Date.now() + INVITE_MS,
      });
      reply(response, 201, { invite, expiresInSeconds: 600 });
      return;
    }

    if (request.method === 'GET' && request.url === '/session') {
      reply(response, 200, {
        authenticated: Boolean(ownerId),
        devices: ownerId
          ? devicesFor(ownerId).map(([endpoint, device]) => publicDevice(endpoint, device))
          : [],
      });
      return;
    }

    if (!ownerId && !admin) {
      reply(response, 401, { error: 'Sessão autenticada necessária.' });
      return;
    }

    if (request.method === 'GET' && request.url === '/devices') {
      if (!ownerId) {
        reply(response, 403, { error: 'Sessão de usuário necessária.' });
        return;
      }
      reply(response, 200, {
        devices: devicesFor(ownerId)
          .map(([endpoint, device]) => publicDevice(endpoint, device)),
      });
      return;
    }

    if (request.method === 'POST' && request.url === '/subscriptions') {
      if (!ownerId) {
        reply(response, 403, { error: 'Sessão de usuário necessária.' });
        return;
      }
      const input = await body(request);
      const subscription = input.subscription || input;
      if (!validSubscription(subscription)) {
        reply(response, 400, { error: 'Inscrição inválida.' });
        return;
      }
      const existing = devices.get(subscription.endpoint);
      if (existing && existing.ownerId !== ownerId) {
        reply(response, 409, { error: 'Inscrição vinculada a outra conta.' });
        return;
      }
      if (devicesFor(ownerId).length >= 10 && !existing) {
        reply(response, 429, { error: 'Limite de dispositivos atingido.' });
        return;
      }
      devices.set(subscription.endpoint, {
        ownerId,
        subscription,
        preferences: normalizePrefs(input.preferences),
      });
      reply(response, 201, {
        registered: true,
        deviceId: deviceId(subscription.endpoint),
      });
      return;
    }

    // Device-specific focus window; only the authenticated owner may update it.
    if (request.method === 'PUT' && request.url === '/devices/focus-window') {
      if (!ownerId) {
        reply(response, 403, { error: 'Sessão de usuário necessária.' });
        return;
      }
      const input = await body(request);
      const found = ownedDevice(ownerId, input.deviceId);
      if (!found) {
        reply(response, 404, { error: 'Dispositivo não encontrado.' });
        return;
      }
      const until = input.until;
      const now = Date.now();
      if (until !== null && (typeof until !== 'number'
        || !Number.isSafeInteger(until) || until <= now
        || until > now + 24 * 60 * 60 * 1000)) {
        reply(response, 400, { error: 'Prazo de foco inválido.' });
        return;
      }
      devices.set(found[0], { ...found[1], focusUntil: until });
      reply(response, 200, { updated: true, focusUntil: until });
      return;
    }

    if (request.method === 'PATCH' && request.url === '/devices/preferences') {
      if (!ownerId) {
        reply(response, 403, { error: 'Sessão de usuário necessária.' });
        return;
      }
      const input = await body(request);
      const found = ownedDevice(ownerId, input.deviceId);
      if (!found) {
        reply(response, 404, { error: 'Dispositivo não encontrado.' });
        return;
      }
      devices.set(found[0], {
        ...found[1],
        preferences: normalizePrefs(input.preferences),
      });
      reply(response, 200, { updated: true });
      return;
    }

    if (request.method === 'DELETE' && request.url === '/subscriptions') {
      if (!ownerId) {
        reply(response, 403, { error: 'Sessão de usuário necessária.' });
        return;
      }
      const input = await body(request);
      const found = input.deviceId
        ? ownedDevice(ownerId, input.deviceId)
        : [...devices].find(([endpoint, device]) => (
          device.ownerId === ownerId && endpoint === input.endpoint
        ));
      if (found) {
        devices.delete(found[0]);
        removeDeviceReminders(found[0]);
      }
      reply(response, 200, { removed: Boolean(found) });
      return;
    }

    if (request.method === 'GET' && request.url === '/devices/reminders') {
      if (!ownerId) {
        reply(response, 403, { error: 'Sessão de usuário necessária.' });
        return;
      }
      reply(response, 200, {
        reminders: [...reminders]
          .filter(([, reminder]) => owns(ownerId, reminder.deviceId))
          .map(([, reminder]) => ({
            deviceId: reminder.deviceId,
            category: reminder.category,
            time: reminder.time,
            enabled: reminder.enabled,
          })),
      });
      return;
    }

    if (request.method === 'PUT' && request.url === '/devices/reminders') {
      if (!ownerId) {
        reply(response, 403, { error: 'Sessão de usuário necessária.' });
        return;
      }
      const input = await body(request);
      const found = ownedDevice(ownerId, input.deviceId);
      if (!found) {
        reply(response, 404, { error: 'Dispositivo não encontrado.' });
        return;
      }
      if (!validReminder(input)) {
        reply(response, 400, { error: 'Horário, categoria ou ativação inválidos.' });
        return;
      }

      const [endpoint] = found;
      const key = `${input.deviceId}:${input.category}`;
      const previous = reminders.get(key);
      reminders.set(key, {
        endpoint,
        deviceId: input.deviceId,
        category: input.category,
        time: input.time,
        enabled: input.enabled,
        lastSlot: previous?.time === input.time ? previous.lastSlot : null,
        // Editing a reminder cancels queued delivery from its previous schedule.
        ...(previous?.time === input.time && input.enabled ? {
          pendingSlot: previous.pendingSlot ?? null,
          deferredSlot: previous.deferredSlot ?? null,
          pendingSince: previous.pendingSince ?? null,
          retryCount: previous.retryCount ?? 0,
          nextAttemptAt: previous.nextAttemptAt ?? null,
        } : {}),
      });
      reply(response, 200, { updated: true });
      return;
    }

    if (request.method === 'POST' && request.url === '/devices/test') {
      if (!ownerId) {
        reply(response, 403, { error: 'Sessão de usuário necessária.' });
        return;
      }
      const input = await body(request);
      const found = ownedDevice(ownerId, input.deviceId);
      if (!found) {
        reply(response, 404, { error: 'Dispositivo não encontrado.' });
        return;
      }

      const [endpoint, device] = found;
      if (!allowedToSend(device.preferences, 'focus')) {
        reply(response, 409, {
          sent: 0,
          reason: 'Categoria Foco desativada ou período silencioso. Atualize as preferências, se desejar.',
        });
        return;
      }

      const now = Date.now();
      if (now - (lastProbeByDevice.get(endpoint) || 0) < 60_000) {
        reply(response, 429, {
          sent: 0,
          error: 'Aguarde pelo menos 60 segundos entre testes.',
        });
        return;
      }
      lastProbeByDevice.set(endpoint, now);

      const payload = JSON.stringify({
        id: randomUUID(),
        category: 'focus',
        title: 'NEXO · Teste de notificação',
        body: 'Toque para voltar ao NEXO.',
      });
      try {
        await webpush.sendNotification(device.subscription, payload);
        reply(response, 200, {
          sent: 1,
          info: 'Aceita pelo serviço Push; a exibição no aparelho precisa ser conferida.',
        });
      } catch (error) {
        if ([404, 410].includes(error.statusCode)) {
          devices.delete(endpoint);
          removeDeviceReminders(endpoint);
          lastProbeByDevice.delete(endpoint);
          reply(response, 410, {
            sent: 0,
            error: 'Inscrição expirada ou removida. Registre novamente.',
          });
          return;
        }
        reply(response, 502, {
          sent: 0,
          error: 'Não foi possível entregar ao serviço Push. Confira rede, VAPID e inscrição.',
        });
      }
      return;
    }

    if (request.method === 'GET' && request.url === '/admin/devices') {
      if (!admin) {
        reply(response, 403, { error: 'Administração necessária.' });
        return;
      }
      reply(response, 200, {
        devices: [...devices].map(([endpoint, device]) => ({
          deviceId: deviceId(endpoint),
          ownerId: device.ownerId,
          preferences: device.preferences,
        })),
      });
      return;
    }

    if (request.method === 'GET' && request.url === '/admin/moderation/jobs') {
      if (!admin) {
        reply(response, 403, { error: 'Administração necessária.' });
        return;
      }
      let result;
      try {
        result = await supabaseModerationRequest(
          `nexo_public_job_posts?select=${moderationFields}`
            + '&moderation_status=eq.pending&visibility=eq.draft&order=created_at.asc&limit=100',
        );
      } catch {
        reply(response, 503, { error: 'Moderação não configurada no servidor.' });
        return;
      }
      if (!result.ok) {
        await reportSupabaseFailure(result, 'carregar fila de moderação');
        reply(response, 502, {
          error: `Não foi possível carregar a fila de moderação (Supabase HTTP ${result.status}).`,
        });
        return;
      }
      const jobs = await result.json();
      reply(response, 200, { jobs: Array.isArray(jobs) ? jobs : [] });
      return;
    }

    if (request.method === 'POST' && request.url === '/admin/moderation/jobs') {
      if (!admin) {
        reply(response, 403, { error: 'Administração necessária.' });
        return;
      }
      const input = await body(request);
      const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
      if (
        !uuid.test(input.postId || '')
        || !['approved', 'rejected'].includes(input.decision)
        || (input.note !== undefined && typeof input.note !== 'string')
      ) {
        reply(response, 400, { error: 'Decisão de moderação inválida.' });
        return;
      }
      let result;
      try {
        result = await supabaseModerationRequest('rpc/nexo_review_job_33_9', {
          method: 'POST',
          body: JSON.stringify({
            p_id: input.postId,
            p_decision: input.decision,
            p_note: String(input.note || '').trim().slice(0, 1000) || null,
          }),
        });
      } catch {
        reply(response, 503, { error: 'Moderação não configurada no servidor.' });
        return;
      }
      if (!result.ok) {
        await reportSupabaseFailure(result, 'registrar decisão de moderação');
        reply(response, 502, {
          error: `Não foi possível registrar a decisão (Supabase HTTP ${result.status}).`,
        });
        return;
      }
      const changed = await result.json();
      if (changed !== true) {
        reply(response, 409, { error: 'O anúncio não está mais pendente.' });
        return;
      }
      reply(response, 200, { updated: true });
      return;
    }

    if (request.method === 'GET' && request.url.startsWith('/admin/delivery-diagnostics')) {
      if (!admin) {
        reply(response, 403, { error: 'Administração necessária.' });
        return;
      }
      const url = new URL(request.url, 'http://localhost');
      if (url.pathname !== '/admin/delivery-diagnostics') {
        reply(response, 404, { error: 'Rota não encontrada.' });
        return;
      }
      reply(response, 200, deliveryDiagnostics.report(url.searchParams.get('limit') || 30));
      return;
    }

    if (request.method === 'POST' && request.url === '/admin/test') {
      if (!admin) {
        reply(response, 403, { error: 'Administração necessária.' });
        return;
      }
      const input = await body(request);
      if (
        !CATEGORIES.includes(input.category)
        || typeof input.deviceId !== 'string'
      ) {
        reply(response, 400, { error: 'Categoria/dispositivo inválidos.' });
        return;
      }
      const found = [...devices].find(([endpoint]) => (
        deviceId(endpoint) === input.deviceId
      ));
      if (!found) {
        reply(response, 404, { error: 'Dispositivo não encontrado.' });
        return;
      }
      const [endpoint, device] = found;
      if (!allowedToSend(device.preferences, input.category)) {
        reply(response, 200, {
          sent: 0,
          reason: 'Preferências ou período silencioso',
        });
        return;
      }
      const payload = JSON.stringify({
        id: randomUUID(),
        category: input.category,
        title: String(input.title || 'NEXO').slice(0, 90),
        body: String(input.body || 'Novo aviso').slice(0, 170),
      });
      try {
        await webpush.sendNotification(device.subscription, payload);
        reply(response, 200, { sent: 1 });
      } catch (error) {
        if ([404, 410].includes(error.statusCode)) {
          devices.delete(endpoint);
          removeDeviceReminders(endpoint);
        }
        reply(response, 502, { sent: 0, error: 'Falha de entrega.' });
      }
      return;
    }

    reply(response, 404, { error: 'Rota não encontrada.' });
  } catch {
    reply(response, 400, { error: 'Requisição inválida.' });
  }
});

server.listen(Number(NEXO_PUSH_PORT), '127.0.0.1', () => {
  console.log(`NEXO push development on localhost:${NEXO_PUSH_PORT}`);
});

async function tickReminders() {
  if (reminderTickRunning) return;
  reminderTickRunning = true;
  try {
    await dispatchReminders({
      reminders,
      devices,
      onEvent: deliveryDiagnostics.record,
      send: (subscription, category, deliveryKey, notification = {}) => webpush.sendNotification(
        subscription,
        JSON.stringify({
          id: createHash('sha256').update(deliveryKey).digest('hex').slice(0, 32),
          category,
          title: notification.title || 'NEXO · Lembrete',
          body: notification.body || 'Você tem uma atividade planejada no NEXO.',
        }),
      ),
    });
  } catch (error) {
    console.error('Agendador:', error?.message || error);
  } finally {
    reminderTickRunning = false;
  }
}

setInterval(tickReminders, 30_000).unref();
void tickReminders();
