import React, { useMemo, useRef, useState } from 'react';
import { AppWindow, Film, Mic, MicOff, Music2, Newspaper, Radio, Search, Trophy, Tv, X } from 'lucide-react';
import type { KpTheme } from '../themes';
import type { FootballMatch, IptvChannel, MediaTrack, NewsArticle, RadioStation } from '../types';
import type { LauncherTarget, PinnedTvApp } from './TvLauncherHome';
import { rgbToRgba, themeHairline, tvCardStyle, tvPanelStyle } from './TvMediaVisuals';

interface SpeechRecognitionInstance {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionInstance;

export const TvSpotlightSearch: React.FC<{
  theme: KpTheme;
  channels: IptvChannel[];
  radios: RadioStation[];
  tracks: MediaTrack[];
  videos?: MediaTrack[];
  matches: FootballMatch[];
  headlines: NewsArticle[];
  apps: PinnedTvApp[];
  onClose: () => void;
  onPlayChannel: (ch: IptvChannel) => void;
  onPlayRadio: (st: RadioStation) => void;
  onPlayTrack: (t: MediaTrack) => void;
  onPlayVideo?: (v: MediaTrack) => void;
  onLaunchApp: (a: PinnedTvApp) => void;
  onNavigate: (target: LauncherTarget) => void;
}> = ({
  theme,
  channels,
  radios,
  tracks,
  videos = [],
  matches,
  headlines,
  apps,
  onClose,
  onPlayChannel,
  onPlayRadio,
  onPlayTrack,
  onPlayVideo,
  onLaunchApp,
  onNavigate,
}) => {
  const [query, setQuery] = useState('');
  const [listening, setListening] = useState(false);
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const q = query.trim().toLowerCase();

  const speechSupported = useMemo(() => {
    if (typeof window === 'undefined') return false;
    const w = window as unknown as {
      SpeechRecognition?: SpeechRecognitionCtor;
      webkitSpeechRecognition?: SpeechRecognitionCtor;
    };
    return Boolean(w.SpeechRecognition || w.webkitSpeechRecognition);
  }, []);

  const toggleVoiceSearch = () => {
    if (listening) {
      recognitionRef.current?.stop();
      setListening(false);
      return;
    }
    const w = window as unknown as {
      SpeechRecognition?: SpeechRecognitionCtor;
      webkitSpeechRecognition?: SpeechRecognitionCtor;
    };
    const Ctor = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!Ctor) return;
    try {
      const rec = new Ctor();
      rec.lang = 'pt-BR';
      rec.interimResults = false;
      rec.maxAlternatives = 1;
      rec.onresult = (ev) => {
        const spoken = ev.results?.[0]?.[0]?.transcript?.trim();
        if (spoken) setQuery(spoken);
      };
      rec.onerror = () => setListening(false);
      rec.onend = () => setListening(false);
      recognitionRef.current = rec;
      setListening(true);
      rec.start();
    } catch {
      setListening(false);
    }
  };

  const matchedChannels = useMemo(
    () => (q ? channels.filter((c) => c.name.toLowerCase().includes(q) || c.group.toLowerCase().includes(q)).slice(0, 6) : channels.slice(0, 4)),
    [channels, q]
  );
  const matchedRadios = useMemo(
    () => (q ? radios.filter((r) => r.name.toLowerCase().includes(q)).slice(0, 5) : radios.slice(0, 3)),
    [radios, q]
  );
  const matchedTracks = useMemo(
    () => (q ? tracks.filter((t) => t.title.toLowerCase().includes(q) || t.artist.toLowerCase().includes(q)).slice(0, 5) : tracks.slice(0, 3)),
    [tracks, q]
  );
  const matchedVideos = useMemo(
    () => (q ? videos.filter((v) => v.title.toLowerCase().includes(q)).slice(0, 4) : videos.slice(0, 2)),
    [videos, q]
  );
  const matchedApps = useMemo(
    () => (q ? apps.filter((a) => a.name.toLowerCase().includes(q) || a.category.toLowerCase().includes(q)).slice(0, 5) : apps.slice(0, 4)),
    [apps, q]
  );
  const matchedMatches = useMemo(
    () => (q ? matches.filter((m) => `${m.home} ${m.away} ${m.league}`.toLowerCase().includes(q)).slice(0, 4) : []),
    [matches, q]
  );
  const matchedNews = useMemo(
    () => (q ? headlines.filter((h) => h.title.toLowerCase().includes(q)).slice(0, 4) : []),
    [headlines, q]
  );

  const hasAny =
    matchedChannels.length +
      matchedRadios.length +
      matchedTracks.length +
      matchedVideos.length +
      matchedApps.length +
      matchedMatches.length +
      matchedNews.length >
    0;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-start justify-center pt-16 px-6"
      onClick={onClose}
    >
      <div
        className="w-full max-w-3xl rounded-3xl overflow-hidden shadow-2xl flex flex-col max-h-[78vh]"
        style={tvPanelStyle(theme, true)}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className="px-6 py-4 flex items-center gap-3.5 border-b"
          style={{ borderColor: themeHairline(theme, true) }}
        >
          <Search className="w-5 h-5 shrink-0" style={{ color: theme.accent }} />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={
              listening
                ? 'Ouvindo comando de voz na TV...'
                : 'Buscar canais IPTV, rádios, músicas, vídeos, jogos ou apps da TV...'
            }
            className="flex-1 bg-transparent text-base outline-none"
            style={{ color: theme.text }}
            autoFocus
          />
          {speechSupported && (
            <button
              type="button"
              onClick={toggleVoiceSearch}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-colors shrink-0"
              style={{
                backgroundColor: listening ? theme.accent : rgbToRgba(theme.accent, 0.14),
                color: listening ? (theme.isLight ? '#ffffff' : '#080a0c') : theme.accent,
              }}
              title="Busca por voz (microfone do controle)"
            >
              {listening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
              {listening ? 'Ouvindo...' : 'Voz'}
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-white/10"
            style={{ color: theme.muted }}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {!hasAny && (
            <div className="py-10 text-center text-sm" style={{ color: theme.muted }}>
              Nenhum resultado encontrado para “{query}”.
            </div>
          )}

          {matchedChannels.length > 0 && (
            <div className="space-y-2">
              <div className="text-xs font-semibold flex items-center gap-1.5" style={{ color: theme.muted }}>
                <Tv className="w-3.5 h-3.5" style={{ color: theme.accent }} />
                Canais IPTV
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {matchedChannels.map((ch, i) => (
                  <button
                    key={`${ch.name}-${i}`}
                    type="button"
                    onClick={() => {
                      onPlayChannel(ch);
                      onClose();
                    }}
                    className="px-3.5 py-2.5 rounded-xl text-left text-sm font-semibold truncate focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                    style={tvCardStyle(theme, false)}
                  >
                    {ch.name}
                  </button>
                ))}
              </div>
            </div>
          )}

          {matchedApps.length > 0 && (
            <div className="space-y-2">
              <div className="text-xs font-semibold flex items-center gap-1.5" style={{ color: theme.muted }}>
                <AppWindow className="w-3.5 h-3.5" style={{ color: theme.accent }} />
                Aplicativos da TV
              </div>
              <div className="flex flex-wrap gap-2">
                {matchedApps.map((app) => (
                  <button
                    key={app.id}
                    type="button"
                    onClick={() => {
                      onLaunchApp(app);
                      onClose();
                    }}
                    className="px-3.5 py-2 rounded-xl text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                    style={tvCardStyle(theme, false)}
                  >
                    {app.name}
                  </button>
                ))}
              </div>
            </div>
          )}

          {matchedRadios.length > 0 && (
            <div className="space-y-2">
              <div className="text-xs font-semibold flex items-center gap-1.5" style={{ color: theme.muted }}>
                <Radio className="w-3.5 h-3.5" style={{ color: theme.accent }} />
                Rádios Online
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {matchedRadios.map((r) => (
                  <button
                    key={r.uuid}
                    type="button"
                    onClick={() => {
                      onPlayRadio(r);
                      onClose();
                    }}
                    className="px-3.5 py-2.5 rounded-xl text-left text-sm font-semibold truncate focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                    style={tvCardStyle(theme, false)}
                  >
                    {r.name}
                  </button>
                ))}
              </div>
            </div>
          )}

          {matchedVideos.length > 0 && onPlayVideo && (
            <div className="space-y-2">
              <div className="text-xs font-semibold flex items-center gap-1.5" style={{ color: theme.muted }}>
                <Film className="w-3.5 h-3.5" style={{ color: theme.accent }} />
                Vídeos Locais
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {matchedVideos.map((v) => (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => {
                      onPlayVideo(v);
                      onClose();
                    }}
                    className="px-3.5 py-2.5 rounded-xl text-left text-sm font-semibold truncate focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                    style={tvCardStyle(theme, false)}
                  >
                    {v.title}
                  </button>
                ))}
              </div>
            </div>
          )}

          {matchedTracks.length > 0 && (
            <div className="space-y-2">
              <div className="text-xs font-semibold flex items-center gap-1.5" style={{ color: theme.muted }}>
                <Music2 className="w-3.5 h-3.5" style={{ color: theme.accent }} />
                Músicas
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {matchedTracks.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => {
                      onPlayTrack(t);
                      onClose();
                    }}
                    className="px-3.5 py-2.5 rounded-xl text-left text-sm font-semibold truncate focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                    style={tvCardStyle(theme, false)}
                  >
                    {t.title} · <span style={{ color: theme.muted }}>{t.artist}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {matchedMatches.length > 0 && (
            <div className="space-y-2">
              <div className="text-xs font-semibold flex items-center gap-1.5" style={{ color: theme.muted }}>
                <Trophy className="w-3.5 h-3.5" style={{ color: theme.accent }} />
                Placar da Bola
              </div>
              <div className="space-y-2">
                {matchedMatches.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => {
                      onNavigate('sports');
                      onClose();
                    }}
                    className="w-full px-3.5 py-2.5 rounded-xl text-left text-sm font-semibold flex justify-between"
                    style={tvCardStyle(theme, false)}
                  >
                    <span>
                      {m.home} {m.score} {m.away}
                    </span>
                    <span className="text-xs" style={{ color: theme.muted }}>
                      {m.league}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {matchedNews.length > 0 && (
            <div className="space-y-2">
              <div className="text-xs font-semibold flex items-center gap-1.5" style={{ color: theme.muted }}>
                <Newspaper className="w-3.5 h-3.5" style={{ color: theme.accent }} />
                Notícias
              </div>
              <div className="space-y-2">
                {matchedNews.map((n) => (
                  <button
                    key={n.id}
                    type="button"
                    onClick={() => {
                      onNavigate('news');
                      onClose();
                    }}
                    className="w-full px-3.5 py-2.5 rounded-xl text-left text-sm font-semibold truncate"
                    style={tvCardStyle(theme, false)}
                  >
                    {n.title}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
