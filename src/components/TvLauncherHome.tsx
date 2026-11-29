import React, { useEffect, useMemo, useState } from 'react';
import {
  AirVent,
  Check,
  Download,
  Fan,
  Grid2x2,
  History,
  Lightbulb,
  Music2,
  Pause,
  Play,
  Plug,
  Power,
  PowerOff,
  QrCode,
  Radio,
  RefreshCw,
  SlidersHorizontal,
  Thermometer,
  Trophy,
  Tv,
  X,
  Zap,
} from 'lucide-react';
import type { KpTheme } from '../themes';
import type {
  FootballMatch,
  IptvChannel,
  MediaTrack,
  NewsArticle,
  RadioStation,
  RecentMediaItem,
  SmartDevice,
  AppUpdateStatus,
  WeatherData,
} from '../types';
import { describeWeatherCode } from '../utils/weather';
import { formatTemperature, type FlixLauncherConfig } from '../flixSettings';
import { rgbToRgba, themeHairline, tvCardStyle } from './TvMediaVisuals';

export type LauncherTarget =
  | 'iptv'
  | 'iptv-live'
  | 'iptv-movies'
  | 'iptv-series'
  | 'movies'
  | 'series'
  | 'radio'
  | 'music'
  | 'videos'
  | 'sports'
  | 'news'
  | 'weather'
  | 'storage'
  | 'smarthome'
  | 'apps'
  | 'settings';

export interface PinnedTvApp {
  id: string;
  name: string;
  category: string;
  packageName: string;
  accentHex: string;
  pinned: boolean;
}

const LIGHTING_CATS = new Set(['dj', 'dd', 'fwd', 'xdd', 'dc']);
const POWER_CATS = new Set(['cz', 'pc', 'kg', 'tdq']);
const CLIMATE_CATS = new Set(['kt', 'wk', 'fs', 'cl']);
const SENSOR_CATS = new Set(['wsdcg', 'pir', 'mcs', 'ywbj', 'sp']);

function getSmartIcon(category: string) {
  const c = category.toLowerCase();
  if (LIGHTING_CATS.has(c)) return Lightbulb;
  if (POWER_CATS.has(c)) return Plug;
  if (c === 'kt' || c === 'wk') return AirVent;
  if (c === 'fs') return Fan;
  if (c === 'wnykq') return Tv;
  if (SENSOR_CATS.has(c)) return Thermometer;
  return Zap;
}

interface TvLauncherHomeProps {
  theme: KpTheme;
  flixConfig: FlixLauncherConfig;
  weatherData: WeatherData | null;
  matches: FootballMatch[];
  headlines: NewsArticle[];
  favoriteTeam: string;
  quickChannels: IptvChannel[];
  quickRadios: RadioStation[];
  pinnedApps: PinnedTvApp[];
  recentHistory: RecentMediaItem[];
  activeTrack: MediaTrack | null;
  activeRadio: RadioStation | null;
  isAudioPlaying: boolean;
  launcherModeActive: boolean;
  smartDevices: SmartDevice[];
  smartBusyId: string;
  smartRefreshing: boolean;
  homeSmartPins: string[];
  homeSmartCustomized: boolean;
  updateStatus: AppUpdateStatus | null;
  onToggleSmartDevice: (dev: SmartDevice) => void;
  onBulkSmartOff: () => void;
  onRefreshSmartDevices: () => void;
  onToggleHomeSmartPin: (deviceId: string) => void;
  onOpenUpdates: () => void;
  onUpdateFlixConfig: (patch: Partial<FlixLauncherConfig>) => void;
  onOpenProfiles: () => void;
  onOpenSceneryMode: () => void;
  onNavigate: (target: LauncherTarget, hint?: string) => void;
  onOpenMatch: (match: FootballMatch) => void;
  onSelectFavoriteTeam: (team: string) => void;
  onPlayChannel: (ch: IptvChannel) => void;
  onPlayRadio: (st: RadioStation) => void;
  onResumeRecent: (item: RecentMediaItem) => void;
  onClearRecent: () => void;
  onToggleAudioPlay: () => void;
  onTogglePinApp: (id: string) => void;
  onLaunchTvApp: (app: PinnedTvApp) => void;
  onOpenDefaultSetup: () => void;
}

export const TvLauncherHome: React.FC<TvLauncherHomeProps> = ({
  theme,
  flixConfig,
  weatherData,
  matches,
  quickChannels,
  quickRadios,
  pinnedApps,
  recentHistory,
  activeTrack,
  activeRadio,
  isAudioPlaying,
  smartDevices,
  smartBusyId,
  smartRefreshing,
  homeSmartPins,
  homeSmartCustomized,
  updateStatus,
  onToggleSmartDevice,
  onBulkSmartOff,
  onRefreshSmartDevices,
  onToggleHomeSmartPin,
  onOpenUpdates,
  onNavigate,
  onResumeRecent,
  onToggleAudioPlay,
}) => {
  const [now, setNow] = useState(() => new Date());
  const [pickerOpen, setPickerOpen] = useState(false);

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 10_000);
    return () => window.clearInterval(id);
  }, []);

  const clockLabel = now.toLocaleTimeString('pt-BR', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: flixConfig.clockFormat === '12',
  });

  const dateLabel = now.toLocaleDateString('pt-BR', {
    weekday: 'long',
    day: '2-digit',
    month: 'long',
  });

  const weatherText = useMemo(() => {
    if (!weatherData) return '';
    const desc = describeWeatherCode(
      weatherData.current.weatherCode,
      weatherData.current.isDay
    ).label;
    const temp = formatTemperature(weatherData.current.temp, flixConfig.tempUnit);
    return `${temp} · ${desc} · ${weatherData.location.name}`;
  }, [weatherData, flixConfig.tempUnit]);

  // Visible ON/OFF buttons on Home:
  // If user customized pins, show exact pinned list; otherwise show up to 4 connected devices automatically.
  const homeSmartDevices = useMemo(() => {
    if (smartDevices.length === 0) return [];
    if (homeSmartCustomized) {
      const pinSet = new Set(homeSmartPins);
      return smartDevices.filter((d) => pinSet.has(d.id));
    }
    return smartDevices.slice(0, 4);
  }, [smartDevices, homeSmartPins, homeSmartCustomized]);

  const anyHomeSmartOn = homeSmartDevices.some((d) => d.isOn);
  const liveMatchesCount = matches.filter((m) => m.state === 'in').length;
  const activeAppsCount = pinnedApps.filter((a) => a.pinned).length;
  const smartOnCount = smartDevices.filter((d) => d.isOn).length;

  const primaryActions: Array<{
    id: string;
    label: string;
    meta: string;
    icon: React.FC<{ className?: string; style?: React.CSSProperties }>;
    target: LauncherTarget;
  }> = [
    {
      id: 'iptv',
      label: 'TV ao Vivo',
      meta: quickChannels.length > 0 ? `${quickChannels.length} canais` : 'Canais e filmes',
      icon: Tv,
      target: 'iptv-live',
    },
    {
      id: 'radio',
      label: 'Rádio Online',
      meta: quickRadios.length > 0 ? `${quickRadios.length} estações` : 'Brasil e mundo',
      icon: Radio,
      target: 'radio',
    },
    {
      id: 'music',
      label: 'Músicas',
      meta: 'Biblioteca local e USB',
      icon: Music2,
      target: 'music',
    },
    {
      id: 'sports',
      label: 'Esportes',
      meta: liveMatchesCount > 0 ? `${liveMatchesCount} jogos ao vivo` : 'Placar da rodada',
      icon: Trophy,
      target: 'sports',
    },
    {
      id: 'smarthome',
      label: 'Casa Smart',
      meta:
        smartDevices.length > 0
          ? `${smartOnCount} de ${smartDevices.length} ligados`
          : 'Conectar via QR Code',
      icon: Lightbulb,
      target: 'smarthome',
    },
    {
      id: 'apps',
      label: 'Apps da TV',
      meta: `${activeAppsCount} atalhos`,
      icon: Grid2x2,
      target: 'apps',
    },
  ];

  const hasNowPlaying = Boolean(activeTrack || activeRadio);

  return (
    <div className="h-full overflow-y-auto no-scrollbar pr-1">
      <div className="max-w-6xl mx-auto pb-10 space-y-8">
        {/* 1. MINIMAL HEADER STRIP: Clock + Quiet Date/Weather + Contextual Action */}
        <section className="flex flex-wrap items-end justify-between gap-6 pt-1 pb-2 border-b" style={{ borderColor: themeHairline(theme) }}>
          <div className="space-y-1">
            <div className="text-4xl sm:text-5xl font-bold tracking-tight tabular-nums leading-none">
              {clockLabel}
            </div>
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-sm" style={{ color: theme.muted }}>
              <span className="capitalize">{dateLabel}</span>
              {weatherText && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">{weatherText}</span>
                </>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {updateStatus?.updateAvailable && (
              <button
                type="button"
                data-tv-focusable="true"
                onClick={onOpenUpdates}
                className="tv-focus-btn inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold whitespace-nowrap shrink-0"
                style={{
                  backgroundColor: theme.accent,
                  color: theme.isLight ? '#ffffff' : '#080a0c',
                }}
              >
                <Download className="w-4 h-4" />
                Atualizar para v{updateStatus.latestVersion}
              </button>
            )}

            {hasNowPlaying && (
              <button
                type="button"
                data-tv-focusable="true"
                onClick={onToggleAudioPlay}
                className="tv-focus-btn inline-flex items-center gap-2.5 px-4 py-2.5 rounded-xl text-sm font-medium whitespace-nowrap shrink-0"
                style={tvCardStyle(theme, false)}
              >
                {isAudioPlaying ? (
                  <Pause className="w-4 h-4 shrink-0" style={{ color: theme.accent }} />
                ) : (
                  <Play className="w-4 h-4 shrink-0" style={{ color: theme.accent }} />
                )}
                <span className="max-w-[200px] truncate">
                  {activeRadio ? activeRadio.name : activeTrack?.title}
                </span>
              </button>
            )}
          </div>
        </section>

        {/* 2. PRIMARY 6-BUTTON D-PAD NAVIGATION GRID */}
        <section className="space-y-3" aria-label="Acesso rápido">
          <h2 className="text-sm font-semibold" style={{ color: theme.muted }}>
            Acesso rápido
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
            {primaryActions.map((item, idx) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  data-tv-focusable="true"
                  data-tv-autofocus={idx === 0 ? 'true' : undefined}
                  onClick={() => onNavigate(item.target)}
                  className="tv-focus-btn text-left p-5 rounded-2xl flex items-center gap-4 min-h-[92px]"
                  style={tvCardStyle(theme, false)}
                >
                  <div
                    className="w-12 h-12 rounded-xl flex items-center justify-center shrink-0"
                    style={{ backgroundColor: rgbToRgba(theme.accent, 0.14) }}
                  >
                    <Icon className="w-6 h-6" style={{ color: theme.accent }} />
                  </div>
                  <div className="min-w-0">
                    <div className="text-base font-bold truncate" style={{ color: theme.text }}>
                      {item.label}
                    </div>
                    <div className="text-xs mt-0.5 truncate" style={{ color: theme.muted }}>
                      {item.meta}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* 3. CONFIGURABLE ON/OFF SMART DEVICE BUTTONS ON HOME */}
        <section className="space-y-3.5" aria-label="Botões de controle rápido">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-sm">
              <h2 className="font-semibold" style={{ color: theme.muted }}>
                Controle rápido (Liga / Desliga)
              </h2>
              {smartDevices.length > 0 && (
                <>
                  <span aria-hidden="true" style={{ color: theme.muted }}>·</span>
                  <span className="tabular-nums text-xs" style={{ color: theme.muted }}>
                    {homeSmartDevices.length} na inicial
                  </span>
                </>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {anyHomeSmartOn && (
                <button
                  type="button"
                  data-tv-focusable="true"
                  onClick={onBulkSmartOff}
                  className="tv-focus-btn inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0"
                  style={tvCardStyle(theme, false)}
                >
                  <PowerOff className="w-3.5 h-3.5 text-red-400" />
                  Desligar tudo
                </button>
              )}

              {smartDevices.length > 0 && (
                <button
                  type="button"
                  data-tv-focusable="true"
                  onClick={() => setPickerOpen((v) => !v)}
                  className="tv-focus-btn inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0"
                  style={{
                    ...tvCardStyle(theme, pickerOpen),
                    borderColor: pickerOpen ? theme.accent : undefined,
                  }}
                >
                  {pickerOpen ? (
                    <X className="w-3.5 h-3.5" />
                  ) : (
                    <SlidersHorizontal className="w-3.5 h-3.5" style={{ color: theme.accent }} />
                  )}
                  {pickerOpen ? 'Concluir' : 'Escolher botões'}
                </button>
              )}

              <button
                type="button"
                data-tv-focusable="true"
                disabled={smartRefreshing}
                onClick={onRefreshSmartDevices}
                className="tv-focus-btn inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 disabled:opacity-50"
                style={tvCardStyle(theme, false)}
              >
                <RefreshCw className={`w-3.5 h-3.5 ${smartRefreshing ? 'animate-spin' : ''}`} />
                Atualizar
              </button>
            </div>
          </div>

          {/* Inline D-Pad Selector to choose which Smart Devices appear as ON/OFF buttons on Home */}
          {pickerOpen && smartDevices.length > 0 && (
            <div
              className="p-5 rounded-2xl space-y-3"
              style={{
                backgroundColor: theme.elevated,
                border: `1px solid ${themeHairline(theme, true)}`,
              }}
            >
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-semibold">
                  Selecione quais dispositivos ficam com botão Liga / Desliga na tela inicial
                </p>
                <span className="text-xs tabular-nums" style={{ color: theme.muted }}>
                  {homeSmartDevices.length} selecionados
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                {smartDevices.map((dev) => {
                  const isPinned = homeSmartCustomized
                    ? homeSmartPins.includes(dev.id)
                    : homeSmartDevices.some((d) => d.id === dev.id);
                  return (
                    <button
                      key={dev.id}
                      type="button"
                      data-tv-focusable="true"
                      onClick={() => onToggleHomeSmartPin(dev.id)}
                      className="tv-focus-btn px-4 py-3 rounded-xl flex items-center justify-between gap-3 text-left"
                      style={{
                        backgroundColor: isPinned
                          ? rgbToRgba(theme.accent, 0.14)
                          : theme.panel,
                        border: `1px solid ${isPinned ? theme.accent : themeHairline(theme)}`,
                      }}
                    >
                      <div className="min-w-0">
                        <div className="text-sm font-semibold truncate">{dev.name}</div>
                        <div className="text-xs truncate" style={{ color: theme.muted }}>
                          {dev.categoryLabel}
                        </div>
                      </div>
                      <span
                        className="w-6 h-6 rounded-md flex items-center justify-center shrink-0"
                        style={{
                          backgroundColor: isPinned
                            ? theme.accent
                            : rgbToRgba(theme.text, 0.1),
                          color: isPinned
                            ? theme.isLight
                              ? '#ffffff'
                              : '#080a0c'
                            : theme.muted,
                        }}
                      >
                        {isPinned && <Check className="w-4 h-4" />}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Smart ON/OFF Toggle Grid or Empty State */}
          {smartDevices.length === 0 ? (
            <div
              className="p-6 rounded-2xl flex flex-wrap items-center justify-between gap-4"
              style={tvCardStyle(theme, false)}
            >
              <div className="space-y-1 max-w-xl">
                <div className="text-base font-bold">
                  Coloque botões de ligar e desligar direto na tela inicial
                </div>
                <p className="text-sm" style={{ color: theme.muted }}>
                  Conecte sua conta Smart Life por QR Code ou identifique dispositivos Tuya na rede Wi-Fi para acionar lâmpadas, tomadas e interruptores com um toque.
                </p>
              </div>
              <button
                type="button"
                data-tv-focusable="true"
                onClick={() => onNavigate('smarthome')}
                className="tv-focus-btn inline-flex items-center gap-2 px-5 py-3 rounded-xl text-sm font-bold whitespace-nowrap shrink-0"
                style={{
                  backgroundColor: theme.accent,
                  color: theme.isLight ? '#ffffff' : '#080a0c',
                }}
              >
                <QrCode className="w-4 h-4" />
                Conectar Smart Life (QR)
              </button>
            </div>
          ) : homeSmartDevices.length === 0 ? (
            <div
              className="p-5 rounded-2xl flex flex-wrap items-center justify-between gap-4"
              style={tvCardStyle(theme, false)}
            >
              <p className="text-sm" style={{ color: theme.muted }}>
                Nenhum botão selecionado para a tela inicial. Clique em Escolher botões para fixar seus dispositivos favoritos.
              </p>
              <button
                type="button"
                data-tv-focusable="true"
                onClick={() => setPickerOpen(true)}
                className="tv-focus-btn inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold whitespace-nowrap shrink-0"
                style={{
                  backgroundColor: theme.accent,
                  color: theme.isLight ? '#ffffff' : '#080a0c',
                }}
              >
                <SlidersHorizontal className="w-4 h-4" />
                Escolher botões
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {homeSmartDevices.map((dev) => {
                const Icon = getSmartIcon(dev.category);
                const isBusy = smartBusyId === dev.id;
                const isOn = dev.isOn;
                return (
                  <button
                    key={dev.id}
                    type="button"
                    data-tv-focusable="true"
                    disabled={isBusy || !dev.online}
                    onClick={() => onToggleSmartDevice(dev)}
                    className="tv-focus-btn text-left p-5 rounded-2xl flex flex-col justify-between gap-4 min-h-[126px] disabled:opacity-50"
                    style={{
                      backgroundColor: isOn
                        ? rgbToRgba(theme.accent, 0.14)
                        : theme.panel,
                      border: `1px solid ${
                        isOn ? theme.accent : themeHairline(theme, true)
                      }`,
                    }}
                    aria-pressed={isOn}
                  >
                    <div className="flex items-start justify-between gap-3 w-full">
                      <div
                        className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
                        style={{
                          backgroundColor: isOn
                            ? theme.accent
                            : rgbToRgba(theme.text, 0.08),
                          color: isOn
                            ? theme.isLight
                              ? '#ffffff'
                              : '#080a0c'
                            : theme.muted,
                        }}
                      >
                        <Icon className="w-5 h-5" />
                      </div>

                      <span
                        className="inline-flex items-center gap-1.5 text-xs font-bold tracking-wide"
                        style={{
                          color: !dev.online
                            ? '#f87171'
                            : isOn
                            ? theme.accent
                            : theme.muted,
                        }}
                      >
                        {isBusy ? (
                          <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Power className="w-3.5 h-3.5" />
                        )}
                        {!dev.online
                          ? 'OFFLINE'
                          : isBusy
                          ? 'ENVIANDO'
                          : isOn
                          ? 'LIGADO'
                          : 'DESLIGADO'}
                      </span>
                    </div>

                    <div className="min-w-0 w-full">
                      <div className="text-base font-bold truncate" style={{ color: theme.text }}>
                        {dev.name}
                      </div>
                      <div className="text-xs mt-0.5 truncate" style={{ color: theme.muted }}>
                        {dev.categoryLabel} · {isOn ? 'Toque para desligar' : 'Toque para ligar'}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </section>

        {/* 4. CONTINUE WATCHING / RECENT (ONLY WHEN USER HAS HISTORY) */}
        {recentHistory.length > 0 && (
          <section className="space-y-3" aria-label="Continuar assistindo">
            <div className="flex items-center gap-2 text-sm font-semibold" style={{ color: theme.muted }}>
              <History className="w-4 h-4" />
              Continuar de onde parou
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
              {recentHistory.slice(0, 4).map((item) => (
                <button
                  key={`${item.kind}-${item.id}`}
                  type="button"
                  data-tv-focusable="true"
                  onClick={() => onResumeRecent(item)}
                  className="tv-focus-btn text-left p-4 rounded-xl flex items-center gap-3 min-h-[72px]"
                  style={tvCardStyle(theme, false)}
                >
                  <div
                    className="w-9 h-9 rounded-lg flex items-center justify-center shrink-0"
                    style={{ backgroundColor: rgbToRgba(theme.accent, 0.14) }}
                  >
                    <Play className="w-4 h-4" style={{ color: theme.accent }} />
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-bold truncate">{item.title}</div>
                    <div className="text-xs truncate" style={{ color: theme.muted }}>
                      {item.subtitle}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
};
