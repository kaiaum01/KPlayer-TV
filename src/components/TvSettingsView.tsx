import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Clock,
  Download,
  EyeOff,
  FileText,
  Film,
  Globe,
  HardDrive,
  Home,
  Image as ImageIcon,
  Lock,
  Maximize2,
  Monitor,
  Palette,
  RefreshCw,
  Search,
  ShieldAlert,
  Sparkles,
  Unlock,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { KP_THEMES, type KpTheme } from '../themes';
import type { AppUpdateStatus, EqPresetName, LanguageCode } from '../types';
import { LANGUAGE_NAMES, TERMS_PAGES } from '../i18n';
import type { FlixLauncherConfig, FlixLookTheme } from '../flixSettings';
import {
  FlixBackupSettingsPanel,
  FlixCatalogSettingsPanel,
  FlixClockWeatherSettingsPanel,
  FlixHomeSettingsPanel,
  FlixWallpaperSettingsPanel,
} from './FlixSettingsPanels';
import {
  SCREENSAVER_TIMEOUT_OPTIONS,
  SCREENSAVER_VIZ_LABELS,
  formatScreensaverTimeout,
} from './ScreensaverOverlay';
import { rgbToRgba, themeHairline, tvCardStyle, tvPanelStyle } from './TvMediaVisuals';

const EQ_PRESETS: EqPresetName[] = [
  'Desativada',
  'Flat',
  'Bass Boost',
  'Rock',
  'Pop',
  'Jazz',
  'Classical',
  'Electronic',
];

const SLEEP_OPTIONS = [0, 15, 30, 60, 90] as const;

type SettingsTab =
  | 'flix-home'
  | 'flix-catalog'
  | 'flix-clock'
  | 'flix-wallpaper'
  | 'flix-backup'
  | 'appearance'
  | 'launcher'
  | 'audio'
  | 'screensaver'
  | 'parental'
  | 'updates'
  | 'terms';

export const TvSettingsView: React.FC<{
  theme: KpTheme;
  themeIdx: number;
  flixConfig: FlixLauncherConfig;
  lang: LanguageCode;
  uiSfxEnabled: boolean;
  eqPreset: EqPresetName;
  sleepMinutes: number;
  screensaverSec: number;
  screensaverViz: number;
  screensaverClock: boolean;
  adultUnlocked: boolean;
  hasParentalPin: boolean;
  launcherModeActive: boolean;
  homeIntentDetected: boolean;
  isFullscreen: boolean;
  onUpdateFlixConfig: (patch: Partial<FlixLauncherConfig>) => void;
  onSelectLookTheme: (look: FlixLookTheme) => void;
  onExportBackup: () => void;
  onImportBackup: (rawJson: string) => void;
  onResetFlixDefaults: () => void;
  onSelectTheme: (idx: number) => void;
  onSelectLang: (lang: LanguageCode) => void;
  onToggleUiSfx: () => void;
  onSetEqPreset: (preset: EqPresetName) => void;
  onSetSleepMinutes: (min: number) => void;
  onSetScreensaverSec: (sec: number) => void;
  onSetScreensaverViz: (viz: number) => void;
  onToggleScreensaverClock: () => void;
  onTestScreensaver: () => void;
  onSetAdultUnlocked: (unlocked: boolean) => void;
  onSetParentalPin: (pin: string) => void;
  onClearParentalPin: () => void;
  onToggleLauncherMode: (enabled: boolean) => void;
  onToggleFullscreen: () => void;
  onOpenDefaultSetup: () => void;
  initialTab?: SettingsTab;
  autoUpdateEnabled?: boolean;
  onToggleAutoUpdate?: (enabled: boolean) => void;
  notify: (msg: string) => void;
}> = ({
  theme,
  themeIdx,
  flixConfig,
  lang,
  uiSfxEnabled,
  eqPreset,
  sleepMinutes,
  screensaverSec,
  screensaverViz,
  screensaverClock,
  adultUnlocked,
  hasParentalPin,
  launcherModeActive,
  homeIntentDetected,
  isFullscreen,
  onUpdateFlixConfig,
  onSelectLookTheme,
  onExportBackup,
  onImportBackup,
  onResetFlixDefaults,
  onSelectTheme,
  onSelectLang,
  onToggleUiSfx,
  onSetEqPreset,
  onSetSleepMinutes,
  onSetScreensaverSec,
  onSetScreensaverViz,
  onToggleScreensaverClock,
  onTestScreensaver,
  onSetAdultUnlocked,
  onSetParentalPin,
  onClearParentalPin,
  onToggleLauncherMode,
  onToggleFullscreen,
  onOpenDefaultSetup,
  initialTab,
  autoUpdateEnabled = true,
  onToggleAutoUpdate,
  notify,
}) => {
  const [tab, setTab] = useState<SettingsTab>(initialTab ?? 'flix-home');
  useEffect(() => {
    if (initialTab) setTab(initialTab);
  }, [initialTab]);
  const [settingsSearch, setSettingsSearch] = useState('');
  const [confirmAdultModal, setConfirmAdultModal] = useState(false);
  const [newPin, setNewPin] = useState('');

  // Android TV Box OTA update state
  const [updateStatus, setUpdateStatus] = useState<AppUpdateStatus | null>(null);
  const [releaseHistory, setReleaseHistory] = useState<
    Array<{ version: string; releasedAt?: string; notes?: string[]; apkUrl?: string }>
  >([]);
  const [checkingUpdate, setCheckingUpdate] = useState(false);
  const [applyingUpdate, setApplyingUpdate] = useState(false);
  const [repoSlug, setRepoSlug] = useState('');

  const checkUpdates = async (force = false) => {
    setCheckingUpdate(true);
    try {
      const [res, histRes] = await Promise.all([
        fetch(`/api/update/check${force ? '?refresh=1' : ''}`),
        fetch('/api/update/history'),
      ]);
      const data = (await res.json()) as AppUpdateStatus;
      setUpdateStatus(data);
      if (data.repository) setRepoSlug(data.repository);
      if (histRes.ok) {
        const hist = (await histRes.json()) as {
          releases?: Array<{ version: string; releasedAt?: string; notes?: string[]; apkUrl?: string }>;
        };
        if (Array.isArray(hist.releases)) setReleaseHistory(hist.releases);
      }
    } catch {
      notify('Não foi possível consultar atualizações.');
    } finally {
      setCheckingUpdate(false);
    }
  };

  useEffect(() => {
    if (tab === 'updates' && !updateStatus) {
      void checkUpdates(false);
    }
  }, [tab, updateStatus]);

  const handleSaveRepo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!repoSlug.trim()) return;
    try {
      const res = await fetch('/api/update/repo', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ repository: repoSlug.trim() }),
      });
      const data = (await res.json()) as { ok?: boolean; status?: AppUpdateStatus; error?: string };
      if (data.ok && data.status) {
        setUpdateStatus(data.status);
        notify('Repositório GitHub salvo e verificado.');
      } else {
        notify(data.error || 'Formato inválido (use usuario/repositorio).');
      }
    } catch {
      notify('Erro ao salvar repositório.');
    }
  };

  const handleApplyUpdate = async (force = false) => {
    setApplyingUpdate(true);
    try {
      const res = await fetch('/api/update/apply', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ force }),
      });
      const data = (await res.json()) as { ok?: boolean; message?: string; error?: string };
      notify(data.message || data.error || 'Sincronização concluída.');
      void checkUpdates(true);
    } catch {
      notify('Erro ao sincronizar atualização.');
    } finally {
      setApplyingUpdate(false);
    }
  };

  const tabs: Array<{ key: SettingsTab; label: string; keywords: string; icon: React.ReactNode }> = [
    {
      key: 'flix-home',
      label: 'Tela Inicial & Ícones',
      keywords: 'tema cinema glass midnight minimal icone circulo squircle banner brilho glow foco animacao apps',
      icon: <Sparkles className="w-4 h-4" />,
    },
    {
      key: 'flix-catalog',
      label: 'Filmes, Séries & Addons',
      keywords: 'filmes series billboard carrossel continuar top 10 genero trailer som backdrop poster nota ocultos addon stremio m3u',
      icon: <Film className="w-4 h-4" />,
    },
    {
      key: 'flix-clock',
      label: 'Relógio & Clima',
      keywords: 'relogio duo fino negrito 12h 24h saudacao data arco solar sol nascer por clima previsao 3 dias celsius fahrenheit',
      icon: <Clock className="w-4 h-4" />,
    },
    {
      key: 'flix-wallpaper',
      label: 'Papel de Parede & Paisagem',
      keywords: 'papel parede paisagem aerea oceano cidade espaco lareira shuffle escurecimento idle ocioso ambiente',
      icon: <ImageIcon className="w-4 h-4" />,
    },
    {
      key: 'flix-backup',
      label: 'Backup & Restaurar',
      keywords: 'backup exportar importar restaurar json configuracoes padrao fabrica',
      icon: <HardDrive className="w-4 h-4" />,
    },
    {
      key: 'launcher',
      label: 'Lançador Padrão',
      keywords: 'home botao boot iniciar sistema padrao tela cheia',
      icon: <Home className="w-4 h-4" />,
    },
    {
      key: 'appearance',
      label: 'Paletas & Idioma',
      keywords: 'paleta cores idioma portugues ingles espanhol',
      icon: <Palette className="w-4 h-4" />,
    },
    {
      key: 'audio',
      label: 'Áudio e Timer',
      keywords: 'equalizador eq som navegacao sleep timer dormir',
      icon: <Volume2 className="w-4 h-4" />,
    },
    {
      key: 'screensaver',
      label: 'Visualizador Áudio',
      keywords: 'visualizador musica screensaver',
      icon: <Monitor className="w-4 h-4" />,
    },
    {
      key: 'parental',
      label: 'Controle Parental',
      keywords: 'pin senha bloqueio adulto lista privada',
      icon: <Lock className="w-4 h-4" />,
    },
    {
      key: 'updates',
      label: 'Atualizações APK',
      keywords: 'auto update versao github apk baixar instalar',
      icon: <Download className="w-4 h-4" />,
    },
    {
      key: 'terms',
      label: 'Sobre & Termos',
      keywords: 'sobre termos licenca privacidade transparencia',
      icon: <FileText className="w-4 h-4" />,
    },
  ];

  const filteredTabs = useMemo(() => {
    const q = settingsSearch.trim().toLowerCase();
    if (!q) return tabs;
    return tabs.filter(
      (item) => item.label.toLowerCase().includes(q) || item.keywords.toLowerCase().includes(q)
    );
  }, [settingsSearch]);

  useEffect(() => {
    if (filteredTabs.length > 0 && !filteredTabs.some((t) => t.key === tab)) {
      setTab(filteredTabs[0].key);
    }
  }, [filteredTabs, tab]);

  return (
    <div className="h-full flex flex-col lg:grid lg:grid-cols-12 gap-5 min-h-0">
      {/* Left Searchable Settings Categories (Flix Searchable Settings) */}
      <div
        className="lg:col-span-3 rounded-2xl p-3 flex flex-col gap-2.5 overflow-hidden shrink-0"
        style={tvPanelStyle(theme)}
      >
        <div className="relative shrink-0">
          <Search
            className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            style={{ color: theme.muted }}
          />
          <input
            type="text"
            value={settingsSearch}
            onChange={(e) => setSettingsSearch(e.target.value)}
            placeholder="Buscar ajuste (ex: relógio, glow, backup)"
            className="w-full pl-9 pr-3 py-2 rounded-xl text-xs bg-white/8 border border-white/12 focus:outline-none focus:border-white/40"
            style={{ color: theme.text }}
          />
        </div>

        <div className="flex lg:flex-col gap-1.5 overflow-x-auto lg:overflow-y-auto no-scrollbar">
          {filteredTabs.map((item) => {
            const active = tab === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => setTab(item.key)}
                className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-semibold text-left transition-all whitespace-nowrap shrink-0"
                style={{
                  backgroundColor: active ? theme.accent : 'transparent',
                  color: active ? (theme.isLight ? '#ffffff' : '#080a0c') : theme.text,
                }}
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            );
          })}
          {filteredTabs.length === 0 && (
            <div className="text-xs px-3 py-2" style={{ color: theme.muted }}>
              Nenhum ajuste encontrado para &ldquo;{settingsSearch}&rdquo;.
            </div>
          )}
        </div>
      </div>

      {/* Right Settings Content */}
      <div
        className="lg:col-span-9 rounded-2xl p-6 overflow-y-auto min-h-0 flex-1"
        style={tvPanelStyle(theme)}
      >
        {tab === 'flix-home' && (
          <FlixHomeSettingsPanel
            theme={theme}
            config={flixConfig}
            onUpdate={onUpdateFlixConfig}
            onSelectLookTheme={onSelectLookTheme}
          />
        )}

        {tab === 'flix-catalog' && (
          <FlixCatalogSettingsPanel
            theme={theme}
            config={flixConfig}
            onUpdate={onUpdateFlixConfig}
            notify={notify}
          />
        )}

        {tab === 'flix-clock' && (
          <FlixClockWeatherSettingsPanel
            theme={theme}
            config={flixConfig}
            onUpdate={onUpdateFlixConfig}
          />
        )}

        {tab === 'flix-wallpaper' && (
          <FlixWallpaperSettingsPanel
            theme={theme}
            config={flixConfig}
            onUpdate={onUpdateFlixConfig}
            onTestScenery={onTestScreensaver}
          />
        )}

        {tab === 'flix-backup' && (
          <FlixBackupSettingsPanel
            theme={theme}
            config={flixConfig}
            onExportBackup={onExportBackup}
            onImportBackup={onImportBackup}
            onResetDefaults={onResetFlixDefaults}
          />
        )}

        {tab === 'appearance' && (
          <div className="space-y-7">
            <div>
              <h3 className="text-lg font-bold mb-1">Paletas de Cores para TV</h3>
              <p className="text-sm mb-4" style={{ color: theme.muted }}>
                Escolha a paleta de cores ideal para sua sala e tela da televisão.
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-3">
                {KP_THEMES.map((t, idx) => {
                  const selected = idx === themeIdx;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => onSelectTheme(idx)}
                      className="p-3.5 rounded-xl text-left transition-all flex items-center justify-between gap-3"
                      style={tvCardStyle(theme, selected)}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className="w-6 h-6 rounded-full shrink-0 border"
                          style={{
                            backgroundColor: t.accent,
                            borderColor: rgbToRgba(t.text, 0.25),
                          }}
                        />
                        <span className="text-sm font-semibold truncate">{t.name}</span>
                      </div>
                      {selected && <Check className="w-4 h-4 shrink-0" style={{ color: theme.accent }} />}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="pt-5 border-t" style={{ borderColor: themeHairline(theme) }}>
              <h3 className="text-lg font-bold mb-1 flex items-center gap-2">
                <Globe className="w-5 h-5" style={{ color: theme.accent }} />
                Idioma da Interface
              </h3>
              <div className="flex flex-wrap gap-2.5 mt-3">
                {LANGUAGE_NAMES.map((name, idx) => {
                  const active = lang === idx;
                  return (
                    <button
                      key={name}
                      type="button"
                      onClick={() => onSelectLang(idx as LanguageCode)}
                      className="px-4 py-2.5 rounded-xl text-sm font-semibold"
                      style={{
                        backgroundColor: active ? theme.accent : theme.elevated,
                        color: active ? (theme.isLight ? '#ffffff' : '#080a0c') : theme.text,
                      }}
                    >
                      {name}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {tab === 'launcher' && (
          <div className="space-y-6 max-w-2xl">
            <div className="flex items-start gap-4">
              <div
                className="w-12 h-12 rounded-xl flex items-center justify-center shrink-0"
                style={{ backgroundColor: rgbToRgba(theme.accent, 0.14) }}
              >
                <Home className="w-6 h-6" style={{ color: theme.accent }} />
              </div>
              <div>
                <h3 className="text-lg font-bold">Lançador Padrão da TV (Home / Launcher Intent)</h3>
                <p className="text-sm mt-1 leading-relaxed" style={{ color: theme.muted }}>
                  Quando o KPlayer TV opera como a tela inicial principal (CATEGORY_HOME / RoleManager.ROLE_HOME), a barra de status do sistema é removida automaticamente para experiência 10-foot em tela cheia.
                </p>
              </div>
            </div>

            <div className="p-5 rounded-xl space-y-4" style={tvCardStyle(theme, launcherModeActive)}>
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <div className="text-sm font-bold flex items-center gap-2">
                    <EyeOff className="w-4 h-4" style={{ color: theme.accent }} />
                    {launcherModeActive
                      ? 'Modo Lançador Padrão Ativo'
                      : 'Modo Aplicativo Comum'}
                  </div>
                  <div className="text-xs mt-1" style={{ color: theme.muted }}>
                    Origem:{' '}
                    <strong style={{ color: theme.text }}>
                      {homeIntentDetected ? 'Home Intent (CATEGORY_HOME)' : 'Abertura direta'}
                    </strong>
                    {' · '}Barra de status:{' '}
                    <strong style={{ color: launcherModeActive ? theme.accent : theme.text }}>
                      {launcherModeActive ? 'Oculta (Modo Imersivo)' : 'Visível'}
                    </strong>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => onToggleLauncherMode(!launcherModeActive)}
                  className="px-5 py-2.5 rounded-xl text-sm font-bold whitespace-nowrap"
                  style={{
                    backgroundColor: launcherModeActive ? theme.elevated : theme.accent,
                    color: launcherModeActive
                      ? theme.text
                      : theme.isLight
                      ? '#ffffff'
                      : '#080a0c',
                    border: launcherModeActive ? `1px solid ${themeHairline(theme, true)}` : 'none',
                  }}
                >
                  {launcherModeActive ? 'Mostrar Barra de Status' : 'Ativar Modo Lançador'}
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="button"
                onClick={onToggleFullscreen}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold whitespace-nowrap"
                style={tvCardStyle(theme, isFullscreen)}
              >
                <Maximize2 className="w-4 h-4" style={{ color: theme.accent }} />
                {isFullscreen ? 'Sair da Tela Cheia' : 'Entrar em Tela Cheia'}
              </button>

              <button
                type="button"
                onClick={onOpenDefaultSetup}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold whitespace-nowrap"
                style={tvCardStyle(theme, false)}
              >
                <Home className="w-4 h-4" style={{ color: theme.accent }} />
                Guia de Ativação no Android TV / ADB
              </button>
            </div>
          </div>
        )}

        {tab === 'audio' && (
          <div className="space-y-7">
            <div>
              <h3 className="text-lg font-bold mb-1">Equalizador de Áudio</h3>
              <p className="text-sm mb-4" style={{ color: theme.muted }}>
                Ajuste o perfil sonoro aplicado às suas músicas e rádios na TV.
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {EQ_PRESETS.map((preset) => {
                  const active = eqPreset === preset;
                  return (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => onSetEqPreset(preset)}
                      className="px-4 py-3 rounded-xl text-sm font-semibold transition-all"
                      style={tvCardStyle(theme, active)}
                    >
                      {preset}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="pt-5 border-t" style={{ borderColor: themeHairline(theme) }}>
              <h3 className="text-lg font-bold mb-1 flex items-center gap-2">
                <Clock className="w-5 h-5" style={{ color: theme.accent }} />
                Timer de Sono (Sleep Timer)
              </h3>
              <p className="text-sm mb-3" style={{ color: theme.muted }}>
                Pausa automaticamente a reprodução após o intervalo selecionado.
              </p>
              <div className="flex flex-wrap gap-2.5">
                {SLEEP_OPTIONS.map((min) => {
                  const active = sleepMinutes === min;
                  return (
                    <button
                      key={min}
                      type="button"
                      onClick={() => onSetSleepMinutes(min)}
                      className="px-4 py-2.5 rounded-xl text-sm font-semibold tabular-nums"
                      style={tvCardStyle(theme, active)}
                    >
                      {min === 0 ? 'Desativado' : `${min} min`}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="pt-5 border-t flex items-center justify-between gap-4" style={{ borderColor: themeHairline(theme) }}>
              <div>
                <div className="text-base font-bold">Sons do Controle Remoto</div>
                <div className="text-sm" style={{ color: theme.muted }}>
                  Feedback sonoro sutil ao navegar pelos menus da TV.
                </div>
              </div>
              <button
                type="button"
                onClick={onToggleUiSfx}
                className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold whitespace-nowrap"
                style={{
                  backgroundColor: uiSfxEnabled ? theme.accent : theme.elevated,
                  color: uiSfxEnabled ? (theme.isLight ? '#ffffff' : '#080a0c') : theme.text,
                }}
              >
                {uiSfxEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
                {uiSfxEnabled ? 'Ativado' : 'Silenciado'}
              </button>
            </div>
          </div>
        )}

        {tab === 'screensaver' && (
          <div className="space-y-7">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-lg font-bold">Modo Ambiente e Protetor de Tela</h3>
                <p className="text-sm" style={{ color: theme.muted }}>
                  Protege sua TV exibindo relógio, clima e visualizador de áudio quando inativa.
                </p>
              </div>
              <button
                type="button"
                onClick={onTestScreensaver}
                className="px-4 py-2.5 rounded-xl text-sm font-bold whitespace-nowrap"
                style={{
                  backgroundColor: theme.accent,
                  color: theme.isLight ? '#ffffff' : '#080a0c',
                }}
              >
                Visualizar agora
              </button>
            </div>

            <div>
              <div className="text-sm font-semibold mb-2.5">Tempo de inatividade</div>
              <div className="flex flex-wrap gap-2.5">
                {SCREENSAVER_TIMEOUT_OPTIONS.map((sec) => (
                  <button
                    key={sec}
                    type="button"
                    onClick={() => onSetScreensaverSec(sec)}
                    className="px-4 py-2.5 rounded-xl text-sm font-semibold tabular-nums"
                    style={tvCardStyle(theme, screensaverSec === sec)}
                  >
                    {formatScreensaverTimeout(sec)}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="text-sm font-semibold mb-2.5">Estilo do Visualizador</div>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                {SCREENSAVER_VIZ_LABELS.map((label, idx) => (
                  <button
                    key={label}
                    type="button"
                    onClick={() => onSetScreensaverViz(idx)}
                    className="px-3.5 py-2.5 rounded-xl text-sm font-semibold"
                    style={tvCardStyle(theme, screensaverViz === idx)}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div className="pt-4 border-t flex items-center justify-between" style={{ borderColor: themeHairline(theme) }}>
              <div>
                <div className="text-base font-bold">Exibir Relógio Digital</div>
                <div className="text-sm" style={{ color: theme.muted }}>
                  Mostra hora e data em destaque no canto superior da TV.
                </div>
              </div>
              <button
                type="button"
                onClick={onToggleScreensaverClock}
                className="px-4 py-2 rounded-xl text-sm font-bold"
                style={{
                  backgroundColor: screensaverClock ? theme.accent : theme.elevated,
                  color: screensaverClock ? (theme.isLight ? '#ffffff' : '#080a0c') : theme.text,
                }}
              >
                {screensaverClock ? 'Visível' : 'Oculto'}
              </button>
            </div>
          </div>
        )}

        {tab === 'parental' && (
          <div className="space-y-5 max-w-2xl">
            <div className="flex items-start gap-4">
              <div
                className="w-12 h-12 rounded-xl flex items-center justify-center shrink-0"
                style={{ backgroundColor: rgbToRgba(theme.accent, 0.14) }}
              >
                {adultUnlocked ? (
                  <Unlock className="w-6 h-6" style={{ color: theme.accent }} />
                ) : (
                  <Lock className="w-6 h-6" style={{ color: theme.accent }} />
                )}
              </div>
              <div>
                <h3 className="text-lg font-bold">Controle Parental · Seção +18</h3>
                <p className="text-sm mt-1 leading-relaxed" style={{ color: theme.muted }}>
                  A aba +18 no IPTV vem bloqueada por padrão para uso seguro em sala de estar. Quando desbloqueada, o catálogo adulto opcional é consultado apenas via APIs externas públicas.
                </p>
              </div>
            </div>

            <div
              className="p-5 rounded-xl flex flex-wrap items-center justify-between gap-4"
              style={tvCardStyle(theme, false)}
            >
              <div>
                <div className="text-sm font-bold">
                  Status atual: {adultUnlocked ? 'Desbloqueado' : 'Bloqueado'}
                </div>
                <div className="text-xs mt-0.5" style={{ color: theme.muted }}>
                  Você pode alternar o bloqueio a qualquer momento.
                </div>
              </div>

              {adultUnlocked ? (
                <button
                  type="button"
                  onClick={() => {
                    onSetAdultUnlocked(false);
                    notify('Seção +18 bloqueada novamente.');
                  }}
                  className="px-5 py-2.5 rounded-xl text-sm font-bold"
                  style={{
                    backgroundColor: theme.accent,
                    color: theme.isLight ? '#ffffff' : '#080a0c',
                  }}
                >
                  Bloquear agora
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmAdultModal(true)}
                  className="px-5 py-2.5 rounded-xl text-sm font-bold"
                  style={{
                    backgroundColor: theme.elevated,
                    color: theme.text,
                    border: `1px solid ${themeHairline(theme, true)}`,
                  }}
                >
                  Desbloquear seção +18
                </button>
              )}
            </div>

            {/* 4-Digit Parental PIN Lock for Private Lists */}
            <div className="p-5 rounded-xl space-y-4" style={tvCardStyle(theme, hasParentalPin)}>
              <div>
                <div className="text-sm font-bold flex items-center gap-2">
                  <Lock className="w-4 h-4" style={{ color: theme.accent }} />
                  PIN Parental de 4 Dígitos (Minhas Listas Privadas)
                </div>
                <div className="text-xs mt-1 leading-relaxed" style={{ color: theme.muted }}>
                  {hasParentalPin
                    ? 'Proteção por PIN ativa: a aba Minhas Listas no IPTV exigirá o PIN de 4 dígitos ao abrir.'
                    : 'Defina um PIN numérico de 4 dígitos para proteger suas listas IPTV particulares na TV da sala.'}
                </div>
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (newPin.length !== 4) return;
                  onSetParentalPin(newPin);
                  setNewPin('');
                  notify('PIN parental de 4 dígitos salvo e ativado.');
                }}
                className="flex flex-wrap items-center gap-3"
              >
                <input
                  type="password"
                  inputMode="numeric"
                  maxLength={4}
                  value={newPin}
                  onChange={(e) => setNewPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
                  placeholder="Novo PIN (4 dígitos)"
                  className="w-44 px-4 py-2.5 rounded-xl text-sm font-bold tracking-[0.25em] outline-none tabular-nums"
                  style={{
                    backgroundColor: theme.bg,
                    color: theme.text,
                    border: `1px solid ${themeHairline(theme, true)}`,
                  }}
                />
                <button
                  type="submit"
                  disabled={newPin.length !== 4}
                  className="px-5 py-2.5 rounded-xl text-sm font-bold disabled:opacity-50 whitespace-nowrap"
                  style={{
                    backgroundColor: theme.accent,
                    color: theme.isLight ? '#ffffff' : '#080a0c',
                  }}
                >
                  {hasParentalPin ? 'Alterar PIN' : 'Ativar PIN'}
                </button>
                {hasParentalPin && (
                  <button
                    type="button"
                    onClick={() => {
                      onClearParentalPin();
                      notify('PIN parental removido.');
                    }}
                    className="px-4 py-2.5 rounded-xl text-sm font-semibold whitespace-nowrap"
                    style={{
                      backgroundColor: theme.elevated,
                      color: theme.text,
                      border: `1px solid ${themeHairline(theme, true)}`,
                    }}
                  >
                    Remover PIN
                  </button>
                )}
              </form>
            </div>
          </div>
        )}

        {tab === 'updates' && (
          <div className="space-y-6 max-w-2xl">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 className="text-lg font-bold">Auto-Update do KPlayer TV (Android TV Box)</h3>
                <p className="text-sm mt-1" style={{ color: theme.muted }}>
                  Versão instalada: <strong className="tabular-nums">v{updateStatus?.currentVersion || '0.0.2'}</strong>
                  {' · '}Canal oficial GitHub Releases & Updater (<span className="font-mono">updates/latest.json</span>)
                </p>
              </div>
              <button
                type="button"
                onClick={() => void checkUpdates(true)}
                className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold whitespace-nowrap"
                style={tvCardStyle(theme, false)}
              >
                <RefreshCw className={`w-4 h-4 ${checkingUpdate ? 'animate-spin' : ''}`} />
                Verificar
              </button>
            </div>

            {onToggleAutoUpdate && (
              <div
                className="p-4 rounded-xl flex items-center justify-between gap-4"
                style={tvCardStyle(theme, autoUpdateEnabled)}
              >
                <div>
                  <div className="text-sm font-bold">
                    Atualização automática a cada nova versão
                  </div>
                  <p className="text-xs mt-0.5" style={{ color: theme.muted }}>
                    Verifica automaticamente na inicialização e em segundo plano; ao detectar nova versão, sincroniza e prepara o instalador preservando listas e favoritos.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onToggleAutoUpdate(!autoUpdateEnabled)}
                  className="px-4 py-2 rounded-lg text-xs font-bold whitespace-nowrap shrink-0"
                  style={{
                    backgroundColor: autoUpdateEnabled ? theme.accent : rgbToRgba(theme.text, 0.12),
                    color: autoUpdateEnabled ? (theme.isLight ? '#ffffff' : '#080a0c') : theme.text,
                  }}
                >
                  {autoUpdateEnabled ? 'Ativada' : 'Desativada'}
                </button>
              </div>
            )}

            {updateStatus && (
              <div className="p-5 rounded-xl space-y-3" style={tvCardStyle(theme, updateStatus.updateAvailable)}>
                <div className="flex items-center justify-between gap-3">
                  <span className="text-base font-bold">
                    {updateStatus.updateAvailable
                      ? `Nova versão v${updateStatus.latestVersion} disponível`
                      : `Você já está na versão v${updateStatus.currentVersion}`}
                  </span>
                  <span className="text-xs tabular-nums" style={{ color: theme.muted }}>
                    {updateStatus.releasedAt ? updateStatus.releasedAt.slice(0, 10) : 'Build atual'}
                  </span>
                </div>

                {updateStatus.notes.length > 0 && (
                  <ul className="space-y-1 text-sm" style={{ color: theme.muted }}>
                    {updateStatus.notes.map((n, i) => (
                      <li key={i}>· {n}</li>
                    ))}
                  </ul>
                )}

                <div className="pt-2 flex flex-wrap gap-2.5">
                  <button
                    type="button"
                    disabled={applyingUpdate}
                    onClick={() => void handleApplyUpdate(false)}
                    className="px-4 py-2 rounded-lg text-sm font-bold whitespace-nowrap"
                    style={{
                      backgroundColor: theme.accent,
                      color: theme.isLight ? '#ffffff' : '#080a0c',
                    }}
                  >
                    {applyingUpdate
                      ? 'Sincronizando...'
                      : updateStatus.updateAvailable
                      ? 'Preparar atualização APK'
                      : 'Limpar caches e sincronizar'}
                  </button>

                  {(updateStatus.android?.url || updateStatus.android?.releaseUrl) && (
                    <a
                      href={String(updateStatus.android.url || updateStatus.android.releaseUrl)}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold whitespace-nowrap"
                      style={tvCardStyle(theme, false)}
                    >
                      <Download className="w-4 h-4" style={{ color: theme.accent }} />
                      Baixar APK v{updateStatus.latestVersion}
                    </a>
                  )}
                </div>
              </div>
            )}

            <form onSubmit={handleSaveRepo} className="space-y-2.5 pt-4 border-t" style={{ borderColor: themeHairline(theme) }}>
              <label className="text-sm font-semibold block">
                Repositório GitHub de Releases & Updater
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={repoSlug}
                  onChange={(e) => setRepoSlug(e.target.value)}
                  placeholder="usuario/KPlayer-TV"
                  className="flex-1 px-4 py-2 rounded-lg text-sm outline-none"
                  style={{
                    backgroundColor: theme.bg,
                    color: theme.text,
                    border: `1px solid ${themeHairline(theme)}`,
                  }}
                />
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg text-sm font-semibold whitespace-nowrap"
                  style={tvCardStyle(theme, false)}
                >
                  Salvar fonte
                </button>
              </div>
              <p className="text-xs" style={{ color: theme.muted }}>
                Ao enviar para o GitHub, o workflow <span className="font-mono">.github/workflows/auto-update.yml</span> compila o APK, cria a GitHub Release e atualiza <span className="font-mono">updates/latest.json</span> automaticamente.
              </p>
            </form>

            {releaseHistory.length > 0 && (
              <div className="space-y-3 pt-4 border-t" style={{ borderColor: themeHairline(theme) }}>
                <div className="text-sm font-bold">Histórico de Releases no Updater</div>
                <div className="space-y-2.5">
                  {releaseHistory.map((rel) => (
                    <div
                      key={rel.version}
                      className="p-4 rounded-xl space-y-1.5"
                      style={{
                        backgroundColor: theme.elevated,
                        border: `1px solid ${themeHairline(theme)}`,
                      }}
                    >
                      <div className="flex items-center justify-between gap-3">
                        <span className="text-sm font-bold tabular-nums" style={{ color: theme.accent }}>
                          v{rel.version}
                        </span>
                        <span className="text-xs tabular-nums" style={{ color: theme.muted }}>
                          {rel.releasedAt ? rel.releasedAt.slice(0, 10) : 'Publicado'}
                        </span>
                      </div>
                      {Array.isArray(rel.notes) && rel.notes.length > 0 && (
                        <ul className="space-y-0.5 text-xs" style={{ color: theme.muted }}>
                          {rel.notes.map((line, i) => (
                            <li key={i}>· {line}</li>
                          ))}
                        </ul>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {tab === 'terms' && (
          <div className="space-y-5 max-w-3xl">
            <h3 className="text-lg font-bold">Termos de Uso, Transparência e Licenças</h3>
            {TERMS_PAGES.map((page, idx) => (
              <div
                key={idx}
                className="p-4 rounded-xl space-y-1.5"
                style={{
                  backgroundColor: theme.elevated,
                  border: `1px solid ${themeHairline(theme)}`,
                }}
              >
                <div className="text-sm font-bold" style={{ color: theme.accent }}>
                  {idx + 1}. {page.title}
                </div>
                <p className="text-sm leading-relaxed" style={{ color: theme.muted }}>
                  {page.body[lang]}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Explicit +18 Confirmation Modal */}
      {confirmAdultModal && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-6">
          <div
            className="w-full max-w-md rounded-2xl p-6 space-y-4"
            style={tvPanelStyle(theme, true)}
          >
            <div className="flex items-center gap-3">
              <ShieldAlert className="w-6 h-6 text-amber-400 shrink-0" />
              <h3 className="text-lg font-bold">Confirmação de Maioridade (+18)</h3>
            </div>
            <p className="text-sm leading-relaxed" style={{ color: theme.muted }}>
              Esta seção contém catálogos adultos provenientes de APIs externas. Confirme que você tem 18 anos ou mais e deseja habilitar a aba +18 neste Android TV Box.
            </p>
            <div className="flex justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setConfirmAdultModal(false)}
                className="px-4 py-2 rounded-lg text-sm font-semibold"
                style={{ backgroundColor: theme.panel, color: theme.text }}
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => {
                  onSetAdultUnlocked(true);
                  setConfirmAdultModal(false);
                  notify('Seção +18 desbloqueada nas abas do IPTV.');
                }}
                className="px-5 py-2 rounded-lg text-sm font-bold"
                style={{
                  backgroundColor: theme.accent,
                  color: theme.isLight ? '#ffffff' : '#080a0c',
                }}
              >
                Tenho 18+ · Desbloquear
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
