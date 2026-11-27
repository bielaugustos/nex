const SAFE_URL = /^(https?:\/\/|mailto:)/i;

export const isSafeUrl = (url) => SAFE_URL.test(String(url || '').trim());

const RULES = [
  { type: 'code', re: /^`([^`\n]+)`/ },
  { type: 'link', re: /^\[([^\]\n]+)\]\(([^)\s]+)\)/ },
  { type: 'lineBreak', re: /^<br\s*\/?>/i },
  { type: 'boldItalic', re: /^\*\*\*(?=\S)(.+?)\*\*\*/ },
  { type: 'bold', re: /^\*\*(?=\S)(.+?)\*\*/ },
  { type: 'strike', re: /^~~(?=\S)(.+?)~~/ },
  { type: 'underline', re: /^<u>(.+?)<\/u>/ },
  { type: 'italic', re: /^\*(?=[^\s*])(.+?)\*/ },
  { type: 'italic', re: /^_(?=[^\s_])(.+?)_(?![\p{L}\p{N}])/u },
];
const SPECIAL = new Set(['`', '[', '*', '~', '<', '_']);

// Converte inline markdown em uma árvore de tokens; links inseguros viram texto.
export function parseInline(text = '') {
  const source = String(text);
  const tokens = [];
  let buffer = '';
  const flush = () => {
    if (buffer) tokens.push({ type: 'text', text: buffer });
    buffer = '';
  };
  let i = 0;
  while (i < source.length) {
    const char = source[i];
    let matched = false;
    if (SPECIAL.has(char)) {
      const rest = source.slice(i);
      for (const rule of RULES) {
        const match = rest.match(rule.re);
        if (!match) continue;
        if (rule.type === 'link' && !isSafeUrl(match[2])) continue;
        flush();
        if (rule.type === 'code') tokens.push({ type: 'code', text: match[1] });
        else if (rule.type === 'link') tokens.push({ type: 'link', href: match[2].trim(), children: parseInline(match[1]) });
        else if (rule.type === 'lineBreak') tokens.push({ type: 'lineBreak' });
        else tokens.push({ type: rule.type, children: parseInline(match[1]) });
        i += match[0].length;
        matched = true;
        break;
      }
    }
    if (!matched) {
      buffer += char;
      i += 1;
    }
  }
  flush();
  return tokens;
}

export const hasInlineFormatting = (text) => parseInline(text).some((token) => token.type !== 'text');
