import React from 'react';
import { Minus, Square, Copy, X, Tv, Search, Plus } from 'lucide-react';

interface TitleBarProps {
  isMaximized: boolean;
  searchQuery: string;
  onSearchChange: (value: string) => void;
  onOpenAddPlaylist: () => void;
  channelCount: number;
}

export const TitleBar: React.FC<TitleBarProps> = ({
  isMaximized,
  searchQuery,
  onSearchChange,
  onOpenAddPlaylist,
  channelCount
}) => {
  const handleMinimize = () => window.playz?.window.minimize();
  const handleMaximize = () => window.playz?.window.maximize();
  const handleClose = () => window.playz?.window.close();

  return (
    <header className="h-11 bg-[#0b0e16] border-b border-[#1d2436] flex items-center justify-between px-3 app-drag shrink-0">
      {/* Brand */}
      <div className="flex items-center gap-2.5 app-no-drag">
        <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-indigo-500 to-cyan-400 flex items-center justify-center shadow-lg shadow-indigo-500/20">
          <Tv className="w-4 h-4 text-white" />
        </div>
        <div className="flex items-baseline gap-2">
          <span className="font-bold tracking-tight text-sm text-white">
            Playz <span className="text-cyan-400">TV</span>
          </span>
          <span className="text-[11px] text-slate-400 hidden sm:inline">
            {channelCount > 0 ? `${channelCount.toLocaleString()} channels` : 'Windows IPTV'}
          </span>
        </div>
      </div>

      {/* Center Search */}
      <div className="flex-1 max-w-md mx-4 app-no-drag">
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search channels, movies, or categories..."
            className="w-full h-7 pl-8 pr-3 rounded-md bg-[#131826] border border-[#232b40] text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-indigo-500 transition-colors"
          />
          {searchQuery && (
            <button
              onClick={() => onSearchChange('')}
              className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white text-xs"
              title="Clear search"
            >
              ×
            </button>
          )}
        </div>
      </div>

      {/* Right actions + Windows Caption Buttons */}
      <div className="flex items-center gap-1 app-no-drag">
        <button
          onClick={onOpenAddPlaylist}
          className="mr-2 h-7 px-2.5 rounded-md bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-medium flex items-center gap-1.5 transition-colors"
        >
          <Plus className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Add Playlist</span>
        </button>

        <button
          onClick={handleMinimize}
          className="w-9 h-8 flex items-center justify-center rounded hover:bg-white/10 text-slate-300 transition-colors"
          title="Minimize"
        >
          <Minus className="w-3.5 h-3.5" />
        </button>
        <button
          onClick={handleMaximize}
          className="w-9 h-8 flex items-center justify-center rounded hover:bg-white/10 text-slate-300 transition-colors"
          title={isMaximized ? 'Restore' : 'Maximize'}
        >
          {isMaximized ? <Copy className="w-3 h-3" /> : <Square className="w-3 h-3" />}
        </button>
        <button
          onClick={handleClose}
          className="w-9 h-8 flex items-center justify-center rounded hover:bg-red-600 text-slate-300 hover:text-white transition-colors"
          title="Close"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
    </header>
  );
};
