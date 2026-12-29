import React, { useState } from 'react';
import { RefreshCw, Trash2, Settings, Sliders, Tv, History } from 'lucide-react';
import { AppSettings, PlaylistSource } from '../types/tv';

interface SettingsViewProps {
  playlists: PlaylistSource[];
  settings: AppSettings;
  onUpdateSettings: (next: AppSettings) => void;
  onRefreshPlaylist: (playlistId: string) => Promise<void>;
  onDeletePlaylist: (playlistId: string) => void;
  onClearHistory: () => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  playlists,
  settings,
  onUpdateSettings,
  onRefreshPlaylist,
  onDeletePlaylist,
  onClearHistory
}) => {
  const [refreshingId, setRefreshingId] = useState<string | null>(null);

  const handleRefresh = async (id: string) => {
    setRefreshingId(id);
    try {
      await onRefreshPlaylist(id);
    } finally {
      setRefreshingId(null);
    }
  };

  return (
    <div className="flex-1 overflow-y-auto bg-[#090b10] p-6">
      <div className="max-w-3xl mx-auto space-y-6">
        <div className="flex items-center gap-2.5">
          <Settings className="w-5 h-5 text-indigo-400" />
          <h2 className="text-lg font-semibold text-white">Playz TV Settings</h2>
        </div>

        {/* Playlists Section */}
        <section className="bg-[#111520] border border-[#22293d] rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-white flex items-center gap-2">
              <Tv className="w-4 h-4 text-cyan-400" /> Connected Playlists
            </h3>
            <span className="text-xs text-slate-400">{playlists.length} source(s)</span>
          </div>

          {playlists.length === 0 ? (
            <p className="text-xs text-slate-400">No playlists added yet.</p>
          ) : (
            <div className="space-y-2.5">
              {playlists.map((pl) => (
                <div
                  key={pl.id}
                  className="flex items-center justify-between bg-[#0b0e16] border border-[#1f263a] rounded-lg px-4 py-3"
                >
                  <div className="min-w-0 pr-4">
                    <div className="text-xs font-semibold text-white truncate">{pl.name}</div>
                    <div className="text-[11px] text-slate-400 truncate">
                      {pl.type.toUpperCase()} • {pl.channelCount.toLocaleString()} channels
                      {pl.url ? ` • ${pl.url}` : ''}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {pl.type !== 'm3u_file' && pl.url !== 'built-in://demo' && (
                      <button
                        onClick={() => handleRefresh(pl.id)}
                        disabled={refreshingId === pl.id}
                        className="p-2 rounded-lg bg-[#161b29] hover:bg-[#1e2538] text-slate-300 transition-colors"
                        title="Refresh Playlist & EPG"
                      >
                        <RefreshCw
                          className={`w-3.5 h-3.5 ${refreshingId === pl.id ? 'animate-spin' : ''}`}
                        />
                      </button>
                    )}
                    <button
                      onClick={() => onDeletePlaylist(pl.id)}
                      className="p-2 rounded-lg bg-red-500/10 hover:bg-red-500/20 text-red-400 transition-colors"
                      title="Remove Playlist"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Playback & EPG Preferences */}
        <section className="bg-[#111520] border border-[#22293d] rounded-xl p-5 space-y-4">
          <h3 className="text-sm font-semibold text-white flex items-center gap-2">
            <Sliders className="w-4 h-4 text-indigo-400" /> Playback & Guide Preferences
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-slate-300 mb-1">EPG Time Format</label>
              <select
                value={settings.epgTimeFormat}
                onChange={(e) =>
                  onUpdateSettings({
                    ...settings,
                    epgTimeFormat: e.target.value as '12h' | '24h'
                  })
                }
                className="w-full h-9 px-3 rounded-lg bg-[#0b0e16] border border-[#242c42] text-xs text-white focus:outline-none focus:border-indigo-500"
              >
                <option value="12h">12-hour (AM/PM)</option>
                <option value="24h">24-hour</option>
              </select>
            </div>

            <div>
              <label className="block text-xs text-slate-300 mb-1">
                HLS Buffer Length (seconds)
              </label>
              <input
                type="number"
                min={10}
                max={120}
                value={settings.bufferSizeSeconds}
                onChange={(e) =>
                  onUpdateSettings({
                    ...settings,
                    bufferSizeSeconds: Math.max(10, Math.min(120, Number(e.target.value) || 30))
                  })
                }
                className="w-full h-9 px-3 rounded-lg bg-[#0b0e16] border border-[#242c42] text-xs text-white focus:outline-none focus:border-indigo-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs text-slate-300 mb-1">Custom HTTP User-Agent</label>
            <input
              type="text"
              value={settings.userAgent}
              onChange={(e) => onUpdateSettings({ ...settings, userAgent: e.target.value })}
              className="w-full h-9 px-3 rounded-lg bg-[#0b0e16] border border-[#242c42] text-xs text-white focus:outline-none focus:border-indigo-500"
            />
          </div>

          <label className="flex items-center gap-2.5 cursor-pointer pt-1">
            <input
              type="checkbox"
              checked={settings.autoplayLastChannel}
              onChange={(e) =>
                onUpdateSettings({ ...settings, autoplayLastChannel: e.target.checked })
              }
              className="rounded accent-indigo-500"
            />
            <span className="text-xs text-slate-300">
              Automatically resume last watched channel on startup
            </span>
          </label>
        </section>

        {/* Data & History */}
        <section className="bg-[#111520] border border-[#22293d] rounded-xl p-5 flex items-center justify-between">
          <div>
            <h3 className="text-sm font-semibold text-white flex items-center gap-2">
              <History className="w-4 h-4 text-slate-400" /> Watch History
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Clear your recently watched channels list.
            </p>
          </div>
          <button
            onClick={onClearHistory}
            className="px-3.5 py-2 rounded-lg bg-[#161b29] hover:bg-red-500/20 hover:text-red-300 border border-[#252d42] text-xs font-medium text-slate-300 transition-colors"
          >
            Clear History
          </button>
        </section>
      </div>
    </div>
  );
};
