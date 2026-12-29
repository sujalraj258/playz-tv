import { Channel, EpgProgram, PlaylistSource } from '../types/tv';

export function createDemoData(): {
  playlist: PlaylistSource;
  channels: Channel[];
  epgByChannel: Record<string, EpgProgram[]>;
} {
  const playlistId = 'demo_playz_tv';
  const now = Date.now();
  const hour = 3600 * 1000;
  const baseHour = Math.floor(now / hour) * hour;

  const channels: Channel[] = [
    {
      id: `${playlistId}_1`,
      name: 'Mux Demo Stream (4K/HD)',
      url: 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8',
      group: 'Featured Live',
      tvgId: 'demo.mux',
      contentType: 'live',
      playlistId
    },
    {
      id: `${playlistId}_2`,
      name: 'Apple BipBop Test Stream',
      url: 'https://devstreaming-cdn.apple.com/videos/streaming/examples/img_bipbop_adv_example_fmp4/master.m3u8',
      group: 'Featured Live',
      tvgId: 'demo.bipbop',
      contentType: 'live',
      playlistId
    },
    {
      id: `${playlistId}_3`,
      name: 'Sintel Animation (HLS)',
      url: 'https://bitdash-a.akamaihd.net/content/sintel/hls/playlist.m3u8',
      group: 'Movies',
      tvgId: 'demo.sintel',
      contentType: 'movie',
      playlistId
    },
    {
      id: `${playlistId}_4`,
      name: 'Tears of Steel (Sci-Fi)',
      url: 'https://demo.unified-streaming.com/k8s/features/stable/video/tears-of-steel/tears-of-steel.ism/.m3u8',
      group: 'Movies',
      tvgId: 'demo.tos',
      contentType: 'movie',
      playlistId
    }
  ];

  const epgByChannel: Record<string, EpgProgram[]> = {
    'demo.mux': [
      {
        channelId: 'demo.mux',
        title: 'Big Buck Bunny Showcase',
        description: 'Adaptive bitrate HLS demonstration stream.',
        start: baseHour,
        end: baseHour + hour,
        category: 'Animation'
      },
      {
        channelId: 'demo.mux',
        title: 'Next-Gen Streaming Tech',
        description: 'Low-latency live broadcast test.',
        start: baseHour + hour,
        end: baseHour + 2 * hour,
        category: 'Technology'
      }
    ],
    'demo.bipbop': [
      {
        channelId: 'demo.bipbop',
        title: 'fMP4 Adaptive Test Feed',
        description: 'Multi-audio and subtitle HLS reference broadcast.',
        start: baseHour,
        end: baseHour + 2 * hour,
        category: 'Engineering'
      }
    ]
  };

  const playlist: PlaylistSource = {
    id: playlistId,
    name: 'Playz TV Demo Channels',
    type: 'm3u_url',
    url: 'built-in://demo',
    addedAt: now,
    lastSyncedAt: now,
    channelCount: channels.length
  };

  return { playlist, channels, epgByChannel };
}
