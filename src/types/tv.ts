export type ContentType = 'live' | 'movie' | 'series';

export interface Channel {
  id: string;
  name: string;
  url: string;
  logo?: string;
  group: string;
  tvgId?: string;
  tvgName?: string;
  contentType: ContentType;
  playlistId: string;
  streamId?: number;
  userAgent?: string;
}

export interface PlaylistSource {
  id: string;
  name: string;
  type: 'm3u_url' | 'm3u_file' | 'xtream';
  url?: string;
  epgUrl?: string;
  xtream?: {
    serverUrl: string;
    username: string;
    password: string;
  };
  addedAt: number;
  channelCount: number;
  lastSyncedAt?: number;
}

export interface EpgProgram {
  channelId: string;
  title: string;
  description?: string;
  start: number; // epoch ms
  end: number;   // epoch ms
  category?: string;
}

export interface WatchHistoryItem {
  channelId: string;
  channelName: string;
  channelLogo?: string;
  group: string;
  url: string;
  contentType: ContentType;
  watchedAt: number;
}

export interface AppSettings {
  userAgent: string;
  autoplayLastChannel: boolean;
  defaultVolume: number;
  epgTimeFormat: '12h' | '24h';
  bufferSizeSeconds: number;
}

export interface PersistedState {
  playlists: PlaylistSource[];
  channelsByPlaylist: Record<string, Channel[]>;
  epgByChannel: Record<string, EpgProgram[]>;
  favorites: string[]; // channel ids
  history: WatchHistoryItem[];
  lastChannelId: string | null;
  settings: AppSettings;
}

export interface PlayzAPI {
  window: {
    minimize: () => Promise<void>;
    maximize: () => Promise<boolean>;
    isMaximized: () => Promise<boolean>;
    close: () => Promise<void>;
    onMaximizedChange: (cb: (maximized: boolean) => void) => () => void;
  };
  net: {
    fetchText: (
      url: string,
      userAgent?: string
    ) => Promise<{ ok: boolean; status: number; text: string; error?: string }>;
  };
  file: {
    openM3U: () => Promise<{ filePath: string; name: string; content: string } | null>;
  };
  store: {
    load: () => Promise<PersistedState | null>;
    save: (data: PersistedState) => Promise<boolean>;
  };
}

declare global {
  interface Window {
    playz?: PlayzAPI;
  }
}
