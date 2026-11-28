import React, { useCallback, useEffect, useState } from 'react';
import { Newspaper, Play, RefreshCw } from 'lucide-react';
import type { KpTheme } from '../themes';
import type { NewsArticle, NewsCategoryKey } from '../types';
import { rgbToRgba, themeHairline, tvCardStyle, tvPanelStyle } from './TvMediaVisuals';

const NEWS_CATS: Array<{ key: NewsCategoryKey; label: string }> = [
  { key: 'all', label: 'Destaques' },
  { key: 'breaking', label: 'Últimas' },
  { key: 'world', label: 'Mundo' },
  { key: 'sports', label: 'Esportes' },
  { key: 'entertainment', label: 'Entretenimento' },
  { key: 'crime', label: 'Segurança' },
];

function formatNewsDate(raw?: string): string {
  if (!raw) return 'Hoje';
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return raw.slice(0, 16);
  return d.toLocaleString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export const TvNewsView: React.FC<{
  theme: KpTheme;
  onPlayVideo?: (title: string, url: string, subtitle?: string) => void;
}> = ({ theme, onPlayVideo }) => {
  const [category, setCategory] = useState<NewsCategoryKey>('all');
  const [articles, setArticles] = useState<NewsArticle[]>([]);
  const [selected, setSelected] = useState<NewsArticle | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchNews = useCallback(async (cat: NewsCategoryKey, force = false) => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(
        `/api/news?category=${encodeURIComponent(cat)}${force ? '&refresh=1' : ''}`
      );
      const data = (await res.json()) as { articles?: NewsArticle[]; error?: string };
      const list = Array.isArray(data.articles) ? data.articles : [];
      setArticles(list);
      setSelected((prev) => {
        if (prev && list.some((a) => a.id === prev.id)) return prev;
        return list[0] ?? null;
      });
    } catch {
      setError('Não foi possível carregar o feed de notícias agora.');
      setArticles([]);
      setSelected(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchNews(category, false);
  }, [category, fetchNews]);

  return (
    <div className="h-full flex flex-col gap-5 min-h-0">
      {/* Category tabs & refresh */}
      <div className="flex flex-wrap items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {NEWS_CATS.map((cat) => {
            const active = category === cat.key;
            return (
              <button
                key={cat.key}
                type="button"
                onClick={() => setCategory(cat.key)}
                className="px-4 py-2 rounded-lg text-sm font-semibold transition-colors whitespace-nowrap shrink-0"
                style={{
                  backgroundColor: active ? theme.accent : theme.panel,
                  color: active ? (theme.isLight ? '#ffffff' : '#080a0c') : theme.text,
                  border: active ? `1px solid ${theme.accent}` : `1px solid ${themeHairline(theme)}`,
                }}
              >
                {cat.label}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => void fetchNews(category, true)}
          className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold whitespace-nowrap shrink-0 transition-colors"
          style={{
            backgroundColor: theme.panel,
            color: theme.text,
            border: `1px solid ${themeHairline(theme)}`,
          }}
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          Atualizar
        </button>
      </div>

      {/* 2-Column TV Newsroom */}
      <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Headlines list */}
        <div
          className="lg:col-span-5 rounded-2xl p-4 flex flex-col min-h-0 overflow-hidden"
          style={tvPanelStyle(theme)}
        >
          <div className="flex items-center justify-between pb-3 mb-3 border-b" style={{ borderColor: themeHairline(theme) }}>
            <span className="text-sm font-semibold">Manchetes do Dia</span>
            <span className="text-xs tabular-nums" style={{ color: theme.muted }}>
              {articles.length} matérias
            </span>
          </div>

          {loading ? (
            <div className="flex-1 flex items-center justify-center text-sm" style={{ color: theme.muted }}>
              Carregando notícias em português...
            </div>
          ) : error ? (
            <div className="flex-1 flex items-center justify-center text-sm text-center px-4" style={{ color: theme.muted }}>
              {error}
            </div>
          ) : articles.length === 0 ? (
            <div className="flex-1 flex items-center justify-center text-sm" style={{ color: theme.muted }}>
              Nenhuma matéria disponível nesta editoria.
            </div>
          ) : (
            <div className="flex-1 overflow-y-auto space-y-2.5 pr-1">
              {articles.map((art) => {
                const isSelected = selected?.id === art.id;
                return (
                  <button
                    key={art.id}
                    type="button"
                    onClick={() => setSelected(art)}
                    className="w-full text-left p-3.5 rounded-xl transition-all flex gap-3.5 items-start"
                    style={tvCardStyle(theme, isSelected)}
                  >
                    {art.imageUrl ? (
                      <img
                        src={art.imageUrl}
                        alt=""
                        referrerPolicy="no-referrer"
                        className="w-20 h-14 rounded-lg object-cover shrink-0 bg-black/30"
                      />
                    ) : (
                      <div
                        className="w-20 h-14 rounded-lg shrink-0 flex items-center justify-center"
                        style={{ backgroundColor: theme.elevated }}
                      >
                        <Newspaper className="w-5 h-5" style={{ color: theme.muted }} />
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-semibold leading-snug line-clamp-2">
                        {art.title}
                      </div>
                      <div className="mt-1.5 text-xs flex items-center gap-1.5 truncate" style={{ color: theme.muted }}>
                        <span className="font-medium truncate">{art.source}</span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums shrink-0">{formatNewsDate(art.pubDate)}</span>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Full TV Article Reader */}
        <div
          className="lg:col-span-7 rounded-2xl p-6 flex flex-col min-h-0 overflow-y-auto"
          style={tvPanelStyle(theme)}
        >
          {selected ? (
            <div className="flex flex-col gap-5">
              {selected.imageUrl && (
                <div
                  className="relative w-full aspect-[16/8] rounded-xl overflow-hidden shrink-0"
                  style={{ border: `1px solid ${themeHairline(theme)}` }}
                >
                  <img
                    src={selected.imageUrl}
                    alt={selected.title}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent" />
                  <div className="absolute bottom-3 left-4 right-4 flex items-center justify-between text-xs text-zinc-200">
                    <span className="font-semibold">{selected.categoryLabel || 'Notícias'}</span>
                    <span className="tabular-nums">{formatNewsDate(selected.pubDate)}</span>
                  </div>
                </div>
              )}

              <div>
                <div className="text-xs font-semibold mb-2 flex items-center gap-2" style={{ color: theme.accent }}>
                  <span>{selected.source}</span>
                  <span aria-hidden="true" style={{ color: theme.dim }}>·</span>
                  <span style={{ color: theme.muted }}>{selected.categoryLabel || 'Brasil'}</span>
                  <span aria-hidden="true" style={{ color: theme.dim }}>·</span>
                  <span className="tabular-nums" style={{ color: theme.muted }}>
                    {formatNewsDate(selected.pubDate)}
                  </span>
                </div>

                <h2 className="text-2xl font-bold leading-tight tracking-tight">
                  {selected.title}
                </h2>
              </div>

              {selected.description && (
                <p className="text-base leading-relaxed font-medium" style={{ color: theme.text }}>
                  {selected.description}
                </p>
              )}

              {selected.content && selected.content !== selected.description && (
                <div
                  className="text-sm leading-7 whitespace-pre-line pt-4 border-t"
                  style={{ color: theme.muted, borderColor: themeHairline(theme) }}
                >
                  {selected.content}
                </div>
              )}

              {selected.videoUrl && onPlayVideo && (
                <div className="pt-2">
                  <button
                    type="button"
                    onClick={() => onPlayVideo(selected.title, selected.videoUrl!, selected.source)}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-bold whitespace-nowrap"
                    style={{
                      backgroundColor: theme.accent,
                      color: theme.isLight ? '#ffffff' : '#080a0c',
                    }}
                  >
                    <Play className="w-4 h-4 fill-current" />
                    Assistir reportagem na TV
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-center p-8">
              <div
                className="w-14 h-14 rounded-2xl flex items-center justify-center mb-4"
                style={{ backgroundColor: rgbToRgba(theme.accent, 0.14) }}
              >
                <Newspaper className="w-7 h-7" style={{ color: theme.accent }} />
              </div>
              <div className="text-lg font-bold">Leitor de Notícias para TV</div>
              <p className="text-sm mt-1 max-w-sm" style={{ color: theme.muted }}>
                Selecione uma manchete à esquerda para ler a matéria completa em tela grande.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
