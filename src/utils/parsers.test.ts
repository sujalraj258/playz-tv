import { describe, expect, it } from 'vitest';
import { parseM3U } from './m3uParser';
import { getCurrentAndNextProgram, parseXmltv, parseXmltvDate } from './epgParser';

describe('M3U Parser', () => {
  it('parses EXTM3U header, attributes, groups, and stream URLs', () => {
    const sample = `#EXTM3U x-tvg-url="https://example.com/epg.xml"
#EXTINF:-1 tvg-id="news.1" tvg-name="World News" tvg-logo="https://example.com/logo.png" group-title="News",World News HD
http://stream.example.com/news/index.m3u8
#EXTINF:-1 tvg-id="mov.1" group-title="Movies VOD",Big Buck Bunny
https://example.com/movie/bunny.mp4
`;
    const result = parseM3U(sample, 'pl1');
    expect(result.epgUrl).toBe('https://example.com/epg.xml');
    expect(result.channels).toHaveLength(2);
    expect(result.channels[0]).toMatchObject({
      name: 'World News HD',
      group: 'News',
      tvgId: 'news.1',
      logo: 'https://example.com/logo.png',
      contentType: 'live',
      playlistId: 'pl1'
    });
    expect(result.channels[1].contentType).toBe('movie');
  });

  it('handles EXTVLCOPT user-agent', () => {
    const sample = `#EXTM3U
#EXTINF:-1 group-title="Sports",Sports 1
#EXTVLCOPT:http-user-agent=CustomAgent/2.0
https://example.com/sports.m3u8
`;
    const result = parseM3U(sample, 'pl2');
    expect(result.channels[0].userAgent).toBe('CustomAgent/2.0');
  });
});

describe('XMLTV EPG Parser', () => {
  it('parses XMLTV dates with timezone offsets', () => {
    const ms = parseXmltvDate('20261229120000 +0000');
    expect(new Date(ms).toISOString()).toBe('2026-12-29T12:00:00.000Z');
  });

  it('parses programmes and resolves current/next program', () => {
    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<tv>
  <programme start="20261229100000 +0000" stop="20261229110000 +0000" channel="news.1">
    <title>Morning Briefing</title>
    <desc>Top stories of the morning.</desc>
    <category>News</category>
  </programme>
  <programme start="20261229110000 +0000" stop="20261229120000 +0000" channel="news.1">
    <title>Midday Live</title>
  </programme>
</tv>`;
    const now = Date.UTC(2026, 11, 29, 10, 30, 0);
    const epg = parseXmltv(xml, { filterWindow: true, nowMs: now });
    expect(epg['news.1']).toHaveLength(2);

    const { current, next, progressPct } = getCurrentAndNextProgram(epg['news.1'], now);
    expect(current?.title).toBe('Morning Briefing');
    expect(next?.title).toBe('Midday Live');
    expect(progressPct).toBe(50);
  });
});
