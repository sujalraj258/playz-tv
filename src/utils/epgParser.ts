import { EpgProgram } from '../types/tv';

/**
 * Parses XMLTV timestamp format: YYYYMMDDHHmmss [+/-HHMM]
 * Example: 20261229140000 +0000 or 20261229140000
 */
export function parseXmltvDate(raw: string): number {
  const cleaned = raw.trim();
  const match = cleaned.match(
    /^(\d{4})(\d{2})(\d{2})(\d{2})(\d{2})(\d{2})(?:\s*([+-]\d{2})(\d{2}))?/
  );
  if (!match) return 0;

  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);
  const hour = Number(match[4]);
  const minute = Number(match[5]);
  const second = Number(match[6]);

  let utcMs = Date.UTC(year, month, day, hour, minute, second);
  if (match[7] && match[8]) {
    const sign = match[7].startsWith('-') ? -1 : 1;
    const tzHours = Math.abs(Number(match[7]));
    const tzMins = Number(match[8]);
    const offsetMs = sign * (tzHours * 60 + tzMins) * 60 * 1000;
    utcMs -= offsetMs;
  }
  return utcMs;
}

function decodeXmlEntities(str: string): string {
  return str
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'");
}

/**
 * Lightweight, fast XMLTV parser that works in both Electron/Browser and Node/Vitest.
 * Keeps programs within [-6h, +24h] of now (or all if filterWindow is false) for performance.
 */
export function parseXmltv(
  xmlText: string,
  options: { filterWindow?: boolean; nowMs?: number } = {}
): Record<string, EpgProgram[]> {
  const { filterWindow = true, nowMs = Date.now() } = options;
  const windowStart = nowMs - 6 * 3600 * 1000;
  const windowEnd = nowMs + 24 * 3600 * 1000;

  const epgByChannel: Record<string, EpgProgram[]> = {};
  const progRegex = /<programme\b([^>]*)>([\s\S]*?)<\/programme>/gi;

  let match: RegExpExecArray | null;
  while ((match = progRegex.exec(xmlText)) !== null) {
    const attrsStr = match[1];
    const body = match[2];

    const startMatch = attrsStr.match(/start="([^"]+)"/i);
    const stopMatch = attrsStr.match(/stop="([^"]+)"/i);
    const channelMatch = attrsStr.match(/channel="([^"]+)"/i);

    if (!startMatch || !stopMatch || !channelMatch) continue;

    const start = parseXmltvDate(startMatch[1]);
    const end = parseXmltvDate(stopMatch[1]);
    const channelId = decodeXmlEntities(channelMatch[1].trim());

    if (!start || !end || !channelId) continue;
    if (filterWindow && (end < windowStart || start > windowEnd)) continue;

    const titleMatch = body.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
    const descMatch = body.match(/<desc[^>]*>([\s\S]*?)<\/desc>/i);
    const catMatch = body.match(/<category[^>]*>([\s\S]*?)<\/category>/i);

    const title = titleMatch ? decodeXmlEntities(titleMatch[1].trim()) : 'Untitled Program';
    const description = descMatch ? decodeXmlEntities(descMatch[1].trim()) : undefined;
    const category = catMatch ? decodeXmlEntities(catMatch[1].trim()) : undefined;

    if (!epgByChannel[channelId]) {
      epgByChannel[channelId] = [];
    }
    epgByChannel[channelId].push({
      channelId,
      title,
      description,
      start,
      end,
      category
    });
  }

  for (const key of Object.keys(epgByChannel)) {
    epgByChannel[key].sort((a, b) => a.start - b.start);
  }

  return epgByChannel;
}

export function getCurrentAndNextProgram(
  programs: EpgProgram[] | undefined,
  nowMs: number = Date.now()
): { current?: EpgProgram; next?: EpgProgram; progressPct: number } {
  if (!programs || programs.length === 0) {
    return { progressPct: 0 };
  }

  const currentIdx = programs.findIndex((p) => p.start <= nowMs && p.end > nowMs);
  if (currentIdx !== -1) {
    const current = programs[currentIdx];
    const next = programs[currentIdx + 1];
    const duration = Math.max(1, current.end - current.start);
    const elapsed = Math.max(0, nowMs - current.start);
    const progressPct = Math.min(100, Math.round((elapsed / duration) * 100));
    return { current, next, progressPct };
  }

  const next = programs.find((p) => p.start > nowMs);
  return { next, progressPct: 0 };
}
