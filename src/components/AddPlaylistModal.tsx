import React, { useState } from 'react';
import { X, Link, FileText, KeyRound, Sparkles, Loader2 } from 'lucide-react';

interface AddPlaylistModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAddM3uUrl: (name: string, url: string, epgUrl?: string) => Promise<void>;
  onAddM3uFile: () => Promise<void>;
  onAddXtream: (name: string, serverUrl: string, username: string, password: string) => Promise<void>;
  onLoadDemo: () => void;
}

type Tab = 'm3u_url' | 'xtream' | 'file';

export const AddPlaylistModal: React.FC<AddPlaylistModalProps> = ({
  isOpen,
  onClose,
  onAddM3uUrl,
  onAddM3uFile,
  onAddXtream,
  onLoadDemo
}) => {
  const [tab, setTab] = useState<Tab>('m3u_url');
  const [name, setName] = useState('');
  const [m3uUrl, setM3uUrl] = useState('');
  const [epgUrl, setEpgUrl] = useState('');
  const [xtreamServer, setXtreamServer] = useState('');
  const [xtreamUser, setXtreamUser] = useState('');
  const [xtreamPass, setXtreamPass] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmitM3u = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!m3uUrl.trim()) {
      setError('Please enter a valid M3U / M3U8 URL.');
      return;
    }
    setError(null);
    setLoading(true);
    try {
      await onAddM3uUrl(name.trim() || 'My IPTV Playlist', m3uUrl.trim(), epgUrl.trim() || undefined);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load M3U playlist.');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmitXtream = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!xtreamServer.trim() || !xtreamUser.trim() || !xtreamPass.trim()) {
      setError('Server URL, username, and password are required.');
      return;
    }
    setError(null);
    setLoading(true);
    try {
      await onAddXtream(
        name.trim() || 'Xtream Codes IPTV',
        xtreamServer.trim(),
        xtreamUser.trim(),
        xtreamPass.trim()
      );
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Xtream Codes login failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleOpenFile = async () => {
    setError(null);
    setLoading(true);
    try {
      await onAddM3uFile();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to read local M3U file.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-lg bg-[#111520] border border-[#242c42] rounded-2xl shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#1e2538]">
          <h3 className="text-base font-semibold text-white">Add Playlist Source</h3>
          <button
            onClick={onClose}
            className="p-1 rounded-lg hover:bg-white/10 text-slate-400 hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-[#1e2538] px-5 pt-2 gap-2">
          <button
            onClick={() => {
              setTab('m3u_url');
              setError(null);
            }}
            className={`px-3 py-2 text-xs font-medium border-b-2 transition-colors flex items-center gap-1.5 ${
              tab === 'm3u_url'
                ? 'border-indigo-500 text-white'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Link className="w-3.5 h-3.5" /> M3U URL
          </button>
          <button
            onClick={() => {
              setTab('xtream');
              setError(null);
            }}
            className={`px-3 py-2 text-xs font-medium border-b-2 transition-colors flex items-center gap-1.5 ${
              tab === 'xtream'
                ? 'border-indigo-500 text-white'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <KeyRound className="w-3.5 h-3.5" /> Xtream Codes
          </button>
          <button
            onClick={() => {
              setTab('file');
              setError(null);
            }}
            className={`px-3 py-2 text-xs font-medium border-b-2 transition-colors flex items-center gap-1.5 ${
              tab === 'file'
                ? 'border-indigo-500 text-white'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <FileText className="w-3.5 h-3.5" /> Local File
          </button>
        </div>

        <div className="p-5">
          {error && (
            <div className="mb-4 p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-xs text-red-300">
              {error}
            </div>
          )}

          {tab === 'm3u_url' && (
            <form onSubmit={handleSubmitM3u} className="space-y-3.5">
              <div>
                <label className="block text-xs text-slate-300 mb-1">Playlist Name</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g., Home IPTV"
                  className="w-full h-9 px-3 rounded-lg bg-[#0b0e16] border border-[#242c42] text-xs text-white focus:outline-none focus:border-indigo-500"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-300 mb-1">M3U / M3U8 URL *</label>
                <input
                  type="url"
                  value={m3uUrl}
                  onChange={(e) => setM3uUrl(e.target.value)}
                  placeholder="https://example.com/playlist.m3u"
                  className="w-full h-9 px-3 rounded-lg bg-[#0b0e16] border border-[#242c42] text-xs text-white focus:outline-none focus:border-indigo-500"
                  required
                />
              </div>
              <div>
                <label className="block text-xs text-slate-300 mb-1">
                  XMLTV EPG URL <span className="text-slate-500">(optional)</span>
                </label>
                <input
                  type="url"
                  value={epgUrl}
                  onChange={(e) => setEpgUrl(e.target.value)}
                  placeholder="https://example.com/epg.xml"
                  className="w-full h-9 px-3 rounded-lg bg-[#0b0e16] border border-[#242c42] text-xs text-white focus:outline-none focus:border-indigo-500"
                />
              </div>
              <div className="flex items-center justify-between pt-2">
                <button
                  type="button"
                  onClick={() => {
                    onLoadDemo();
                    onClose();
                  }}
                  className="text-xs text-cyan-400 hover:text-cyan-300 inline-flex items-center gap-1"
                >
                  <Sparkles className="w-3.5 h-3.5" /> Load Demo Channels
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:opacity-60 text-white text-xs font-medium inline-flex items-center gap-1.5"
                >
                  {loading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  Import Playlist
                </button>
              </div>
            </form>
          )}

          {tab === 'xtream' && (
            <form onSubmit={handleSubmitXtream} className="space-y-3.5">
              <div>
                <label className="block text-xs text-slate-300 mb-1">Account Name</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g., My Xtream TV"
                  className="w-full h-9 px-3 rounded-lg bg-[#0b0e16] border border-[#242c42] text-xs text-white focus:outline-none focus:border-indigo-500"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-300 mb-1">Server URL *</label>
                <input
                  type="text"
                  value={xtreamServer}
                  onChange={(e) => setXtreamServer(e.target.value)}
                  placeholder="http://server.example.com:8080"
                  className="w-full h-9 px-3 rounded-lg bg-[#0b0e16] border border-[#242c42] text-xs text-white focus:outline-none focus:border-indigo-500"
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-slate-300 mb-1">Username *</label>
                  <input
                    type="text"
                    value={xtreamUser}
                    onChange={(e) => setXtreamUser(e.target.value)}
                    placeholder="username"
                    className="w-full h-9 px-3 rounded-lg bg-[#0b0e16] border border-[#242c42] text-xs text-white focus:outline-none focus:border-indigo-500"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-300 mb-1">Password *</label>
                  <input
                    type="password"
                    value={xtreamPass}
                    onChange={(e) => setXtreamPass(e.target.value)}
                    placeholder="••••••••"
                    className="w-full h-9 px-3 rounded-lg bg-[#0b0e16] border border-[#242c42] text-xs text-white focus:outline-none focus:border-indigo-500"
                    required
                  />
                </div>
              </div>
              <div className="flex justify-end pt-2">
                <button
                  type="submit"
                  disabled={loading}
                  className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:opacity-60 text-white text-xs font-medium inline-flex items-center gap-1.5"
                >
                  {loading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  Connect Xtream
                </button>
              </div>
            </form>
          )}

          {tab === 'file' && (
            <div className="py-4 text-center space-y-4">
              <p className="text-xs text-slate-400">
                Choose a local <code className="text-slate-200">.m3u</code> or{' '}
                <code className="text-slate-200">.m3u8</code> playlist file from your Windows PC.
              </p>
              <button
                onClick={handleOpenFile}
                disabled={loading}
                className="px-5 py-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:opacity-60 text-white text-xs font-medium inline-flex items-center gap-2"
              >
                {loading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <FileText className="w-4 h-4" />
                )}
                Browse M3U File...
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
