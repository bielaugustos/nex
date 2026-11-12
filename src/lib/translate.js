import { LANGUAGES } from '../models/flashcard.js';

export async function translateText(text, from, to, fetchImpl = globalThis.fetch) {
  const source = LANGUAGES[from]?.code;
  const target = LANGUAGES[to]?.code;
  if (!source || !target) throw new Error('Idioma não suportado');
  if (source === target) throw new Error('Os idiomas de origem e destino são iguais');
  const query = String(text ?? '').trim();
  if (!query) throw new Error('Digite a frente do cartão antes de traduzir');
  if (query.length > 300) throw new Error('Texto muito longo para traduzir');
  if (globalThis.navigator && globalThis.navigator.onLine === false) throw new Error('offline');

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    const response = await fetchImpl(
      `https://api.mymemory.translated.net/get?q=${encodeURIComponent(query)}&langpair=${source}|${target}`,
      { signal: controller.signal },
    );
    if (!response.ok) throw new Error('Serviço de tradução indisponível');
    const data = await response.json();
    const translated = String(data?.responseData?.translatedText ?? '').trim();
    if (!translated || data?.responseStatus && Number(data.responseStatus) !== 200) {
      throw new Error('Não foi possível traduzir');
    }
    return translated;
  } finally {
    clearTimeout(timer);
  }
}
