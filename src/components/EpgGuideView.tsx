import React from 'react';
import { CalendarClock, Play, Tv } from 'lucide-react';
import { Channel, EpgProgram } from '../types/tv';
import { getCurrentAndNextProgram } from '../utils/epgParser';

interface EpgGuideViewProps {
  channels: Channel[];
  epgByChannel: Record<string, EpgProgram[]>;
  activeChannelId: string | null;
  timeFormat: '12h' | '24h';
  onSelectChannel: (channel: Channel) => void;
}

function formatTime(ms: number, format: '12h' | '24h'): string {
  return new Date(ms).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
    hour12: format === '12h'
  });
}

export const EpgGuideView: React.FC<EpgGuideViewProps> = ({
  channels,
  epgByChannel,
  activeChannelId,
  timeFormat,
  onSelectChannel
}) => {
  const liveChannels = channels.filter((c) => c.contentType === 'live').slice(0, 150);

  if (liveChannels.length === 0) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center p-8 text-center bg-[#090b10]">
        <CalendarClock className="w-12 h-12 text-slate-600 mb-3" />
        <h3 className="text-base font-semibold text-white mb-1">No Live Channels Loaded</h3>
        <p className="text-xs text-slate-400 max-w-sm">
          Add an M3U playlist or Xtream Codes source with Live TV channels to view the Electronic Program Guide (EPG).
        </p>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col bg-[#090b10] overflow-hidden">
      <div className="px-5 py-3.5 border-b border-[#1d2436] flex items-center justify-between bg-[#0d111a]">
        <div className="flex items-center gap-2">
          <CalendarClock className="w-4 h-4 text-cyan-400" />
          <h2 className="text-sm font-semibold text-white">Live TV Program Guide (EPG)</h2>
        </div>
        <span className="text-xs text-slate-400">
          Showing {liveChannels.length} live channels
        </span>
      </div>

      <div className="flex-1 overflow-y-auto divide-y divide-[#1a2030]">
        {liveChannels.map((channel) => {
          const programs = channel.tvgId ? epgByChannel[channel.tvgId] : undefined;
          const { current, next, progressPct } = getCurrentAndNextProgram(programs);
          const isActive = channel.id === activeChannelId;

          return (
            <div
              key={channel.id}
              onClick={() => onSelectChannel(channel)}
              className={`flex items-center gap-4 px-5 py-3 cursor-pointer transition-colors ${
                isActive ? 'bg-indigo-600/15' : 'hover:bg-[#131826]'
              }`}
            >
              {/* Channel Column */}
              <div className="w-56 shrink-0 flex items-center gap-3">
                {channel.logo ? (
                  <img
                    src={channel.logo}
                    alt=""
                    className="w-9 h-9 rounded-md object-contain bg-white/5 p-1 shrink-0"
                    onError={(e) => {
                      (e.currentTarget as HTMLImageElement).style.display = 'none';
                    }}
                  />
                ) : (
                  <div className="w-9 h-9 rounded-md bg-[#182034] flex items-center justify-center shrink-0">
                    <Tv className="w-4 h-4 text-slate-400" />
                  </div>
                )}
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-white truncate">{channel.name}</div>
                  <div className="text-[11px] text-slate-400 truncate">{channel.group}</div>
                </div>
              </div>

              {/* Current & Next Program Columns */}
              <div className="flex-1 grid grid-cols-1 md:grid-cols-2 gap-3 min-w-0">
                <div className="bg-[#121724] border border-[#222a40] rounded-lg px-3 py-2 min-w-0">
                  {current ? (
                    <>
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-medium text-white truncate">{current.title}</span>
                        <span className="text-[11px] text-cyan-400 shrink-0">
                          {formatTime(current.start, timeFormat)}–{formatTime(current.end, timeFormat)}
                        </span>
                      </div>
                      <div className="w-full h-1 bg-white/10 rounded-full overflow-hidden mt-1.5">
                        <div
                          className="h-full bg-indigo-500"
                          style={{ width: `${progressPct}%` }}
                        />
                      </div>
                    </>
                  ) : (
                    <span className="text-xs text-slate-500">No EPG program data</span>
                  )}
                </div>

                <div className="bg-[#0e121d] border border-[#1c2336] rounded-lg px-3 py-2 min-w-0 hidden md:block">
                  {next ? (
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="text-slate-300 truncate">Next: {next.title}</span>
                      <span className="text-[11px] text-slate-500 shrink-0">
                        {formatTime(next.start, timeFormat)}
                      </span>
                    </div>
                  ) : (
                    <span className="text-xs text-slate-600">No upcoming schedule</span>
                  )}
                </div>
              </div>

              <button
                className="p-2 rounded-lg bg-indigo-600/20 hover:bg-indigo-600 text-indigo-300 hover:text-white transition-colors shrink-0"
                title="Watch Channel"
              >
                <Play className="w-3.5 h-3.5" />
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
};
