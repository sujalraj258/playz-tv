import { Channel } from '../types/tv';

export interface XtreamCredentials {
  serverUrl: string;
  username: string;
  password: string;
}

interface XtreamCategory {
  category_id: string;
  category_name: string;
}

interface XtreamLiveStream {
  stream_id: number;
  name: string;
  stream_icon?: string;
  epg_channel_id?: string;
  category_id?: string;
}

interface XtreamVodStream {
  stream_id: number;
  name: string;
  stream_icon?: string;
  container_extension?: string;
  category_id?: string;
}

export function normalizeServerUrl(raw: string): string {
  let url = raw.trim().replace(/\/+$/, '');
  if (!/^https?:\/\//i.test(url)) {
    url = `http://${url}`;
  }
  return url;
}

export async function fetchXtreamPlaylist(
  creds: XtreamCredentials,
  playlistId: string,
  fetchText: (url: string) => Promise<{ ok: boolean; status: number; text: string; error?: string }>
): Promise<{ channels: Channel[]; epgUrl: string; accountStatus?: string }> {
  const base = normalizeServerUrl(creds.serverUrl);
  const authQuery = `username=${encodeURIComponent(creds.username)}&password=${encodeURIComponent(creds.password)}`;

  // 1. Verify account
  const infoRes = await fetchText(`${base}/player_api.php?${authQuery}`);
  if (!infoRes.ok) {
    throw new Error(infoRes.error || `Xtream server returned HTTP ${infoRes.status}`);
  }

  let accountStatus = 'Active';
  try {
    const infoJson = JSON.parse(infoRes.text);
    if (infoJson?.user_info?.auth === 0) {
      throw new Error('Invalid Xtream Codes username or password.');
    }
    accountStatus = infoJson?.user_info?.status || 'Active';
  } catch (e) {
    if (e instanceof Error && e.message.includes('Invalid Xtream')) {
      throw e;
    }
    throw new Error('Unexpected response from Xtream Codes server.');
  }

  // 2. Fetch Live Categories & Live Streams
  const [liveCatRes, liveStreamsRes, vodCatRes, vodStreamsRes] = await Promise.all([
    fetchText(`${base}/player_api.php?${authQuery}&action=get_live_categories`),
    fetchText(`${base}/player_api.php?${authQuery}&action=get_live_streams`),
    fetchText(`${base}/player_api.php?${authQuery}&action=get_vod_categories`),
    fetchText(`${base}/player_api.php?${authQuery}&action=get_vod_streams`)
  ]);

  const liveCatMap = new Map<string, string>();
  if (liveCatRes.ok) {
    try {
      const cats = JSON.parse(liveCatRes.text) as XtreamCategory[];
      if (Array.isArray(cats)) {
        cats.forEach((c) => liveCatMap.set(String(c.category_id), c.category_name));
      }
    } catch {
      // ignore malformed category list
    }
  }

  const vodCatMap = new Map<string, string>();
  if (vodCatRes.ok) {
    try {
      const cats = JSON.parse(vodCatRes.text) as XtreamCategory[];
      if (Array.isArray(cats)) {
        cats.forEach((c) => vodCatMap.set(String(c.category_id), c.category_name));
      }
    } catch {
      // ignore
    }
  }

  const channels: Channel[] = [];

  if (liveStreamsRes.ok) {
    try {
      const streams = JSON.parse(liveStreamsRes.text) as XtreamLiveStream[];
      if (Array.isArray(streams)) {
        for (const s of streams) {
          channels.push({
            id: `${playlistId}_live_${s.stream_id}`,
            name: s.name || `Channel ${s.stream_id}`,
            url: `${base}/live/${encodeURIComponent(creds.username)}/${encodeURIComponent(creds.password)}/${s.stream_id}.m3u8`,
            logo: s.stream_icon || undefined,
            group: (s.category_id && liveCatMap.get(String(s.category_id))) || 'Live TV',
            tvgId: s.epg_channel_id || undefined,
            contentType: 'live',
            playlistId,
            streamId: s.stream_id
          });
        }
      }
    } catch {
      // ignore
    }
  }

  if (vodStreamsRes.ok) {
    try {
      const vods = JSON.parse(vodStreamsRes.text) as XtreamVodStream[];
      if (Array.isArray(vods)) {
        for (const v of vods) {
          const ext = v.container_extension || 'mp4';
          channels.push({
            id: `${playlistId}_vod_${v.stream_id}`,
            name: v.name || `Movie ${v.stream_id}`,
            url: `${base}/movie/${encodeURIComponent(creds.username)}/${encodeURIComponent(creds.password)}/${v.stream_id}.${ext}`,
            logo: v.stream_icon || undefined,
            group: (v.category_id && vodCatMap.get(String(v.category_id))) || 'Movies',
            contentType: 'movie',
            playlistId,
            streamId: v.stream_id
          });
        }
      }
    } catch {
      // ignore
    }
  }

  const epgUrl = `${base}/xmltv.php?${authQuery}`;
  return { channels, epgUrl, accountStatus };
}
