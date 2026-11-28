import React, { useState } from 'react';
import { AppWindow, Check, EyeOff, Home, Maximize2, Pin, Plus, Terminal, X } from 'lucide-react';
import type { KpTheme } from '../themes';
import type { PinnedTvApp } from './TvLauncherHome';
import { rgbToRgba, themeHairline, tvCardStyle, tvPanelStyle } from './TvMediaVisuals';

export const TvAppsDrawerView: React.FC<{
  theme: KpTheme;
  apps: PinnedTvApp[];
  onTogglePin: (id: string) => void;
  onLaunchApp: (app: PinnedTvApp) => void;
  onAddCustomApp: (name: string, category: string, packageName: string) => void;
  onOpenDefaultSetup: () => void;
}> = ({ theme, apps, onTogglePin, onLaunchApp, onAddCustomApp, onOpenDefaultSetup }) => {
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState('');
  const [category, setCategory] = useState('Streaming');
  const [pkg, setPkg] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    onAddCustomApp(
      name.trim(),
      category.trim() || 'App TV',
      pkg.trim() || `com.android.tv.${name.trim().toLowerCase().replace(/[^a-z0-9]+/g, '')}`
    );
    setName('');
    setPkg('');
    setAdding(false);
  };

  return (
    <div className="h-full flex flex-col gap-5 min-h-0">
      <div className="flex flex-wrap items-center justify-between gap-3 shrink-0">
        <div>
          <h2 className="text-lg font-bold">Aplicativos do Android TV Box</h2>
          <p className="text-xs mt-0.5" style={{ color: theme.muted }}>
            Fixe seus apps favoritos na tela inicial do KPlayer TV Launcher ou abra diretamente.
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={onOpenDefaultSetup}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold whitespace-nowrap"
            style={tvCardStyle(theme, false)}
          >
            <Home className="w-4 h-4" style={{ color: theme.accent }} />
            Definir como Launcher Padrão
          </button>
          <button
            type="button"
            onClick={() => setAdding((v) => !v)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold whitespace-nowrap"
            style={{
              backgroundColor: theme.accent,
              color: theme.isLight ? '#ffffff' : '#080a0c',
            }}
          >
            <Plus className="w-4 h-4" />
            Adicionar atalho
          </button>
        </div>
      </div>

      {adding && (
        <form
          onSubmit={handleSubmit}
          className="rounded-2xl p-4 grid grid-cols-1 md:grid-cols-12 gap-3 shrink-0"
          style={tvPanelStyle(theme, true)}
        >
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Nome do app (ex: Max, Crunchyroll, Stremio)"
            className="md:col-span-4 px-3.5 py-2 rounded-lg text-sm outline-none"
            style={{
              backgroundColor: theme.bg,
              color: theme.text,
              border: `1px solid ${themeHairline(theme)}`,
            }}
            autoFocus
          />
          <input
            type="text"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            placeholder="Categoria"
            className="md:col-span-3 px-3.5 py-2 rounded-lg text-sm outline-none"
            style={{
              backgroundColor: theme.bg,
              color: theme.text,
              border: `1px solid ${themeHairline(theme)}`,
            }}
          />
          <input
            type="text"
            value={pkg}
            onChange={(e) => setPkg(e.target.value)}
            placeholder="Pacote Android (opcional)"
            className="md:col-span-3 px-3.5 py-2 rounded-lg text-sm outline-none font-mono"
            style={{
              backgroundColor: theme.bg,
              color: theme.text,
              border: `1px solid ${themeHairline(theme)}`,
            }}
          />
          <button
            type="submit"
            className="md:col-span-2 px-4 py-2 rounded-lg text-sm font-bold"
            style={{
              backgroundColor: theme.accent,
              color: theme.isLight ? '#ffffff' : '#080a0c',
            }}
          >
            Salvar app
          </button>
        </form>
      )}

      <div className="flex-1 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 content-start pr-1">
        {apps.map((app) => (
          <div
            key={app.id}
            className="rounded-2xl p-4 flex flex-col justify-between gap-4 transition-all"
            style={tvCardStyle(theme, false)}
          >
            <div className="flex items-start justify-between gap-3">
              <div
                className="w-12 h-12 rounded-xl flex items-center justify-center font-extrabold text-base text-white shrink-0"
                style={{ backgroundColor: app.accentHex }}
              >
                {app.name.slice(0, 2).toUpperCase()}
              </div>
              <button
                type="button"
                onClick={() => onTogglePin(app.id)}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors"
                style={{
                  backgroundColor: app.pinned ? rgbToRgba(theme.accent, 0.16) : theme.elevated,
                  color: app.pinned ? theme.accent : theme.muted,
                }}
              >
                <Pin className="w-3.5 h-3.5" />
                {app.pinned ? 'Fixado' : 'Fixar'}
              </button>
            </div>

            <div className="min-w-0">
              <div className="text-base font-bold truncate">{app.name}</div>
              <div className="text-xs truncate mt-0.5" style={{ color: theme.muted }}>
                {app.category} · <span className="font-mono">{app.packageName}</span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => onLaunchApp(app)}
              className="w-full py-2 rounded-xl text-sm font-semibold transition-colors"
              style={{
                backgroundColor: theme.elevated,
                color: theme.text,
                border: `1px solid ${themeHairline(theme)}`,
              }}
            >
              Abrir na TV
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};

export const TvDefaultLauncherModal: React.FC<{
  theme: KpTheme;
  launcherModeActive: boolean;
  homeIntentDetected: boolean;
  isFullscreen: boolean;
  onToggleLauncherMode: (enabled: boolean) => void;
  onToggleFullscreen: () => void;
  onClose: () => void;
  notify: (msg: string) => void;
}> = ({
  theme,
  launcherModeActive,
  homeIntentDetected,
  isFullscreen,
  onToggleLauncherMode,
  onToggleFullscreen,
  onClose,
  notify,
}) => {
  const adbCmd = 'adb shell cmd package set-home-activity io.kplayer.android/.MainActivity';

  const copyCmd = () => {
    navigator.clipboard?.writeText(adbCmd).then(
      () => notify('Comando ADB copiado!'),
      () => notify('Copie o comando exibido na tela.')
    );
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-6">
      <div
        className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-3xl p-7 space-y-6"
        style={tvPanelStyle(theme, true)}
      >
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div
              className="w-12 h-12 rounded-2xl flex items-center justify-center shrink-0"
              style={{ backgroundColor: rgbToRgba(theme.accent, 0.16) }}
            >
              <Home className="w-6 h-6" style={{ color: theme.accent }} />
            </div>
            <div>
              <h3 className="text-xl font-bold">Lançador Padrão da TV (Home Intent)</h3>
              <p className="text-xs mt-0.5" style={{ color: theme.muted }}>
                Detecção automática via CATEGORY_HOME e RoleManager.ROLE_HOME com ocultação da barra de status.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl hover:bg-white/10 shrink-0"
            style={{ color: theme.muted }}
            aria-label="Fechar"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Live Launcher Mode Detection & Status Bar Removal Control */}
        <div
          className="p-5 rounded-2xl space-y-4"
          style={{
            backgroundColor: launcherModeActive ? rgbToRgba(theme.accent, 0.1) : theme.panel,
            border: `1px solid ${launcherModeActive ? theme.accent : themeHairline(theme)}`,
          }}
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="text-base font-bold flex items-center gap-2">
                <EyeOff className="w-4 h-4" style={{ color: theme.accent }} />
                {launcherModeActive
                  ? 'Modo Lançador Padrão Ativo'
                  : 'Executando em Modo Aplicativo'}
              </div>
              <div className="text-xs mt-1" style={{ color: theme.muted }}>
                Intent Home:{' '}
                <strong style={{ color: theme.text }}>
                  {homeIntentDetected ? 'Detectado (CATEGORY_HOME)' : 'Abertura manual'}
                </strong>
                {' · '}Barra de status do sistema:{' '}
                <strong style={{ color: launcherModeActive ? theme.accent : theme.text }}>
                  {launcherModeActive ? 'Oculta (Modo Imersivo)' : 'Visível'}
                </strong>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => onToggleLauncherMode(!launcherModeActive)}
                className="px-4 py-2.5 rounded-xl text-xs font-bold whitespace-nowrap"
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
                {launcherModeActive
                  ? 'Voltar ao Modo Aplicativo'
                  : 'Ativar Modo Lançador Padrão'}
              </button>

              <button
                type="button"
                onClick={onToggleFullscreen}
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl text-xs font-semibold whitespace-nowrap"
                style={{
                  backgroundColor: theme.elevated,
                  color: theme.text,
                  border: `1px solid ${themeHairline(theme)}`,
                }}
              >
                <Maximize2 className="w-3.5 h-3.5" style={{ color: theme.accent }} />
                {isFullscreen ? 'Sair da Tela Cheia' : 'Tela Cheia'}
              </button>
            </div>
          </div>
        </div>

        <div className="space-y-4 text-sm">
          <div
            className="p-4 rounded-2xl space-y-2"
            style={{ backgroundColor: theme.panel, border: `1px solid ${themeHairline(theme)}` }}
          >
            <div className="font-bold flex items-center gap-2">
              <Check className="w-4 h-4" style={{ color: theme.accent }} />
              1. TV Box Android (AOSP / MXQ / TX9 / BTV / Mi Box)
            </div>
            <p className="text-xs leading-relaxed" style={{ color: theme.muted }}>
              No APK nativo, o <strong style={{ color: theme.text }}>DefaultLauncherManager</strong> detecta automaticamente quando o KPlayer TV é definido como <strong style={{ color: theme.text }}>App de início padrão (CATEGORY_HOME)</strong>, solicita a função via <span className="font-mono">RoleManager.ROLE_HOME</span> e remove a barra de status e a barra de navegação do Android via <span className="font-mono">WindowInsetsControllerCompat</span>.
            </p>
          </div>

          <div
            className="p-4 rounded-2xl space-y-2.5"
            style={{ backgroundColor: theme.panel, border: `1px solid ${themeHairline(theme)}` }}
          >
            <div className="font-bold flex items-center gap-2">
              <Terminal className="w-4 h-4" style={{ color: theme.accent }} />
              2. Google TV / Chromecast / Fire TV (ativação via ADB)
            </div>
            <p className="text-xs leading-relaxed" style={{ color: theme.muted }}>
              Em modelos Google TV que ocultam a opção de launcher padrão nas configurações, execute este comando único via ADB:
            </p>
            <div className="flex items-center gap-2">
              <code
                className="flex-1 px-3.5 py-2.5 rounded-xl font-mono text-xs overflow-x-auto"
                style={{ backgroundColor: theme.bg, color: theme.accent }}
              >
                {adbCmd}
              </code>
              <button
                type="button"
                onClick={copyCmd}
                className="px-4 py-2.5 rounded-xl text-xs font-bold whitespace-nowrap shrink-0"
                style={{
                  backgroundColor: theme.accent,
                  color: theme.isLight ? '#ffffff' : '#080a0c',
                }}
              >
                Copiar
              </button>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between pt-2">
          <span className="text-xs" style={{ color: theme.muted }}>
            <AppWindow className="w-3.5 h-3.5 inline mr-1.5" />
            Pacote nativo: <span className="font-mono">io.kplayer.android</span>
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-6 py-2.5 rounded-xl text-sm font-bold whitespace-nowrap"
            style={{
              backgroundColor: theme.accent,
              color: theme.isLight ? '#ffffff' : '#080a0c',
            }}
          >
            Concluir
          </button>
        </div>
      </div>
    </div>
  );
};
