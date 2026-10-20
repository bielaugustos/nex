import { createJob } from './jobRecords.js';

const MAX_ITEMS = 100;
const MAX_BODY_SIZE = 500_000;
const text = (value, max = 500) => typeof value === 'string' ? value.trim().slice(0, max) : '';

export function validateFeedUrl(value) {
  let url;
  try {
    url = new URL(String(value).trim());
  } catch {
    throw new Error('Informe uma URL HTTPS válida para o feed JSON.');
  }
  if (url.protocol !== 'https:' || url.username || url.password || url.hash) {
    throw new Error('O feed deve usar HTTPS, sem credenciais ou fragmentos.');
  }
  return url.href;
}

export function externalJobKey(sourceUrl, externalId) {
  return `${sourceUrl}::${externalId}`;
}

export function parseExternalFeed(payload, feedUrl) {
  const sourceUrl = validateFeedUrl(feedUrl);
  const items = Array.isArray(payload) ? payload : payload?.jobs;
  if (!Array.isArray(items)) {
    throw new Error('O JSON deve ser uma lista ou um objeto com a propriedade jobs.');
  }
  if (items.length > MAX_ITEMS) {
    throw new Error('O feed excede o limite de 100 vagas por consulta.');
  }

  const seen = new Set();
  return items.map((raw, index) => {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
      throw new Error(`Vaga ${index + 1} inválida.`);
    }
    const externalId = text(String(raw.id ?? ''), 120);
    const title = text(raw.title, 160);
    const company = text(raw.company, 160);
    if (!externalId || !title || !company) {
      throw new Error(`Vaga ${index + 1}: id, title e company são obrigatórios.`);
    }

    const key = externalJobKey(sourceUrl, externalId);
    if (seen.has(key)) throw new Error(`ID duplicado no feed: ${externalId}`);
    seen.add(key);

    const link = text(raw.url, 1000);
    if (link) {
      let parsed;
      try {
        parsed = new URL(link);
      } catch {
        throw new Error(`Link inválido na vaga ${index + 1}.`);
      }
      if (parsed.protocol !== 'https:' || parsed.username || parsed.password || parsed.hash) {
        throw new Error('Links de vagas externas devem usar HTTPS, sem credenciais ou fragmentos.');
      }
    }

    return {
      externalId,
      externalKey: key,
      feedUrl: sourceUrl,
      title,
      company,
      location: text(raw.location, 120),
      category: text(raw.category, 80) || 'Outros',
      modality: text(raw.modality, 60),
      salary: text(raw.salary, 100),
      description: text(raw.description, 3000),
      url: link,
    };
  });
}

export function mergeExternalJobs(existing, incoming, now = Date.now()) {
  if (!Array.isArray(existing) || !Array.isArray(incoming)) {
    throw new Error('Dados de vagas inválidos.');
  }
  const keys = new Set(existing.map((job) => job?.externalKey).filter(Boolean));
  const added = [];

  for (const item of incoming) {
    if (keys.has(item.externalKey)) continue;
    keys.add(item.externalKey);
    const record = createJob(
      { ...item, source: 'community', status: 'Disponível' },
      now,
      `external:${encodeURIComponent(item.externalKey)}`,
    );
    added.push({
      ...record,
      externalKey: item.externalKey,
      externalId: item.externalId,
      externalFeed: item.feedUrl,
      importedAt: now,
    });
  }

  return {
    jobs: [...added, ...existing],
    added: added.length,
    skipped: incoming.length - added.length,
  };
}

export async function fetchExternalFeed(url, { fetcher = fetch, signal } = {}) {
  const endpoint = validateFeedUrl(url);
  const response = await fetcher(endpoint, {
    method: 'GET',
    mode: 'cors',
    credentials: 'omit',
    redirect: 'error',
    signal,
    headers: { Accept: 'application/json' },
  });
  if (!response.ok) throw new Error(`Feed indisponível (HTTP ${response.status}).`);

  const size = Number(response.headers?.get?.('content-length') || 0);
  if (size > MAX_BODY_SIZE) throw new Error('O feed excede 500 KB.');
  const body = await response.text();
  if (body.length > MAX_BODY_SIZE) throw new Error('O feed excede 500 KB.');

  let parsed;
  try {
    parsed = JSON.parse(body);
  } catch {
    throw new Error('A resposta não contém JSON válido.');
  }
  return parseExternalFeed(parsed, endpoint);
}
