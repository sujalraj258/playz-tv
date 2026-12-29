import { Channel, ContentType } from '../types/tv';

function parseAttributes(extinfLine: string): Record<string, string> {
  const attrs: Record<string, string> = {};
  const attrRegex = /([a-zA-Z0-9_-]+)="([^"]*)"/g;
  let match: RegExpExecArray | null;
  while ((match = attrRegex.exec(extinfLine)) !== null) {
    attrs[match[1].toLowerCase()] = match[2];
  }
  return attrs;
}

function inferContentType(url: string, group: string): ContentType {
  const lowerUrl = url.toLowerCase();
  const lowerGroup = group.toLowerCase();
  if (
    lowerUrl.includes('/movie/') ||
    lowerGroup.includes('vod') ||
    lowerGroup.includes('movie') ||
    lowerGroup.includes('film')
  ) {
    return 'movie';
  }
  if (
    lowerUrl.includes('/series/') ||
    lowerGroup.includes('series') ||
    lowerGroup.includes('show')
  ) {
    return 'series';
  }
  return 'live';
}

function stableId(playlistId: string, index: number, url: string): string {
  let hash = 0;
  for (let i = 0; i < url.length; i++) {
    hash = (hash * 31 + url.charCodeAt(i)) | 0;
  }
  return `${playlistId}_${index}_${Math.abs(hash).toString(36)}`;
}

export interface ParsedM3U {
  channels: Channel[];
  epgUrl?: string;
}

export function parseM3U(content: string, playlistId: string): ParsedM3U {
  const lines = content.split(/\r?\n/);
  const channels: Channel[] = [];
  let epgUrl: string | undefined;

  let pendingMeta: {
    name: string;
    logo?: string;
    group: string;
    tvgId?: string;
    tvgName?: string;
    userAgent?: string;
  } | null = null;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) continue;

    if (line.startsWith('#EXTM3U')) {
      const headerAttrs = parseAttributes(line);
      epgUrl = headerAttrs['x-tvg-url'] || headerAttrs['url-tvg'] || undefined;
      continue;
    }

    if (line.startsWith('#EXTINF:')) {
      const attrs = parseAttributes(line);
      const commaIdx = line.lastIndexOf(',');
      const rawName = commaIdx !== -1 ? line.slice(commaIdx + 1).trim() : '';
      const name = rawName || attrs['tvg-name'] || `Channel ${channels.length + 1}`;
      const group = attrs['group-title'] || 'Uncategorized';

      pendingMeta = {
        name,
        logo: attrs['tvg-logo'] || undefined,
        group,
        tvgId: attrs['tvg-id'] || undefined,
        tvgName: attrs['tvg-name'] || undefined
      };
      continue;
    }

    if (line.startsWith('#EXTVLCOPT:')) {
      const opt = line.slice('#EXTVLCOPT:'.length).trim();
      if (opt.toLowerCase().startsWith('http-user-agent=') && pendingMeta) {
        pendingMeta.userAgent = opt.slice('http-user-agent='.length).trim();
      }
      continue;
    }

    if (line.startsWith('#')) {
      continue;
    }

    // Stream URL line
    if (/^(https?|rtmp|rtsp|udp|mms):\/\//i.test(line) || line.endsWith('.m3u8') || line.endsWith('.ts')) {
      const meta = pendingMeta ?? {
        name: `Channel ${channels.length + 1}`,
        group: 'Uncategorized'
      };

      channels.push({
        id: stableId(playlistId, channels.length, line),
        name: meta.name,
        url: line,
        logo: meta.logo,
        group: meta.group,
        tvgId: meta.tvgId,
        tvgName: meta.tvgName,
        contentType: inferContentType(line, meta.group),
        playlistId,
        userAgent: meta.userAgent
      });
      pendingMeta = null;
    }
  }

  return { channels, epgUrl };
}
