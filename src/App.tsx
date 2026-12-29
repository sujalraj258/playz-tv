import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Tv,
  Film,
  CalendarClock,
  Heart,
  History,
  Settings,
  Radio
} from 'lucide-react';
import {
  AppSettings,
  Channel,
  EpgProgram,
  PersistedState,
  PlaylistSource,
  WatchHistoryItem
} from './types/tv';
import { parseM3U } from './utils/m3uParser';
import { getCurrentAndNextProgram, parseXmltv } from './utils/epgParser';
import { fetchXtreamPlaylist } from './utils/xtreamClient';
import { createDemoData } from './utils/demoPlaylist';
import { TitleBar } from './components/TitleBar';
import { VideoPlayer } from './components/VideoPlayer';
import { AddPlaylistModal } from './components/AddPlaylistModal';
import { EpgGuideView } from './components/EpgGuideView';
import { SettingsView } from './components/SettingsView';

type NavSection = 'live' | 'movies' | 'guide' | 'favorites' | 'history' | 'settings';

const DEFAULT_SETTINGS: AppSettings = {
  userAgent: 'PlayzTV/1.0 (Windows NT 10.0; Win64; x64)',
  autoplayLastChannel: true,
  defaultVolume: 0.85,
  epgTimeFormat: '12h',
  bufferSizeSeconds: 30
};

async function fetchViaBridge(
  url: string,
  userAgent?: string
): Promise<{ ok: boolean; status: number; text: string; error?: string }> {
  if (window.playz?.net) {
    return window.playz.net.fetchText(url, userAgent);
  }
  const res = await fetch(url);
  return { ok: res.ok, status: res.status, text: await res.text() };
}

export const App: React.FC = () => {
  const [isMaximized, setIsMaximized] = useState(false);
  const [nav, setNav] = useState<NavSection>('live');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedGroup, setSelectedGroup] = useState<string>('All');
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);

  const [playlists, setPlaylists] = useState<PlaylistSource[]>([]);
  const [channelsByPlaylist, setChannelsByPlaylist] = useState<Record<string, Channel[]>>({});
  const [epgByChannel, setEpgByChannel] = useState<Record<string, EpgProgram[]>>({});
  const [favorites, setFavorites] = useState<string[]>([]);
  const [history, setHistory] = useState<WatchHistoryItem[]>([]);
  const [activeChannelId, setActiveChannelId] = useState<string | null>(null);
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [hydrated, setHydrated] = useState(false);

  // Load persisted state on startup
  useEffect(() => {
    let mounted = true;
    (async () => {
      let loaded: PersistedState | null = null;
      if (window.playz?.store) {
        loaded = await window.playz.store.load();
      } else {
        const raw = localStorage.getItem('playz_tv_store');
        if (raw) {
          try {
            loaded = JSON.parse(raw) as PersistedState;
          } catch {
            loaded = null;
          }
        }
      }

      if (!mounted) return;
      if (loaded) {
        setPlaylists(loaded.playlists || []);
        setChannelsByPlaylist(loaded.channelsByPlaylist || {});
        setEpgByChannel(loaded.epgByChannel || {});
        setFavorites(loaded.favorites || []);
        setHistory(loaded.history || []);
        setSettings({ ...DEFAULT_SETTINGS, ...(loaded.settings || {}) });
        if (loaded.settings?.autoplayLastChannel !== false && loaded.lastChannelId) {
          setActiveChannelId(loaded.lastChannelId);
        }
      }
      setHydrated(true);
    })();

    const unsub = window.playz?.window.onMaximizedChange((max) => setIsMaximized(max));
    window.playz?.window.isMaximized().then((max) => setIsMaximized(max));

    return () => {
      mounted = false;
      unsub?.();
    };
  }, []);

  // Save persisted state whenever it changes
  useEffect(() => {
    if (!hydrated) return;
    const state: PersistedState = {
      playlists,
      channelsByPlaylist,
      epgByChannel,
      favorites,
      history,
      lastChannelId: activeChannelId,
      settings
    };
    if (window.playz?.store) {
      window.playz.store.save(state);
    } else {
      localStorage.setItem('playz_tv_store', JSON.stringify(state));
    }
  }, [
    hydrated,
    playlists,
    channelsByPlaylist,
    epgByChannel,
    favorites,
    history,
    activeChannelId,
    settings
  ]);

  const allChannels = useMemo(
    () => Object.values(channelsByPlaylist).flat(),
    [channelsByPlaylist]
  );

  const activeChannel = useMemo(
    () => allChannels.find((c) => c.id === activeChannelId) || null,
    [allChannels, activeChannelId]
  );

  // Filter channels based on active nav section, search query, and category
  const sectionChannels = useMemo(() => {
    if (nav === 'favorites') {
      const favSet = new Set(favorites);
      return allChannels.filter((c) => favSet.has(c.id));
    }
    if (nav === 'history') {
      const byId = new Map(allChannels.map((c) => [c.id, c]));
      return history.map((h) => byId.get(h.channelId)).filter((c): c is Channel => Boolean(c));
    }
    if (nav === 'movies') {
      return allChannels.filter((c) => c.contentType === 'movie' || c.contentType === 'series');
    }
    return allChannels.filter((c) => c.contentType === 'live');
  }, [nav, allChannels, favorites, history]);

  const groups = useMemo(() => {
    const set = new Set<string>();
    sectionChannels.forEach((c) => set.add(c.group));
    return ['All', ...Array.from(set).sort((a, b) => a.localeCompare(b))];
  }, [sectionChannels]);

  useEffect(() => {
    setSelectedGroup('All');
  }, [nav]);

  const visibleChannels = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return sectionChannels.filter((c) => {
      if (selectedGroup !== 'All' && c.group !== selectedGroup) return false;
      if (q && !c.name.toLowerCase().includes(q) && !c.group.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [sectionChannels, selectedGroup, searchQuery]);

  const handleSelectChannel = useCallback((channel: Channel) => {
    setActiveChannelId(channel.id);
    setHistory((prev) => {
      const filtered = prev.filter((h) => h.channelId !== channel.id);
      const entry: WatchHistoryItem = {
        channelId: channel.id,
        channelName: channel.name,
        channelLogo: channel.logo,
        group: channel.group,
        url: channel.url,
        contentType: channel.contentType,
        watchedAt: Date.now()
      };
      return [entry, ...filtered].slice(0, 50);
    });
  }, []);

  const handleToggleFavorite = useCallback((channelId: string) => {
    setFavorites((prev) =>
      prev.includes(channelId) ? prev.filter((id) => id !== channelId) : [channelId, ...prev]
    );
  }, []);

  const handlePrevChannel = useCallback(() => {
    if (visibleChannels.length === 0) return;
    const idx = visibleChannels.findIndex((c) => c.id === activeChannelId);
    const nextIdx = idx <= 0 ? visibleChannels.length - 1 : idx - 1;
    handleSelectChannel(visibleChannels[nextIdx]);
  }, [visibleChannels, activeChannelId, handleSelectChannel]);

  const handleNextChannel = useCallback(() => {
    if (visibleChannels.length === 0) return;
    const idx = visibleChannels.findIndex((c) => c.id === activeChannelId);
    const nextIdx = idx === -1 || idx >= visibleChannels.length - 1 ? 0 : idx + 1;
    handleSelectChannel(visibleChannels[nextIdx]);
  }, [visibleChannels, activeChannelId, handleSelectChannel]);

  const loadEpgFromUrl = async (url: string) => {
    const res = await fetchViaBridge(url, settings.userAgent);
    if (res.ok && res.text) {
      const parsed = parseXmltv(res.text);
      setEpgByChannel((prev) => ({ ...prev, ...parsed }));
    }
  };

  const handleAddM3uUrl = async (name: string, url: string, epgUrl?: string) => {
    const res = await fetchViaBridge(url, settings.userAgent);
    if (!res.ok) {
      throw new Error(res.error || `Failed to fetch playlist (HTTP ${res.status})`);
    }
    const playlistId = `m3u_${Date.now()}`;
    const parsed = parseM3U(res.text, playlistId);
    if (parsed.channels.length === 0) {
      throw new Error('No valid channels found in this M3U playlist.');
    }

    const finalEpg = epgUrl || parsed.epgUrl;
    const source: PlaylistSource = {
      id: playlistId,
      name,
      type: 'm3u_url',
      url,
      epgUrl: finalEpg,
      addedAt: Date.now(),
      lastSyncedAt: Date.now(),
      channelCount: parsed.channels.length
    };

    setPlaylists((prev) => [...prev, source]);
    setChannelsByPlaylist((prev) => ({ ...prev, [playlistId]: parsed.channels }));
    if (!activeChannelId) {
      handleSelectChannel(parsed.channels[0]);
    }
    if (finalEpg) {
      loadEpgFromUrl(finalEpg).catch(() => {});
    }
  };

  const handleAddM3uFile = async () => {
    if (!window.playz?.file) {
      throw new Error('Local file picker is only available in the Windows desktop app.');
    }
    const file = await window.playz.file.openM3U();
    if (!file) return;

    const playlistId = `file_${Date.now()}`;
    const parsed = parseM3U(file.content, playlistId);
    if (parsed.channels.length === 0) {
      throw new Error('No valid channels found in the selected M3U file.');
    }

    const source: PlaylistSource = {
      id: playlistId,
      name: file.name,
      type: 'm3u_file',
      addedAt: Date.now(),
      lastSyncedAt: Date.now(),
      channelCount: parsed.channels.length
    };

    setPlaylists((prev) => [...prev, source]);
    setChannelsByPlaylist((prev) => ({ ...prev, [playlistId]: parsed.channels }));
    if (!activeChannelId) {
      handleSelectChannel(parsed.channels[0]);
    }
    if (parsed.epgUrl) {
      loadEpgFromUrl(parsed.epgUrl).catch(() => {});
    }
  };

  const handleAddXtream = async (
    name: string,
    serverUrl: string,
    username: string,
    password: string
  ) => {
    const playlistId = `xtream_${Date.now()}`;
    const result = await fetchXtreamPlaylist(
      { serverUrl, username, password },
      playlistId,
      (u) => fetchViaBridge(u, settings.userAgent)
    );
    if (result.channels.length === 0) {
      throw new Error('Connected to Xtream server, but no channels were returned.');
    }

    const source: PlaylistSource = {
      id: playlistId,
      name,
      type: 'xtream',
      url: serverUrl,
      epgUrl: result.epgUrl,
      xtream: { serverUrl, username, password },
      addedAt: Date.now(),
      lastSyncedAt: Date.now(),
      channelCount: result.channels.length
    };

    setPlaylists((prev) => [...prev, source]);
    setChannelsByPlaylist((prev) => ({ ...prev, [playlistId]: result.channels }));
    if (!activeChannelId) {
      handleSelectChannel(result.channels[0]);
    }
    loadEpgFromUrl(result.epgUrl).catch(() => {});
  };

  const handleLoadDemo = () => {
    const demo = createDemoData();
    setPlaylists((prev) => {
      const exists = prev.some((p) => p.id === demo.playlist.id);
      return exists ? prev : [...prev, demo.playlist];
    });
    setChannelsByPlaylist((prev) => ({ ...prev, [demo.playlist.id]: demo.channels }));
    setEpgByChannel((prev) => ({ ...prev, ...demo.epgByChannel }));
    handleSelectChannel(demo.channels[0]);
  };

  const handleRefreshPlaylist = async (playlistId: string) => {
    const pl = playlists.find((p) => p.id === playlistId);
    if (!pl) return;
    if (pl.type === 'm3u_url' && pl.url && pl.url !== 'built-in://demo') {
      const res = await fetchViaBridge(pl.url, settings.userAgent);
      if (res.ok) {
        const parsed = parseM3U(res.text, playlistId);
        setChannelsByPlaylist((prev) => ({ ...prev, [playlistId]: parsed.channels }));
        setPlaylists((prev) =>
          prev.map((item) =>
            item.id === playlistId
              ? { ...item, channelCount: parsed.channels.length, lastSyncedAt: Date.now() }
              : item
          )
        );
        const epg = pl.epgUrl || parsed.epgUrl;
        if (epg) await loadEpgFromUrl(epg);
      }
    } else if (pl.type === 'xtream' && pl.xtream) {
      const result = await fetchXtreamPlaylist(pl.xtream, playlistId, (u) =>
        fetchViaBridge(u, settings.userAgent)
      );
      setChannelsByPlaylist((prev) => ({ ...prev, [playlistId]: result.channels }));
      setPlaylists((prev) =>
        prev.map((item) =>
          item.id === playlistId
            ? { ...item, channelCount: result.channels.length, lastSyncedAt: Date.now() }
            : item
        )
      );
      await loadEpgFromUrl(result.epgUrl);
    }
  };

  const handleDeletePlaylist = (playlistId: string) => {
    setPlaylists((prev) => prev.filter((p) => p.id !== playlistId));
    setChannelsByPlaylist((prev) => {
      const copy = { ...prev };
      delete copy[playlistId];
      return copy;
    });
  };

  const showChannelSidebar = nav !== 'guide' && nav !== 'settings';
  const favSet = useMemo(() => new Set(favorites), [favorites]);

  const navItems: { id: NavSection; label: string; icon: React.ReactNode }[] = [
    { id: 'live', label: 'Live TV', icon: <Tv className="w-4 h-4" /> },
    { id: 'movies', label: 'Movies', icon: <Film className="w-4 h-4" /> },
    { id: 'guide', label: 'TV Guide', icon: <CalendarClock className="w-4 h-4" /> },
    { id: 'favorites', label: 'Favorites', icon: <Heart className="w-4 h-4" /> },
    { id: 'history', label: 'Recent', icon: <History className="w-4 h-4" /> },
    { id: 'settings', label: 'Settings', icon: <Settings className="w-4 h-4" /> }
  ];

  return (
    <div className="h-screen w-screen flex flex-col bg-[#090b10] text-slate-100 overflow-hidden">
      <TitleBar
        isMaximized={isMaximized}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        onOpenAddPlaylist={() => setIsAddModalOpen(true)}
        channelCount={allChannels.length}
      />

      <div className="flex-1 flex overflow-hidden">
        {/* Left Navigation Rail */}
        <nav className="w-16 bg-[#0c0f18] border-r border-[#1c2335] flex flex-col items-center py-3 gap-1.5 shrink-0">
          {navItems.map((item) => {
            const active = nav === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setNav(item.id)}
                className={`w-12 py-2.5 rounded-xl flex flex-col items-center gap-1 transition-colors ${
                  active
                    ? 'bg-indigo-600/20 text-indigo-400 border border-indigo-500/30'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-white/5'
                }`}
                title={item.label}
              >
                {item.icon}
                <span className="text-[10px] font-medium">{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Channel List Sidebar */}
        {showChannelSidebar && (
          <aside className="w-80 bg-[#0e121c] border-r border-[#1c2335] flex flex-col shrink-0 overflow-hidden">
            {/* Category Filter */}
            <div className="p-3 border-b border-[#1c2335] space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  {nav === 'live' && 'Live Channels'}
                  {nav === 'movies' && 'Movies & VOD'}
                  {nav === 'favorites' && 'Favorite Channels'}
                  {nav === 'history' && 'Watch History'}
                </span>
                <span className="text-[11px] text-slate-500">
                  {visibleChannels.length}
                </span>
              </div>

              {groups.length > 2 && (
                <select
                  value={selectedGroup}
                  onChange={(e) => setSelectedGroup(e.target.value)}
                  className="w-full h-8 px-2.5 rounded-lg bg-[#141927] border border-[#242c42] text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
                >
                  {groups.map((g) => (
                    <option key={g} value={g}>
                      {g === 'All' ? 'All Categories' : g}
                    </option>
                  ))}
                </select>
              )}
            </div>

            {/* Channel Items */}
            <div className="flex-1 overflow-y-auto p-2 space-y-1">
              {visibleChannels.length === 0 ? (
                <div className="p-6 text-center text-xs text-slate-500">
                  {allChannels.length === 0
                    ? 'No channels loaded yet. Click "Add Playlist" above to begin.'
                    : 'No channels match your filter.'}
                </div>
              ) : (
                visibleChannels.slice(0, 500).map((channel) => {
                  const isActive = channel.id === activeChannelId;
                  const isFav = favSet.has(channel.id);
                  const epg = channel.tvgId ? epgByChannel[channel.tvgId] : undefined;
                  const { current } = getCurrentAndNextProgram(epg);

                  return (
                    <div
                      key={channel.id}
                      onClick={() => handleSelectChannel(channel)}
                      className={`group flex items-center gap-2.5 px-2.5 py-2 rounded-lg cursor-pointer transition-colors ${
                        isActive
                          ? 'bg-indigo-600/20 border border-indigo-500/40'
                          : 'hover:bg-[#161c2c] border border-transparent'
                      }`}
                    >
                      {channel.logo ? (
                        <img
                          src={channel.logo}
                          alt=""
                          className="w-8 h-8 rounded-md object-contain bg-white/5 p-0.5 shrink-0"
                          onError={(e) => {
                            (e.currentTarget as HTMLImageElement).style.display = 'none';
                          }}
                        />
                      ) : (
                        <div className="w-8 h-8 rounded-md bg-[#182034] flex items-center justify-center text-[11px] font-bold text-slate-400 shrink-0">
                          {channel.name.slice(0, 2).toUpperCase()}
                        </div>
                      )}

                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span
                            className={`text-xs font-medium truncate ${
                              isActive ? 'text-white' : 'text-slate-200'
                            }`}
                          >
                            {channel.name}
                          </span>
                          {isActive && (
                            <Radio className="w-3 h-3 text-red-500 shrink-0 animate-pulse" />
                          )}
                        </div>
                        <p className="text-[11px] text-slate-400 truncate">
                          {current ? current.title : channel.group}
                        </p>
                      </div>

                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleToggleFavorite(channel.id);
                        }}
                        className={`p-1 rounded hover:bg-white/10 transition-opacity ${
                          isFav
                            ? 'text-rose-500 opacity-100'
                            : 'text-slate-500 opacity-0 group-hover:opacity-100'
                        }`}
                        title={isFav ? 'Remove Favorite' : 'Add Favorite'}
                      >
                        <Heart className={`w-3.5 h-3.5 ${isFav ? 'fill-rose-500' : ''}`} />
                      </button>
                    </div>
                  );
                })
              )}
            </div>
          </aside>
        )}

        {/* Main Stage */}
        <main className="flex-1 flex overflow-hidden">
          {nav === 'guide' ? (
            <EpgGuideView
              channels={allChannels}
              epgByChannel={epgByChannel}
              activeChannelId={activeChannelId}
              timeFormat={settings.epgTimeFormat}
              onSelectChannel={(ch) => {
                handleSelectChannel(ch);
                setNav('live');
              }}
            />
          ) : nav === 'settings' ? (
            <SettingsView
              playlists={playlists}
              settings={settings}
              onUpdateSettings={setSettings}
              onRefreshPlaylist={handleRefreshPlaylist}
              onDeletePlaylist={handleDeletePlaylist}
              onClearHistory={() => setHistory([])}
            />
          ) : (
            <VideoPlayer
              channel={activeChannel}
              epgPrograms={
                activeChannel?.tvgId ? epgByChannel[activeChannel.tvgId] : undefined
              }
              isFavorite={activeChannel ? favSet.has(activeChannel.id) : false}
              onToggleFavorite={handleToggleFavorite}
              onPrevChannel={handlePrevChannel}
              onNextChannel={handleNextChannel}
              defaultVolume={settings.defaultVolume}
              bufferSizeSeconds={settings.bufferSizeSeconds}
              epgTimeFormat={settings.epgTimeFormat}
              onOpenAddPlaylist={() => setIsAddModalOpen(true)}
              onLoadDemo={handleLoadDemo}
            />
          )}
        </main>
      </div>

      <AddPlaylistModal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        onAddM3uUrl={handleAddM3uUrl}
        onAddM3uFile={handleAddM3uFile}
        onAddXtream={handleAddXtream}
        onLoadDemo={handleLoadDemo}
      />
    </div>
  );
};

export default App;
