import React, { useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Check,
  Download,
  Plus,
  RotateCcw,
  Trash2,
  Upload,
} from 'lucide-react';
import type { KpTheme } from '../themes';
import {
  DEFAULT_FLIX_CONFIG,
  FLIX_LOOK_SPECS,
  FLIX_SCENERY_SCENES,
  type FlixAddonRow,
  type FlixClockFormat,
  type FlixClockStyle,
  type FlixDimLevel,
  type FlixHomeFocus,
  type FlixIconShape,
  type FlixIconSize,
  type FlixIdleSeconds,
  type FlixLabelMode,
  type FlixLauncherConfig,
  type FlixLookTheme,
  type FlixMotionMode,
  type FlixPosterSize,
  type FlixTempUnit,
  type FlixTrailerDelay,
} from '../flixSettings';
import { FlixDuoClock, FlixSunArc } from './FlixWidgets';
import { rgbToRgba, tvCardStyle } from './TvMediaVisuals';

function SegmentedRow<T extends string | number>({
  theme,
  title,
  description,
  value,
  options,
  onChange,
}: {
  theme: KpTheme;
  title: string;
  description?: string;
  value: T;
  options: Array<{ value: T; label: string }>;
  onChange: (next: T) => void;
}) {
  return (
    <div
      className="p-4 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3"
      style={tvCardStyle(theme, false)}
    >
      <div className="min-w-0">
        <div className="text-sm font-semibold">{title}</div>
        {description && (
          <div className="text-xs mt-0.5" style={{ color: theme.muted }}>
            {description}
          </div>
        )}
      </div>
      <div className="flex flex-wrap items-center gap-1.5 shrink-0">
        {options.map((opt) => {
          const active = opt.value === value;
          return (
            <button
              key={String(opt.value)}
              type="button"
              onClick={() => onChange(opt.value)}
              className="px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors"
              style={{
                backgroundColor: active ? theme.accent : theme.elevated,
                color: active ? (theme.isLight ? '#ffffff' : '#080a0c') : theme.text,
              }}
            >
              {opt.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function ToggleRow({
  theme,
  title,
  description,
  checked,
  onToggle,
}: {
  theme: KpTheme;
  title: string;
  description?: string;
  checked: boolean;
  onToggle: () => void;
}) {
  return (
    <div
      className="p-4 rounded-xl flex items-center justify-between gap-4"
      style={tvCardStyle(theme, false)}
    >
      <div className="min-w-0">
        <div className="text-sm font-semibold">{title}</div>
        {description && (
          <div className="text-xs mt-0.5" style={{ color: theme.muted }}>
            {description}
          </div>
        )}
      </div>
      <button
        type="button"
        onClick={onToggle}
        className="px-4 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap shrink-0 transition-colors"
        style={{
          backgroundColor: checked ? theme.accent : theme.elevated,
          color: checked ? (theme.isLight ? '#ffffff' : '#080a0c') : theme.muted,
        }}
      >
        {checked ? 'Ativo' : 'Desativado'}
      </button>
    </div>
  );
}

export const FlixHomeSettingsPanel: React.FC<{
  theme: KpTheme;
  config: FlixLauncherConfig;
  onUpdate: (patch: Partial<FlixLauncherConfig>) => void;
  onSelectLookTheme: (look: FlixLookTheme) => void;
}> = ({ theme, config, onUpdate, onSelectLookTheme }) => {
  const looks: FlixLookTheme[] = ['cinema', 'glass', 'midnight', 'minimal'];
  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-bold mb-1">Temas Flix Launcher</h3>
        <p className="text-sm mb-4" style={{ color: theme.muted }}>
          Escolha o estilo visual completo da tela inicial, painéis translúcidos e destaque de foco.
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
          {looks.map((id) => {
            const spec = FLIX_LOOK_SPECS[id];
            const selected = config.lookTheme === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onSelectLookTheme(id)}
                className="p-4 rounded-xl text-left transition-all flex flex-col justify-between gap-3"
                style={tvCardStyle(theme, selected)}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span
                      className="w-5 h-5 rounded-full border border-white/25"
                      style={{ backgroundColor: spec.accentHex }}
                    />
                    <span className="text-sm font-bold">{spec.label}</span>
                  </div>
                  {selected && <Check className="w-4 h-4" style={{ color: theme.accent }} />}
                </div>
                <p className="text-xs leading-relaxed" style={{ color: theme.muted }}>
                  {spec.description}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      <div className="space-y-3">
        <h4 className="text-sm font-bold" style={{ color: theme.muted }}>
          Ícones, Foco e Comportamento da Tela Inicial
        </h4>

        <SegmentedRow<FlixHomeFocus>
          theme={theme}
          title="Botão Home abre em"
          description="Define o primeiro destaque ao abrir o lançador"
          value={config.homeOpensOn}
          options={[
            { value: 'apps', label: 'Seus apps' },
            { value: 'watching', label: 'Continuar assistindo' },
          ]}
          onChange={(homeOpensOn) => onUpdate({ homeOpensOn })}
        />

        <SegmentedRow<FlixIconShape>
          theme={theme}
          title="Formato dos ícones"
          description="Como os cartões de aplicativos são exibidos no dock"
          value={config.iconShape}
          options={[
            { value: 'circle', label: 'Círculo' },
            { value: 'squircle', label: 'Squircle' },
            { value: 'rounded', label: 'Quadrado' },
            { value: 'banner', label: 'Banner 16:9' },
          ]}
          onChange={(iconShape) => onUpdate({ iconShape })}
        />

        <SegmentedRow<FlixIconSize>
          theme={theme}
          title="Tamanho dos ícones"
          value={config.iconSize}
          options={[
            { value: 'small', label: 'Pequeno' },
            { value: 'medium', label: 'Médio' },
            { value: 'large', label: 'Grande' },
          ]}
          onChange={(iconSize) => onUpdate({ iconSize })}
        />

        <SegmentedRow<FlixLabelMode>
          theme={theme}
          title="Nomes dos aplicativos"
          value={config.appLabels}
          options={[
            { value: 'always', label: 'Sempre' },
            { value: 'focus', label: 'Ao selecionar' },
            { value: 'never', label: 'Ocultos' },
          ]}
          onChange={(appLabels) => onUpdate({ appLabels })}
        />

        <SegmentedRow<FlixMotionMode>
          theme={theme}
          title="Animação de foco"
          value={config.focusMotion}
          options={[
            { value: 'spring', label: 'Elástica' },
            { value: 'smooth', label: 'Suave' },
            { value: 'none', label: 'Desligada' },
          ]}
          onChange={(focusMotion) => onUpdate({ focusMotion })}
        />

        <ToggleRow
          theme={theme}
          title="Brilho colorido dinâmico (Colour Glow)"
          description="Apps selecionados irradiam um brilho na cor principal do próprio ícone"
          checked={config.colorGlow}
          onToggle={() => onUpdate({ colorGlow: !config.colorGlow })}
        />

        <ToggleRow
          theme={theme}
          title="Grade integrada de todos os apps na inicial"
          description="Mostra todos os aplicativos logo abaixo dos favoritos sem abrir outra tela"
          checked={config.showAllAppsRow}
          onToggle={() => onUpdate({ showAllAppsRow: !config.showAllAppsRow })}
        />

        <ToggleRow
          theme={theme}
          title="Botão 'Todos os apps' no final dos favoritos"
          checked={config.showAllAppsTile}
          onToggle={() => onUpdate({ showAllAppsTile: !config.showAllAppsTile })}
        />
      </div>
    </div>
  );
};

export const FlixCatalogSettingsPanel: React.FC<{
  theme: KpTheme;
  config: FlixLauncherConfig;
  onUpdate: (patch: Partial<FlixLauncherConfig>) => void;
  notify: (msg: string) => void;
}> = ({ theme, config, onUpdate, notify }) => {
  const [addonName, setAddonName] = useState('');
  const [addonUrl, setAddonUrl] = useState('');
  const [addonKind, setAddonKind] = useState<'stremio' | 'm3u'>('stremio');

  const handleAddAddon = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = addonName.trim();
    const cleanUrl = addonUrl.trim();
    if (!cleanName || !cleanUrl) {
      notify('Informe o nome e a URL do addon ou lista.');
      return;
    }
    const next: FlixAddonRow = {
      id: `addon-${Date.now()}`,
      name: cleanName,
      url: cleanUrl,
      kind: addonKind,
      enabled: true,
    };
    onUpdate({ customAddonRows: [...config.customAddonRows, next] });
    setAddonName('');
    setAddonUrl('');
    notify(`Fileira "${cleanName}" adicionada à tela inicial.`);
  };

  const moveAddon = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= config.customAddonRows.length) return;
    const copy = [...config.customAddonRows];
    const [item] = copy.splice(index, 1);
    copy.splice(target, 0, item);
    onUpdate({ customAddonRows: copy });
  };

  return (
    <div className="space-y-6">
      <div className="space-y-3">
        <h3 className="text-lg font-bold">Filmes, Séries, Trailers e Fileiras</h3>

        <ToggleRow
          theme={theme}
          title="Carrossel de destaques (Billboard)"
          description="Banner cinematográfico rotativo no topo da tela inicial"
          checked={config.showBillboard}
          onToggle={() => onUpdate({ showBillboard: !config.showBillboard })}
        />

        <ToggleRow
          theme={theme}
          title="Continuar assistindo"
          description="Exibe progresso de canais, filmes e séries assistidos recentemente"
          checked={config.showContinueWatching}
          onToggle={() => onUpdate({ showContinueWatching: !config.showContinueWatching })}
        />

        <ToggleRow
          theme={theme}
          title="Fileira Top 10 numerada"
          description="Exibe os 10 destaques com numeração grande no estilo cinema"
          checked={config.showTopTen}
          onToggle={() => onUpdate({ showTopTen: !config.showTopTen })}
        />

        <ToggleRow
          theme={theme}
          title="Fileira de TV ao Vivo (IPTV + EPG)"
          checked={config.showLiveTvRow}
          onToggle={() => onUpdate({ showLiveTvRow: !config.showLiveTvRow })}
        />

        <ToggleRow
          theme={theme}
          title="Prévia de fundo ao selecionar (Backdrop Preview)"
          description="Exibe a arte do título em foco como plano de fundo da tela inicial"
          checked={config.backdropPreview}
          onToggle={() => onUpdate({ backdropPreview: !config.backdropPreview })}
        />

        <ToggleRow
          theme={theme}
          title="Nota / avaliação nos pôsteres"
          checked={config.showRatingBadge}
          onToggle={() => onUpdate({ showRatingBadge: !config.showRatingBadge })}
        />

        <SegmentedRow<FlixPosterSize>
          theme={theme}
          title="Tamanho dos pôsteres"
          value={config.posterSize}
          options={[
            { value: 'small', label: 'Pequeno' },
            { value: 'medium', label: 'Médio' },
            { value: 'large', label: 'Grande' },
          ]}
          onChange={(posterSize) => onUpdate({ posterSize })}
        />

        <ToggleRow
          theme={theme}
          title="Reproduzir prévia/trailer ao focar"
          description="Ativa animação e prévia de destaque quando um título fica selecionado"
          checked={config.playTrailers}
          onToggle={() => onUpdate({ playTrailers: !config.playTrailers })}
        />

        {config.playTrailers && (
          <>
            <SegmentedRow<FlixTrailerDelay>
              theme={theme}
              title="Atraso para iniciar a prévia"
              value={config.trailerDelaySec}
              options={[
                { value: 1, label: '1s' },
                { value: 2, label: '2s' },
                { value: 3, label: '3s' },
                { value: 5, label: '5s' },
                { value: 8, label: '8s' },
              ]}
              onChange={(trailerDelaySec) => onUpdate({ trailerDelaySec })}
            />
            <ToggleRow
              theme={theme}
              title="Som na prévia de trailers"
              description="Desativado mantém as prévias silenciosas na tela inicial"
              checked={config.trailerSound}
              onToggle={() => onUpdate({ trailerSound: !config.trailerSound })}
            />
          </>
        )}

        {config.hiddenTitleIds.length > 0 && (
          <div
            className="p-4 rounded-xl flex items-center justify-between gap-4"
            style={tvCardStyle(theme, false)}
          >
            <div>
              <div className="text-sm font-semibold">
                Títulos ocultos ({config.hiddenTitleIds.length})
              </div>
              <div className="text-xs mt-0.5" style={{ color: theme.muted }}>
                Restaure os títulos ocultados manualmente da tela inicial.
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                onUpdate({ hiddenTitleIds: [] });
                notify('Todos os títulos ocultos foram restaurados.');
              }}
              className="px-4 py-2 rounded-lg text-xs font-bold whitespace-nowrap"
              style={{ backgroundColor: theme.elevated, color: theme.text }}
            >
              Restaurar todos
            </button>
          </div>
        )}
      </div>

      {/* Addons & Catalog Rows */}
      <div className="space-y-3 pt-2 border-t border-white/10">
        <div>
          <h4 className="text-base font-bold">Fileiras de Addons (Stremio / M3U)</h4>
          <p className="text-xs mt-0.5" style={{ color: theme.muted }}>
            Adicione, ative ou reordene catálogos personalizados na tela inicial.
          </p>
        </div>

        <form onSubmit={handleAddAddon} className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
          <input
            type="text"
            value={addonName}
            onChange={(e) => setAddonName(e.target.value)}
            placeholder="Nome da fileira (ex: Lançamentos 4K)"
            className="sm:col-span-4 px-3.5 py-2.5 rounded-xl text-xs bg-white/8 border border-white/15 focus:outline-none"
            style={{ color: theme.text }}
          />
          <input
            type="url"
            value={addonUrl}
            onChange={(e) => setAddonUrl(e.target.value)}
            placeholder="https://.../manifest.json ou lista.m3u8"
            className="sm:col-span-5 px-3.5 py-2.5 rounded-xl text-xs bg-white/8 border border-white/15 focus:outline-none"
            style={{ color: theme.text }}
          />
          <select
            value={addonKind}
            onChange={(e) => setAddonKind(e.target.value as 'stremio' | 'm3u')}
            className="sm:col-span-1 px-2 py-2.5 rounded-xl text-xs bg-white/8 border border-white/15"
            style={{ color: theme.text }}
          >
            <option value="stremio" className="text-black">Stremio</option>
            <option value="m3u" className="text-black">M3U</option>
          </select>
          <button
            type="submit"
            className="sm:col-span-2 inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl text-xs font-bold whitespace-nowrap"
            style={{
              backgroundColor: theme.accent,
              color: theme.isLight ? '#ffffff' : '#080a0c',
            }}
          >
            <Plus className="w-3.5 h-3.5" />
            Adicionar
          </button>
        </form>

        <div className="space-y-2">
          {config.customAddonRows.map((row, idx) => (
            <div
              key={row.id}
              className="p-3.5 rounded-xl flex items-center justify-between gap-3"
              style={tvCardStyle(theme, row.enabled)}
            >
              <div className="min-w-0 flex-1">
                <div className="text-sm font-semibold truncate">{row.name}</div>
                <div className="text-[11px] font-mono truncate" style={{ color: theme.muted }}>
                  {row.kind.toUpperCase()} · {row.url}
                </div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => moveAddon(idx, -1)}
                  disabled={idx === 0}
                  className="p-1.5 rounded-lg bg-white/8 hover:bg-white/16 disabled:opacity-30"
                  title="Mover para cima"
                >
                  <ArrowUp className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => moveAddon(idx, 1)}
                  disabled={idx === config.customAddonRows.length - 1}
                  className="p-1.5 rounded-lg bg-white/8 hover:bg-white/16 disabled:opacity-30"
                  title="Mover para baixo"
                >
                  <ArrowDown className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onUpdate({
                      customAddonRows: config.customAddonRows.map((r) =>
                        r.id === row.id ? { ...r, enabled: !r.enabled } : r
                      ),
                    })
                  }
                  className="px-3 py-1.5 rounded-lg text-xs font-semibold"
                  style={{
                    backgroundColor: row.enabled ? theme.accent : theme.elevated,
                    color: row.enabled ? (theme.isLight ? '#ffffff' : '#080a0c') : theme.muted,
                  }}
                >
                  {row.enabled ? 'Ativo' : 'Oculto'}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onUpdate({
                      customAddonRows: config.customAddonRows.filter((r) => r.id !== row.id),
                    })
                  }
                  className="p-1.5 rounded-lg bg-red-500/15 text-red-400 hover:bg-red-500/25"
                  title="Remover fileira"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export const FlixClockWeatherSettingsPanel: React.FC<{
  theme: KpTheme;
  config: FlixLauncherConfig;
  onUpdate: (patch: Partial<FlixLauncherConfig>) => void;
}> = ({ theme, config, onUpdate }) => (
  <div className="space-y-6">
    {/* Live Preview of Clock + Sun Arc */}
    <div
      className="p-6 rounded-2xl flex flex-wrap items-center justify-between gap-6 bg-gradient-to-br from-[#0F172A] to-[#080C12] border border-white/12"
    >
      <FlixDuoClock
        style={config.clockStyle}
        format={config.clockFormat}
        showGreeting={config.showGreeting}
        showDate={config.showDate}
      />
      {config.showSunArc && <FlixSunArc />}
    </div>

    <div className="space-y-3">
      <SegmentedRow<FlixClockStyle>
        theme={theme}
        title="Estilo do relógio"
        description="Duo (hora marcada + minuto fino com gradiente), Fino ou Negrito"
        value={config.clockStyle}
        options={[
          { value: 'duo', label: 'Duo' },
          { value: 'thin', label: 'Fino' },
          { value: 'bold', label: 'Negrito' },
        ]}
        onChange={(clockStyle) => onUpdate({ clockStyle })}
      />

      <SegmentedRow<FlixClockFormat>
        theme={theme}
        title="Formato da hora"
        value={config.clockFormat}
        options={[
          { value: '24', label: '24 horas' },
          { value: '12', label: '12 horas (AM/PM)' },
        ]}
        onChange={(clockFormat) => onUpdate({ clockFormat })}
      />

      <ToggleRow
        theme={theme}
        title="Saudação automática"
        description="Exibe Bom dia, Boa tarde ou Boa noite abaixo do relógio"
        checked={config.showGreeting}
        onToggle={() => onUpdate({ showGreeting: !config.showGreeting })}
      />

      <ToggleRow
        theme={theme}
        title="Data completa"
        checked={config.showDate}
        onToggle={() => onUpdate({ showDate: !config.showDate })}
      />

      <ToggleRow
        theme={theme}
        title="Arco solar (Nascer e pôr do sol)"
        description="Mostra a posição atual do sol ao longo do horizonte"
        checked={config.showSunArc}
        onToggle={() => onUpdate({ showSunArc: !config.showSunArc })}
      />

      <ToggleRow
        theme={theme}
        title="Widget de clima na tela inicial"
        checked={config.showWeather}
        onToggle={() => onUpdate({ showWeather: !config.showWeather })}
      />

      <ToggleRow
        theme={theme}
        title="Previsão de 3 dias"
        description="Mini previsão dos próximos 3 dias ao lado da temperatura atual"
        checked={config.showForecast3Day}
        onToggle={() => onUpdate({ showForecast3Day: !config.showForecast3Day })}
      />

      <SegmentedRow<FlixTempUnit>
        theme={theme}
        title="Unidade de temperatura"
        value={config.tempUnit}
        options={[
          { value: 'c', label: 'Celsius (°C)' },
          { value: 'f', label: 'Fahrenheit (°F)' },
        ]}
        onChange={(tempUnit) => onUpdate({ tempUnit })}
      />
    </div>
  </div>
);

export const FlixWallpaperSettingsPanel: React.FC<{
  theme: KpTheme;
  config: FlixLauncherConfig;
  onUpdate: (patch: Partial<FlixLauncherConfig>) => void;
  onTestScenery: () => void;
}> = ({ theme, config, onUpdate, onTestScenery }) => (
  <div className="space-y-6">
    <div className="flex items-center justify-between gap-4">
      <div>
        <h3 className="text-lg font-bold">Paisagens Aéreas e Papel de Parede</h3>
        <p className="text-xs mt-0.5" style={{ color: theme.muted }}>
          Escolha uma paisagem cinematográfica ou ative o modo aleatório.
        </p>
      </div>
      <button
        type="button"
        onClick={onTestScenery}
        className="px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap shrink-0"
        style={{
          backgroundColor: theme.accent,
          color: theme.isLight ? '#ffffff' : '#080a0c',
        }}
      >
        Abrir Modo Paisagem agora
      </button>
    </div>

    <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-3">
      {FLIX_SCENERY_SCENES.map((scene) => {
        const selected = !config.shuffleScenes && config.sceneryId === scene.id;
        return (
          <button
            key={scene.id}
            type="button"
            onClick={() => onUpdate({ sceneryId: scene.id, shuffleScenes: false })}
            className="group rounded-xl overflow-hidden text-left transition-all"
            style={{
              border: selected ? `2px solid ${theme.accent}` : `1px solid ${rgbToRgba(theme.text, 0.14)}`,
              backgroundColor: theme.elevated,
            }}
          >
            <div className="relative aspect-video w-full bg-[#080C12] overflow-hidden">
              {scene.url ? (
                <img
                  src={scene.url}
                  alt={scene.label}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-xs text-white/40">
                  Preto Puro
                </div>
              )}
              {selected && (
                <span
                  className="absolute top-2 right-2 w-6 h-6 rounded-full flex items-center justify-center"
                  style={{
                    backgroundColor: theme.accent,
                    color: theme.isLight ? '#ffffff' : '#080a0c',
                  }}
                >
                  <Check className="w-3.5 h-3.5" />
                </span>
              )}
            </div>
            <div className="px-3 py-2.5">
              <div className="text-xs font-bold truncate">{scene.label}</div>
              <div className="text-[11px] truncate" style={{ color: theme.muted }}>
                {scene.category}
              </div>
            </div>
          </button>
        );
      })}
    </div>

    <div className="space-y-3">
      <ToggleRow
        theme={theme}
        title="Alternar paisagens automaticamente (Shuffle)"
        description="Troca a paisagem da tela inicial a cada minuto"
        checked={config.shuffleScenes}
        onToggle={() => onUpdate({ shuffleScenes: !config.shuffleScenes })}
      />

      <SegmentedRow<FlixDimLevel>
        theme={theme}
        title="Escurecimento do fundo"
        description="Ajusta a legibilidade dos cartões sobre a imagem"
        value={config.bgDimming}
        options={[
          { value: 'low', label: 'Baixo' },
          { value: 'medium', label: 'Médio' },
          { value: 'high', label: 'Alto' },
        ]}
        onChange={(bgDimming) => onUpdate({ bgDimming })}
      />

      <ToggleRow
        theme={theme}
        title="Exibir nome da paisagem"
        checked={config.showSceneName}
        onToggle={() => onUpdate({ showSceneName: !config.showSceneName })}
      />

      <SegmentedRow<FlixIdleSeconds>
        theme={theme}
        title="Ativar modo paisagem ao ficar ocioso"
        description="Oculta a interface e mostra a paisagem com relógio após inatividade"
        value={config.idleSeconds}
        options={[
          { value: 0, label: 'Nunca' },
          { value: 30, label: '30s' },
          { value: 60, label: '1 min' },
          { value: 120, label: '2 min' },
          { value: 300, label: '5 min' },
        ]}
        onChange={(idleSeconds) => onUpdate({ idleSeconds })}
      />
    </div>
  </div>
);

export const FlixBackupSettingsPanel: React.FC<{
  theme: KpTheme;
  config: FlixLauncherConfig;
  onExportBackup: () => void;
  onImportBackup: (rawJson: string) => void;
  onResetDefaults: () => void;
}> = ({ theme, config, onExportBackup, onImportBackup, onResetDefaults }) => {
  const fileRef = useRef<HTMLInputElement | null>(null);

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const text = await file.text();
    onImportBackup(text);
  };

  return (
    <div className="space-y-5 max-w-2xl">
      <div>
        <h3 className="text-lg font-bold">Backup & Restauração Completa</h3>
        <p className="text-sm mt-1" style={{ color: theme.muted }}>
          Salve todas as suas configurações, temas, ícones favoritos, perfis e fileiras de addons em um arquivo JSON para levar para outra TV Box ou restaurar após reinstalação.
        </p>
      </div>

      <input
        ref={fileRef}
        type="file"
        accept=".json,application/json"
        className="hidden"
        onChange={handleFile}
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <button
          type="button"
          onClick={onExportBackup}
          className="p-5 rounded-2xl text-left flex flex-col gap-3 transition-transform hover:scale-[1.02]"
          style={tvCardStyle(theme, true)}
        >
          <Download className="w-6 h-6" style={{ color: theme.accent }} />
          <div>
            <div className="text-base font-bold">Exportar Backup (.json)</div>
            <div className="text-xs mt-1" style={{ color: theme.muted }}>
              Inclui {config.profiles.length} perfis, {config.customAddonRows.length} addons e todas as preferências Flix.
            </div>
          </div>
        </button>

        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          className="p-5 rounded-2xl text-left flex flex-col gap-3 transition-transform hover:scale-[1.02]"
          style={tvCardStyle(theme, false)}
        >
          <Upload className="w-6 h-6" style={{ color: theme.accent }} />
          <div>
            <div className="text-base font-bold">Restaurar Backup (.json)</div>
            <div className="text-xs mt-1" style={{ color: theme.muted }}>
              Importe um arquivo de backup gerado anteriormente pelo KPlayer TV.
            </div>
          </div>
        </button>
      </div>

      <div
        className="p-4 rounded-xl flex items-center justify-between gap-4"
        style={tvCardStyle(theme, false)}
      >
        <div>
          <div className="text-sm font-semibold">Restaurar configurações padrão da v0.0.2</div>
          <div className="text-xs mt-0.5" style={{ color: theme.muted }}>
            Retorna tema Cinema, ícones circulares, relógio Duo e arco solar aos padrões.
          </div>
        </div>
        <button
          type="button"
          onClick={onResetDefaults}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-bold whitespace-nowrap shrink-0 bg-red-500/15 text-red-400 hover:bg-red-500/25"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Restaurar ({DEFAULT_FLIX_CONFIG.lookTheme})
        </button>
      </div>
    </div>
  );
};
