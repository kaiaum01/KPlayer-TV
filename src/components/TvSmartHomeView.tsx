import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AirVent,
  Clock,
  Fan,
  Film,
  Lightbulb,
  LogOut,
  Pin,
  Plug,
  Power,
  PowerOff,
  QrCode,
  Radar,
  RefreshCw,
  Sliders,
  Sun,
  Thermometer,
  Tv,
  Wifi,
  WifiOff,
  X,
  Zap,
} from 'lucide-react';
import type { KpTheme } from '../themes';
import type { SmartDevice, SmartDeviceSpec } from '../types';
import { rgbToRgba, tvCardStyle, tvPanelStyle } from './TvMediaVisuals';

interface TvSmartHomeViewProps {
  theme: KpTheme;
  notify: (msg: string) => void;
  homePinnedIds?: string[];
  onToggleHomePin?: (deviceId: string) => void;
  onDevicesChange?: (devices: SmartDevice[]) => void;
}

type CategoryFilter = 'all' | 'lighting' | 'power' | 'climate' | 'sensors';

const LIGHTING_CATS = new Set(['dj', 'dd', 'fwd', 'xdd', 'dc']);
const POWER_CATS = new Set(['cz', 'pc', 'kg', 'tdq']);
const CLIMATE_CATS = new Set(['kt', 'wk', 'fs', 'cl']);
const SENSOR_CATS = new Set(['wsdcg', 'pir', 'mcs', 'ywbj', 'sp']);

const COLOR_PRESETS: Array<{ label: string; hex: string; h: number; s: number; v: number }> = [
  { label: 'Quente', hex: '#ffb35c', h: 32, s: 650, v: 900 },
  { label: 'Cinema', hex: '#e50914', h: 357, s: 960, v: 760 },
  { label: 'Oceano', hex: '#0ea5e9', h: 199, s: 940, v: 850 },
  { label: 'Violeta', hex: '#8b5cf6', h: 258, s: 900, v: 820 },
  { label: 'Esmeralda', hex: '#10b981', h: 160, s: 900, v: 820 },
  { label: 'Dourado', hex: '#f59e0b', h: 38, s: 950, v: 920 },
];

const TIMER_OPTIONS = [
  { label: 'Off', seconds: 0 },
  { label: '15 min', seconds: 900 },
  { label: '30 min', seconds: 1800 },
  { label: '1 hora', seconds: 3600 },
  { label: '2 horas', seconds: 7200 },
];

function getDeviceIcon(category: string) {
  const c = category.toLowerCase();
  if (LIGHTING_CATS.has(c)) return Lightbulb;
  if (POWER_CATS.has(c)) return Plug;
  if (c === 'kt' || c === 'wk') return AirVent;
  if (c === 'fs') return Fan;
  if (c === 'wnykq') return Tv;
  if (SENSOR_CATS.has(c)) return Thermometer;
  return Zap;
}

function getDpValue(device: SmartDevice, codes: string[]): boolean | number | string | undefined {
  for (const code of codes) {
    const found = device.status.find((s) => s.code === code);
    if (found !== undefined) return found.value;
  }
  return undefined;
}

function getDpCode(device: SmartDevice, codes: string[]): string | null {
  for (const code of codes) {
    if (device.status.some((s) => s.code === code)) return code;
  }
  return null;
}

export const TvSmartHomeView: React.FC<TvSmartHomeViewProps> = ({
  theme,
  notify,
  homePinnedIds = [],
  onToggleHomePin,
  onDevicesChange,
}) => {
  const [devices, setDevices] = useState<SmartDevice[]>([]);
  const [cloudConfigured, setCloudConfigured] = useState(false);
  const [region, setRegion] = useState('us');
  const [loading, setLoading] = useState(true);
  const [scanning, setScanning] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [filter, setFilter] = useState<CategoryFilter>('all');
  const [selectedId, setSelectedId] = useState<string>('');
  const [spec, setSpec] = useState<SmartDeviceSpec | null>(null);
  const [busyId, setBusyId] = useState<string>('');
  const [bulkBusy, setBulkBusy] = useState(false);

  // Local LAN key cache in browser memory (only for LAN-only devices without Cloud)
  const [lanKeyInput, setLanKeyInput] = useState('');
  const [localKeys, setLocalKeys] = useState<Record<string, string>>({});

  // Custom DP command fields for advanced configuration
  const [customDpCode, setCustomDpCode] = useState('');
  const [customDpVal, setCustomDpVal] = useState('');

  // Smart Life / Tuya QR Code Login state
  const [qrConnected, setQrConnected] = useState(false);
  const [qrAccountCode, setQrAccountCode] = useState('');
  const [showQrPanel, setShowQrPanel] = useState(false);
  const [qrUserCodeInput, setQrUserCodeInput] = useState('');
  const [qrToken, setQrToken] = useState('');
  const [qrDataUrl, setQrDataUrl] = useState('');
  const [qrBusy, setQrBusy] = useState(false);
  const [qrStatusText, setQrStatusText] = useState('');

  const fetchDevices = useCallback(
    async (runScan: boolean) => {
      if (runScan) setScanning(true);
      else setLoading(true);
      setErrorMsg('');
      try {
        const resp = await fetch(runScan ? '/api/tuya/scan' : '/api/tuya/devices', {
          method: runScan ? 'POST' : 'GET',
        });
        const data = (await resp.json()) as {
          devices?: SmartDevice[];
          cloudConfigured?: boolean;
          qrConnected?: boolean;
          qrUserCode?: string;
          region?: string;
          error?: string;
        };
        const list = Array.isArray(data.devices) ? data.devices : [];
        setDevices(list);
        onDevicesChange?.(list);
        setCloudConfigured(Boolean(data.cloudConfigured));
        setQrConnected(Boolean(data.qrConnected));
        if (data.qrUserCode) setQrAccountCode(data.qrUserCode);
        if (data.region) setRegion(data.region);
        if (data.error) setErrorMsg(data.error);
        if (list.length > 0 && !list.some((d) => d.id === selectedId)) {
          setSelectedId(list[0].id);
        }
        if (runScan) {
          notify(
            list.length > 0
              ? `${list.length} dispositivo(s) Tuya Smart identificado(s).`
              : 'Varredura concluída — nenhum dispositivo Tuya encontrado na rede atual.'
          );
        }
      } catch {
        setErrorMsg('Falha ao comunicar com o serviço Tuya Smart.');
      } finally {
        setLoading(false);
        setScanning(false);
      }
    },
    [notify, selectedId]
  );

  useEffect(() => {
    void fetchDevices(false);
  }, []);

  const handleStartQr = useCallback(async () => {
    const code = qrUserCodeInput.trim();
    if (!code) {
      setQrStatusText('Digite o Código do Usuário do app Smart Life (ex: BabZw6W).');
      return;
    }
    setQrBusy(true);
    setQrStatusText('Gerando QR Code oficial da Tuya...');
    try {
      const resp = await fetch('/api/tuya/qr/start', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userCode: code }),
      });
      const data = (await resp.json()) as {
        success?: boolean;
        token?: string;
        qrDataUrl?: string;
        userCode?: string;
        error?: string;
      };
      if (!resp.ok || !data.success || !data.token || !data.qrDataUrl) {
        setQrStatusText(data.error || 'Falha ao gerar QR Code.');
        setQrToken('');
        setQrDataUrl('');
        return;
      }
      setQrToken(data.token);
      setQrDataUrl(data.qrDataUrl);
      setQrStatusText('Escaneie o QR Code com o app Smart Life (Eu → ícone de scanner no topo direito) e confirme.');
    } catch {
      setQrStatusText('Erro de rede ao gerar QR Code.');
    } finally {
      setQrBusy(false);
    }
  }, [qrUserCodeInput]);

  const handlePollQrOnce = useCallback(async () => {
    if (!qrToken || !qrUserCodeInput.trim()) return;
    try {
      const resp = await fetch('/api/tuya/qr/poll', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token: qrToken, userCode: qrUserCodeInput.trim() }),
      });
      const data = (await resp.json()) as {
        loggedIn?: boolean;
        pending?: boolean;
        userCode?: string;
        error?: string;
      };
      if (data.loggedIn) {
        setQrConnected(true);
        setQrAccountCode(data.userCode || qrUserCodeInput.trim());
        setQrToken('');
        setQrDataUrl('');
        setShowQrPanel(false);
        setQrStatusText('');
        notify('Conta Smart Life conectada via QR Code! Sincronizando dispositivos...');
        void fetchDevices(false);
      } else if (data.error && !data.pending) {
        setQrToken('');
        setQrDataUrl('');
        setQrStatusText(data.error);
      }
    } catch {
      // Keep polling on transient glitch
    }
  }, [fetchDevices, notify, qrToken, qrUserCodeInput]);

  useEffect(() => {
    if (!showQrPanel || !qrToken) return;
    const timer = window.setInterval(() => {
      void handlePollQrOnce();
    }, 2500);
    return () => window.clearInterval(timer);
  }, [showQrPanel, qrToken, handlePollQrOnce]);

  const handleLogoutQr = useCallback(async () => {
    await fetch('/api/tuya/qr/logout', { method: 'POST' }).catch(() => undefined);
    setQrConnected(false);
    setQrAccountCode('');
    notify('Conta Smart Life desconectada.');
    void fetchDevices(false);
  }, [fetchDevices, notify]);

  const selectedDevice = useMemo(
    () => devices.find((d) => d.id === selectedId) || null,
    [devices, selectedId]
  );

  useEffect(() => {
    if (!selectedDevice || selectedDevice.source === 'lan') {
      setSpec(null);
      return;
    }
    let cancelled = false;
    fetch(`/api/tuya/devices/${encodeURIComponent(selectedDevice.id)}/spec`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data: SmartDeviceSpec | null) => {
        if (!cancelled && data && Array.isArray(data.functions)) {
          setSpec(data);
        }
      })
      .catch(() => {
        if (!cancelled) setSpec(null);
      });
    return () => {
      cancelled = true;
    };
  }, [selectedDevice?.id, selectedDevice?.source]);

  const sendCommands = useCallback(
    async (device: SmartDevice, commands: Array<{ code: string; value: unknown }>, feedbackLabel?: string) => {
      setBusyId(device.id);
      try {
        const lanKey = localKeys[device.id];
        const body: Record<string, unknown> = { commands };
        if (device.source === 'lan' && device.ip && lanKey) {
          body.lanIp = device.ip;
          body.localKey = lanKey;
        }
        const resp = await fetch(`/api/tuya/devices/${encodeURIComponent(device.id)}/commands`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        });
        const json = (await resp.json()) as { success?: boolean; error?: string };
        if (!resp.ok || !json.success) {
          notify(json.error || `Falha ao controlar ${device.name}.`);
          return;
        }

        // Optimistic update of device status
        setDevices((prev) =>
          prev.map((d) => {
            if (d.id !== device.id) return d;
            const nextStatus = [...d.status];
            let nextIsOn = d.isOn;
            for (const cmd of commands) {
              if (
                typeof cmd.value === 'boolean' ||
                typeof cmd.value === 'number' ||
                typeof cmd.value === 'string'
              ) {
                const idx = nextStatus.findIndex((s) => s.code === cmd.code);
                if (idx >= 0) nextStatus[idx] = { code: cmd.code, value: cmd.value };
                else nextStatus.push({ code: cmd.code, value: cmd.value });
                if (cmd.code === d.powerDpCode && typeof cmd.value === 'boolean') {
                  nextIsOn = cmd.value;
                }
              }
            }
            return { ...d, isOn: nextIsOn, status: nextStatus };
          })
        );
        if (feedbackLabel) notify(feedbackLabel);
      } catch {
        notify(`Erro de rede ao enviar comando para ${device.name}.`);
      } finally {
        setBusyId('');
      }
    },
    [localKeys, notify]
  );

  const handleBulkPower = useCallback(
    async (power: boolean, categories?: string[], label?: string) => {
      setBulkBusy(true);
      try {
        const resp = await fetch('/api/tuya/devices/bulk-power', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ power, categories }),
        });
        const json = (await resp.json()) as { success?: boolean; affected?: number; error?: string };
        if (!resp.ok || !json.success) {
          notify(json.error || 'Não foi possível executar ação em massa.');
          return;
        }
        notify(label || `${json.affected ?? 0} dispositivo(s) atualizado(s).`);
        void fetchDevices(false);
      } catch {
        notify('Erro ao executar ação em massa nos dispositivos.');
      } finally {
        setBulkBusy(false);
      }
    },
    [fetchDevices, notify]
  );

  const filteredDevices = useMemo(() => {
    return devices.filter((d) => {
      const c = d.category.toLowerCase();
      if (filter === 'lighting') return LIGHTING_CATS.has(c);
      if (filter === 'power') return POWER_CATS.has(c);
      if (filter === 'climate') return CLIMATE_CATS.has(c);
      if (filter === 'sensors') return SENSOR_CATS.has(c);
      return true;
    });
  }, [devices, filter]);

  const activeCount = useMemo(() => devices.filter((d) => d.isOn).length, [devices]);

  const brightCode = selectedDevice
    ? getDpCode(selectedDevice, ['bright_value_v2', 'bright_value']) ||
      (LIGHTING_CATS.has(selectedDevice.category.toLowerCase()) ? 'bright_value_v2' : null)
    : null;
  const brightRaw = selectedDevice && brightCode ? Number(getDpValue(selectedDevice, [brightCode]) ?? 500) : 500;
  const brightMax = brightCode === 'bright_value' ? 255 : 1000;
  const brightPct = Math.round(Math.min(100, Math.max(1, (brightRaw / brightMax) * 100)));

  const tempCode = selectedDevice
    ? getDpCode(selectedDevice, ['temp_value_v2', 'temp_value']) ||
      (LIGHTING_CATS.has(selectedDevice.category.toLowerCase()) ? 'temp_value_v2' : null)
    : null;
  const tempRaw = selectedDevice && tempCode ? Number(getDpValue(selectedDevice, [tempCode]) ?? 500) : 500;
  const tempMax = tempCode === 'temp_value' ? 255 : 1000;
  const tempPct = Math.round(Math.min(100, Math.max(0, (tempRaw / tempMax) * 100)));

  const acTempCode = selectedDevice
    ? getDpCode(selectedDevice, ['temp_set', 'temp_set_f']) ||
      (selectedDevice.category === 'kt' || selectedDevice.category === 'wk' ? 'temp_set' : null)
    : null;
  const acTempVal = selectedDevice && acTempCode ? Number(getDpValue(selectedDevice, [acTempCode]) ?? 22) : 22;

  const timerCode = selectedDevice
    ? getDpCode(selectedDevice, ['countdown_1', 'countdown']) || 'countdown_1'
    : 'countdown_1';
  const timerRaw = selectedDevice ? Number(getDpValue(selectedDevice, ['countdown_1', 'countdown']) ?? 0) : 0;

  const extraSwitches = useMemo(() => {
    if (!selectedDevice) return [];
    return selectedDevice.status.filter(
      (s) => s.code.startsWith('switch') && typeof s.value === 'boolean' && s.code !== selectedDevice.powerDpCode
    );
  }, [selectedDevice]);

  return (
    <div className="h-full overflow-y-auto px-6 md:px-10 py-6 space-y-6">
      {/* Header & Quick Scene Actions */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em]" style={{ color: theme.accent }}>
            Tuya Smart · Smart Life IoT
          </p>
          <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight mt-1">
            Casa Inteligente
          </h1>
          <p className="text-sm mt-1" style={{ color: theme.muted }}>
            Identifique dispositivos smart na rede Wi-Fi ou na nuvem Tuya, ligue, desligue e ajuste configurações pela TV.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {qrConnected ? (
            <button
              type="button"
              onClick={() => void handleLogoutQr()}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold transition-transform hover:scale-[1.02]"
              style={tvCardStyle(theme, true)}
            >
              <LogOut className="w-4 h-4 text-emerald-400" />
              Smart Life ({qrAccountCode || 'QR'}) · Sair
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setShowQrPanel((v) => !v)}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold transition-transform hover:scale-[1.02]"
              style={{
                backgroundColor: theme.accent,
                color: theme.isLight ? '#ffffff' : '#080a0c',
              }}
            >
              <QrCode className="w-4 h-4" />
              Conectar via QR Code
            </button>
          )}

          <button
            type="button"
            disabled={scanning}
            onClick={() => void fetchDevices(true)}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold transition-transform hover:scale-[1.02] disabled:opacity-60"
            style={
              qrConnected
                ? { backgroundColor: theme.accent, color: theme.isLight ? '#ffffff' : '#080a0c' }
                : tvCardStyle(theme, false)
            }
          >
            {scanning ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Radar className="w-4 h-4" />}
            {scanning ? 'Escaneando rede...' : 'Identificar Dispositivos'}
          </button>

          <button
            type="button"
            disabled={bulkBusy || devices.length === 0}
            onClick={() =>
              void handleBulkPower(
                false,
                Array.from(LIGHTING_CATS),
                'Modo Cinema ativado — luzes desligadas.'
              )
            }
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold transition-transform hover:scale-[1.02] disabled:opacity-45"
            style={tvCardStyle(theme, false)}
          >
            <Film className="w-4 h-4" style={{ color: theme.accent }} />
            Modo Cinema
          </button>

          <button
            type="button"
            disabled={bulkBusy || devices.length === 0}
            onClick={() => void handleBulkPower(false, undefined, 'Todos os dispositivos desligados.')}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold transition-transform hover:scale-[1.02] disabled:opacity-45"
            style={tvCardStyle(theme, false)}
          >
            <PowerOff className="w-4 h-4 text-rose-400" />
            Desligar Tudo
          </button>
        </div>
      </div>

      {/* Smart Life / Tuya QR Code Login Drawer */}
      {showQrPanel && !qrConnected && (
        <div
          className="p-6 rounded-2xl grid grid-cols-1 md:grid-cols-12 gap-6 items-center"
          style={tvPanelStyle(theme, true)}
        >
          <div className="md:col-span-7 space-y-3.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <QrCode className="w-5 h-5" style={{ color: theme.accent }} />
                <h2 className="text-lg font-extrabold">Login Smart Life / Tuya por QR Code</h2>
              </div>
              <button
                type="button"
                onClick={() => {
                  setShowQrPanel(false);
                  setQrToken('');
                }}
                className="p-1.5 rounded-lg opacity-75 hover:opacity-100"
                aria-label="Fechar painel QR"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-sm" style={{ color: theme.muted }}>
              1. No celular, abra o app <strong style={{ color: theme.text }}>Smart Life</strong> →{' '}
              <strong style={{ color: theme.text }}>Eu → Configurações → Conta e Segurança</strong> e copie o{' '}
              <strong style={{ color: theme.text }}>Código do Usuário</strong>.
              <br />
              2. Digite o código abaixo, clique em <strong style={{ color: theme.text }}>Gerar QR Code</strong> e escaneie com o leitor do app Smart Life.
            </p>
            <div className="flex flex-wrap gap-2.5">
              <input
                type="text"
                value={qrUserCodeInput}
                onChange={(e) => setQrUserCodeInput(e.target.value.trim())}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') void handleStartQr();
                }}
                placeholder="Código do Usuário (ex: BabZw6W)"
                maxLength={32}
                className="flex-1 min-w-[210px] px-4 py-2.5 rounded-xl text-sm font-mono bg-black/35 border border-white/15 outline-none"
              />
              <button
                type="button"
                disabled={qrBusy}
                onClick={() => void handleStartQr()}
                className="px-5 py-2.5 rounded-xl text-sm font-bold disabled:opacity-55"
                style={{
                  backgroundColor: theme.accent,
                  color: theme.isLight ? '#ffffff' : '#080a0c',
                }}
              >
                {qrBusy ? 'Gerando...' : qrDataUrl ? 'Novo QR Code' : 'Gerar QR Code'}
              </button>
              {qrToken && (
                <button
                  type="button"
                  onClick={() => void handlePollQrOnce()}
                  className="px-4 py-2.5 rounded-xl text-sm font-semibold"
                  style={tvCardStyle(theme, false)}
                >
                  Já Escaneei
                </button>
              )}
            </div>
            {qrStatusText && (
              <p className="text-xs font-medium" style={{ color: theme.accent }}>
                {qrStatusText}
              </p>
            )}
          </div>

          <div className="md:col-span-5 flex flex-col items-center justify-center">
            {qrDataUrl ? (
              <div className="p-3.5 rounded-2xl bg-white shadow-xl flex flex-col items-center gap-2">
                <img
                  src={qrDataUrl}
                  alt="QR Code de login Smart Life"
                  className="w-52 h-52 object-contain"
                />
                <span className="text-[11px] font-bold text-zinc-800 tracking-wide">
                  Aguardando leitura no Smart Life...
                </span>
              </div>
            ) : (
              <div
                className="w-52 h-52 rounded-2xl border border-dashed flex flex-col items-center justify-center gap-2 text-center p-4"
                style={{ borderColor: rgbToRgba(theme.text, 0.2), color: theme.muted }}
              >
                <QrCode className="w-10 h-10 opacity-50" />
                <span className="text-xs">Digite seu Código do Usuário para gerar o QR Code</span>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Category Filter + Connection Summary Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-1">
        <div className="flex flex-wrap items-center gap-2">
          {(
            [
              { id: 'all', label: `Todos (${devices.length})` },
              { id: 'lighting', label: 'Iluminação' },
              { id: 'power', label: 'Tomadas & Interruptores' },
              { id: 'climate', label: 'Clima & Cortinas' },
              { id: 'sensors', label: 'Sensores' },
            ] as Array<{ id: CategoryFilter; label: string }>
          ).map((cat) => {
            const active = filter === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setFilter(cat.id)}
                className="px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors"
                style={{
                  backgroundColor: active ? theme.accent : rgbToRgba(theme.text, 0.08),
                  color: active ? (theme.isLight ? '#ffffff' : '#080a0c') : theme.text,
                }}
              >
                {cat.label}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-4 text-xs tabular-nums" style={{ color: theme.muted }}>
          <span>
            Ligados: <strong style={{ color: theme.text }}>{activeCount}</strong> / {devices.length}
          </span>
          <span>
            Tuya Cloud:{' '}
            <strong style={{ color: cloudConfigured ? theme.accent : theme.muted }}>
              {cloudConfigured ? `Conectado (${region.toUpperCase()})` : 'Modo LAN Local'}
            </strong>
          </span>
        </div>
      </div>

      {errorMsg && (
        <div
          className="px-4 py-3 rounded-xl text-sm border"
          style={{
            backgroundColor: rgbToRgba('#f59e0b', 0.12),
            borderColor: rgbToRgba('#f59e0b', 0.35),
            color: theme.text,
          }}
        >
          {errorMsg}
        </div>
      )}

      {/* Main 2-Pane TV Layout: Device Grid + Live Configuration Inspector */}
      {loading ? (
        <div className="py-16 flex flex-col items-center justify-center gap-3" style={{ color: theme.muted }}>
          <RefreshCw className="w-7 h-7 animate-spin" style={{ color: theme.accent }} />
          <span className="text-sm font-medium">Procurando dispositivos Tuya Smart...</span>
        </div>
      ) : filteredDevices.length === 0 ? (
        <div className="p-8 rounded-2xl max-w-3xl space-y-4" style={tvPanelStyle(theme, false)}>
          <div className="flex items-center gap-3">
            <div
              className="w-12 h-12 rounded-xl flex items-center justify-center shrink-0"
              style={{ backgroundColor: rgbToRgba(theme.accent, 0.16) }}
            >
              <Radar className="w-6 h-6" style={{ color: theme.accent }} />
            </div>
            <div>
              <h2 className="text-lg font-bold">Nenhum dispositivo smart detectado ainda</h2>
              <p className="text-sm" style={{ color: theme.muted }}>
                O KPlayer TV suporta descoberta local na rede Wi-Fi (UDP 6666/6667) e integração oficial com a plataforma Tuya IoT Cloud.
              </p>
            </div>
          </div>

          <div className="grid md:grid-cols-2 gap-4 pt-2 text-sm">
            <div className="p-4 rounded-xl space-y-2" style={tvCardStyle(theme, false)}>
              <p className="font-bold">1. Login Rápido via QR Code (Recomendado)</p>
              <p style={{ color: theme.muted }}>
                Clique em <strong style={{ color: theme.text }}>Conectar via QR Code</strong>, informe o{' '}
                <strong style={{ color: theme.text }}>Código do Usuário</strong> que aparece em{' '}
                <em>Smart Life → Conta e Segurança</em> e escaneie o QR Code na tela da TV.
              </p>
              {!qrConnected && (
                <button
                  type="button"
                  onClick={() => setShowQrPanel(true)}
                  className="mt-1 px-3.5 py-2 rounded-lg text-xs font-bold inline-flex items-center gap-1.5"
                  style={{
                    backgroundColor: theme.accent,
                    color: theme.isLight ? '#ffffff' : '#080a0c',
                  }}
                >
                  <QrCode className="w-3.5 h-3.5" />
                  Abrir Login por QR Code
                </button>
              )}
            </div>
            <div className="p-4 rounded-xl space-y-1.5" style={tvCardStyle(theme, false)}>
              <p className="font-bold">2. Descoberta Local na Rede Wi-Fi (TV Box)</p>
              <p style={{ color: theme.muted }}>
                Com a TV Box no mesmo Wi-Fi das suas lâmpadas, tomadas e interruptores Tuya/Smart Life, clique em{' '}
                <strong style={{ color: theme.text }}>Identificar Dispositivos</strong> para detectar automaticamente na rede local.
              </p>
            </div>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          {/* Left: 10-Foot Focusable Device Grid */}
          <div className="xl:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
            {filteredDevices.map((dev) => {
              const Icon = getDeviceIcon(dev.category);
              const isSelected = dev.id === selectedId;
              const isBusy = busyId === dev.id;
              const devBright = getDpValue(dev, ['bright_value_v2', 'bright_value']);
              const devTemp = getDpValue(dev, ['temp_current', 'va_temperature', 'temp_set']);
              return (
                <div
                  key={dev.id}
                  role="button"
                  tabIndex={0}
                  onClick={() => setSelectedId(dev.id)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setSelectedId(dev.id);
                    }
                  }}
                  className="p-5 rounded-2xl cursor-pointer transition-all flex flex-col justify-between gap-4 outline-none focus-visible:ring-2"
                  style={{
                    ...tvCardStyle(theme, isSelected),
                    borderColor: isSelected
                      ? theme.accent
                      : dev.isOn
                      ? rgbToRgba(theme.accent, 0.35)
                      : undefined,
                  }}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className="w-12 h-12 rounded-xl flex items-center justify-center shrink-0 transition-colors"
                        style={{
                          backgroundColor: dev.isOn
                            ? rgbToRgba(theme.accent, 0.22)
                            : rgbToRgba(theme.text, 0.08),
                        }}
                      >
                        <Icon
                          className="w-6 h-6"
                          style={{ color: dev.isOn ? theme.accent : theme.muted }}
                        />
                      </div>
                      <div className="min-w-0">
                        <h3 className="font-bold text-base truncate">{dev.name}</h3>
                        <p className="text-xs truncate" style={{ color: theme.muted }}>
                          {dev.categoryLabel}
                          {dev.ip ? ` · ${dev.ip}` : ''}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={isBusy || !dev.online}
                      onClick={(e) => {
                        e.stopPropagation();
                        void sendCommands(
                          dev,
                          [{ code: dev.powerDpCode, value: !dev.isOn }],
                          `${dev.name}: ${!dev.isOn ? 'Ligado' : 'Desligado'}`
                        );
                      }}
                      className="w-11 h-11 rounded-full flex items-center justify-center shrink-0 transition-transform hover:scale-105 disabled:opacity-45"
                      style={{
                        backgroundColor: dev.isOn ? theme.accent : rgbToRgba(theme.text, 0.12),
                        color: dev.isOn ? (theme.isLight ? '#ffffff' : '#080a0c') : theme.text,
                      }}
                      aria-label={dev.isOn ? `Desligar ${dev.name}` : `Ligar ${dev.name}`}
                      title={dev.isOn ? 'Desligar' : 'Ligar'}
                    >
                      {isBusy ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Power className="w-5 h-5" />}
                    </button>
                  </div>

                  <div className="flex items-center justify-between gap-2 text-xs pt-2 border-t" style={{ borderColor: rgbToRgba(theme.text, 0.08) }}>
                    <span className="flex items-center gap-1.5" style={{ color: dev.online ? theme.muted : '#f87171' }}>
                      {dev.online ? <Wifi className="w-3.5 h-3.5" /> : <WifiOff className="w-3.5 h-3.5" />}
                      {dev.online ? (dev.isOn ? 'Ligado' : 'Desligado') : 'Offline'}
                      {devBright !== undefined && dev.isOn
                        ? ` · ${Math.round((Number(devBright) / (Number(devBright) > 255 ? 1000 : 255)) * 100)}%`
                        : ''}
                      {devTemp !== undefined ? ` · ${devTemp}°` : ''}
                    </span>
                    <div className="flex items-center gap-2.5 shrink-0">
                      {onToggleHomePin && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onToggleHomePin(dev.id);
                          }}
                          className="inline-flex items-center gap-1 font-semibold hover:opacity-85 transition-opacity"
                          style={{
                            color: homePinnedIds.includes(dev.id) ? theme.accent : theme.muted,
                          }}
                          title={
                            homePinnedIds.includes(dev.id)
                              ? 'Remover botão da tela inicial'
                              : 'Colocar botão Liga/Desliga na tela inicial'
                          }
                        >
                          <Pin className="w-3.5 h-3.5" />
                          {homePinnedIds.includes(dev.id) ? 'Na inicial' : 'Fixar'}
                        </button>
                      )}
                      <span className="flex items-center gap-1 font-semibold" style={{ color: theme.accent }}>
                        <Sliders className="w-3.5 h-3.5" />
                        Configurar
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Right: Device Configuration Panel */}
          {selectedDevice && (
            <div className="xl:col-span-5 p-6 rounded-2xl space-y-5" style={tvPanelStyle(theme, true)}>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: theme.accent }}>
                    Configurações do Dispositivo
                  </p>
                  <h2 className="text-xl font-extrabold mt-0.5">{selectedDevice.name}</h2>
                  <p className="text-xs mt-0.5 font-mono" style={{ color: theme.muted }}>
                    ID: {selectedDevice.id} · {selectedDevice.source.toUpperCase()}
                    {selectedDevice.protocolVersion ? ` v${selectedDevice.protocolVersion}` : ''}
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {onToggleHomePin && (
                    <button
                      type="button"
                      onClick={() => onToggleHomePin(selectedDevice.id)}
                      className="px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 shrink-0"
                      style={tvCardStyle(theme, homePinnedIds.includes(selectedDevice.id))}
                    >
                      <Pin
                        className="w-3.5 h-3.5"
                        style={{
                          color: homePinnedIds.includes(selectedDevice.id) ? theme.accent : theme.muted,
                        }}
                      />
                      {homePinnedIds.includes(selectedDevice.id) ? 'Na inicial' : 'Fixar na inicial'}
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={busyId === selectedDevice.id}
                    onClick={() =>
                      void sendCommands(
                        selectedDevice,
                        [{ code: selectedDevice.powerDpCode, value: !selectedDevice.isOn }],
                        `${selectedDevice.name}: ${!selectedDevice.isOn ? 'Ligado' : 'Desligado'}`
                      )
                    }
                    className="px-4 py-2 rounded-xl text-sm font-bold flex items-center gap-2 shrink-0"
                    style={{
                      backgroundColor: selectedDevice.isOn ? theme.accent : rgbToRgba(theme.text, 0.12),
                      color: selectedDevice.isOn ? (theme.isLight ? '#ffffff' : '#080a0c') : theme.text,
                    }}
                  >
                    <Power className="w-4 h-4" />
                    {selectedDevice.isOn ? 'Desligar' : 'Ligar'}
                  </button>
                </div>
              </div>

              {/* LAN Local Key Setup for LAN-only devices */}
              {selectedDevice.source === 'lan' && (
                <div className="p-4 rounded-xl space-y-2.5" style={tvCardStyle(theme, false)}>
                  <p className="text-xs font-bold">Chave Local LAN (Protocolo Tuya 3.3 · Porta 6668)</p>
                  <p className="text-xs" style={{ color: theme.muted }}>
                    Dispositivo encontrado na rede local ({selectedDevice.ip}). Informe a Local Key de 16 caracteres para controlar sem nuvem.
                  </p>
                  <div className="flex gap-2">
                    <input
                      type="password"
                      value={lanKeyInput}
                      onChange={(e) => setLanKeyInput(e.target.value)}
                      placeholder="Local Key (16 caracteres)"
                      maxLength={16}
                      className="flex-1 px-3 py-2 rounded-lg text-xs font-mono bg-black/30 border border-white/15 outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        if (lanKeyInput.trim().length !== 16) {
                          notify('A Local Key Tuya precisa ter 16 caracteres.');
                          return;
                        }
                        setLocalKeys((prev) => ({ ...prev, [selectedDevice.id]: lanKeyInput.trim() }));
                        setLanKeyInput('');
                        notify('Local Key salva na sessão para controle LAN.');
                      }}
                      className="px-3.5 py-2 rounded-lg text-xs font-bold"
                      style={{
                        backgroundColor: theme.accent,
                        color: theme.isLight ? '#ffffff' : '#080a0c',
                      }}
                    >
                      Aplicar
                    </button>
                  </div>
                </div>
              )}

              {/* Extra Multi-Gang Switches (e.g., switch_2, switch_3, switch_usb1) */}
              {extraSwitches.length > 0 && (
                <div className="space-y-2">
                  <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: theme.muted }}>
                    Canais / Tomadas Adicionais
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    {extraSwitches.map((sw) => (
                      <button
                        key={sw.code}
                        type="button"
                        onClick={() =>
                          void sendCommands(
                            selectedDevice,
                            [{ code: sw.code, value: !sw.value }],
                            `${sw.code}: ${!sw.value ? 'Ligado' : 'Desligado'}`
                          )
                        }
                        className="px-3 py-2.5 rounded-xl text-xs font-semibold flex items-center justify-between"
                        style={tvCardStyle(theme, Boolean(sw.value))}
                      >
                        <span className="truncate">{sw.code}</span>
                        <span style={{ color: sw.value ? theme.accent : theme.muted }}>
                          {sw.value ? 'ON' : 'OFF'}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Lighting Controls: Brightness, Color Temperature & RGB Presets */}
              {brightCode && (
                <div className="space-y-4">
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs font-semibold">
                      <span className="flex items-center gap-1.5">
                        <Sun className="w-4 h-4" style={{ color: theme.accent }} />
                        Brilho
                      </span>
                      <span className="tabular-nums">{brightPct}%</span>
                    </div>
                    <input
                      type="range"
                      min={1}
                      max={100}
                      value={brightPct}
                      onChange={(e) => {
                        const pct = Number(e.target.value);
                        const val = Math.max(10, Math.round((pct / 100) * brightMax));
                        void sendCommands(selectedDevice, [
                          { code: selectedDevice.powerDpCode, value: true },
                          { code: brightCode, value: val },
                        ]);
                      }}
                      className="w-full accent-current cursor-pointer"
                      style={{ color: theme.accent }}
                    />
                  </div>

                  {tempCode && (
                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-xs font-semibold">
                        <span>Temperatura de Cor (Quente ↔ Fria)</span>
                        <span className="tabular-nums">{tempPct}%</span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={100}
                        value={tempPct}
                        onChange={(e) => {
                          const pct = Number(e.target.value);
                          const val = Math.round((pct / 100) * tempMax);
                          void sendCommands(selectedDevice, [
                            { code: 'work_mode', value: 'white' },
                            { code: tempCode, value: val },
                          ]);
                        }}
                        className="w-full accent-current cursor-pointer"
                        style={{ color: theme.accent }}
                      />
                    </div>
                  )}

                  <div className="space-y-2">
                    <p className="text-xs font-semibold">Cores & Clima</p>
                    <div className="grid grid-cols-3 gap-2">
                      {COLOR_PRESETS.map((preset) => (
                        <button
                          key={preset.label}
                          type="button"
                          onClick={() =>
                            void sendCommands(
                              selectedDevice,
                              [
                                { code: selectedDevice.powerDpCode, value: true },
                                { code: 'work_mode', value: 'colour' },
                                {
                                  code: 'colour_data_v2',
                                  value: JSON.stringify({ h: preset.h, s: preset.s, v: preset.v }),
                                },
                              ],
                              `Cor ajustada para ${preset.label}`
                            )
                          }
                          className="px-3 py-2 rounded-xl text-xs font-semibold flex items-center gap-2"
                          style={tvCardStyle(theme, false)}
                        >
                          <span
                            className="w-3.5 h-3.5 rounded-full shrink-0"
                            style={{ backgroundColor: preset.hex }}
                          />
                          <span className="truncate">{preset.label}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* Climate / AC Temperature Control */}
              {acTempCode && (
                <div className="p-4 rounded-xl flex items-center justify-between gap-3" style={tvCardStyle(theme, false)}>
                  <div>
                    <p className="text-xs font-semibold" style={{ color: theme.muted }}>
                      Temperatura Alvo
                    </p>
                    <p className="text-2xl font-extrabold tabular-nums">{acTempVal}°C</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        void sendCommands(
                          selectedDevice,
                          [{ code: acTempCode, value: Math.max(16, acTempVal - 1) }],
                          `Temperatura: ${Math.max(16, acTempVal - 1)}°C`
                        )
                      }
                      className="w-10 h-10 rounded-xl font-bold text-lg"
                      style={tvCardStyle(theme, false)}
                    >
                      −
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        void sendCommands(
                          selectedDevice,
                          [{ code: acTempCode, value: Math.min(30, acTempVal + 1) }],
                          `Temperatura: ${Math.min(30, acTempVal + 1)}°C`
                        )
                      }
                      className="w-10 h-10 rounded-xl font-bold text-lg"
                      style={tvCardStyle(theme, false)}
                    >
                      +
                    </button>
                  </div>
                </div>
              )}

              {/* Countdown Timer */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs font-semibold">
                  <span className="flex items-center gap-1.5">
                    <Clock className="w-4 h-4" style={{ color: theme.accent }} />
                    Temporizador de Desligamento
                  </span>
                  {timerRaw > 0 && (
                    <span className="tabular-nums" style={{ color: theme.accent }}>
                      {Math.ceil(timerRaw / 60)} min restantes
                    </span>
                  )}
                </div>
                <div className="flex flex-wrap gap-2">
                  {TIMER_OPTIONS.map((opt) => (
                    <button
                      key={opt.seconds}
                      type="button"
                      onClick={() =>
                        void sendCommands(
                          selectedDevice,
                          [{ code: timerCode, value: opt.seconds }],
                          opt.seconds === 0
                            ? 'Temporizador cancelado'
                            : `Desligamento programado para ${opt.label}`
                        )
                      }
                      className="px-3 py-1.5 rounded-lg text-xs font-semibold"
                      style={tvCardStyle(theme, timerRaw === opt.seconds && opt.seconds > 0)}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Dynamic Tuya Specification Functions (Enums & Booleans from device) */}
              {spec && spec.functions.length > 0 && (
                <div className="space-y-2.5 pt-2 border-t" style={{ borderColor: rgbToRgba(theme.text, 0.08) }}>
                  <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: theme.muted }}>
                    Funções do Dispositivo ({spec.functions.length})
                  </p>
                  <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                    {spec.functions
                      .filter((fn) => fn.type === 'Enum' && Array.isArray(fn.values.range))
                      .slice(0, 4)
                      .map((fn) => {
                        const range = fn.values.range as string[];
                        const cur = String(getDpValue(selectedDevice, [fn.code]) ?? '');
                        return (
                          <div key={fn.code} className="space-y-1">
                            <p className="text-xs font-semibold">{fn.code}</p>
                            <div className="flex flex-wrap gap-1.5">
                              {range.slice(0, 6).map((opt) => (
                                <button
                                  key={opt}
                                  type="button"
                                  onClick={() =>
                                    void sendCommands(
                                      selectedDevice,
                                      [{ code: fn.code, value: opt }],
                                      `${fn.code} → ${opt}`
                                    )
                                  }
                                  className="px-2.5 py-1 rounded-lg text-xs font-medium"
                                  style={tvCardStyle(theme, cur === opt)}
                                >
                                  {opt}
                                </button>
                              ))}
                            </div>
                          </div>
                        );
                      })}
                  </div>
                </div>
              )}

              {/* Direct Custom DP Setting Dispatch */}
              <div className="space-y-2 pt-2 border-t" style={{ borderColor: rgbToRgba(theme.text, 0.08) }}>
                <p className="text-xs font-semibold" style={{ color: theme.muted }}>
                  Comando de Configuração Avançada (DP)
                </p>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={customDpCode}
                    onChange={(e) => setCustomDpCode(e.target.value)}
                    placeholder="Código (ex: switch_1)"
                    className="w-36 px-3 py-2 rounded-lg text-xs font-mono bg-black/30 border border-white/15 outline-none"
                  />
                  <input
                    type="text"
                    value={customDpVal}
                    onChange={(e) => setCustomDpVal(e.target.value)}
                    placeholder="Valor (true / 500 / eco)"
                    className="flex-1 px-3 py-2 rounded-lg text-xs font-mono bg-black/30 border border-white/15 outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const code = customDpCode.trim();
                      const raw = customDpVal.trim();
                      if (!code || !raw) return;
                      let parsed: boolean | number | string = raw;
                      if (raw === 'true') parsed = true;
                      else if (raw === 'false') parsed = false;
                      else if (!Number.isNaN(Number(raw)) && raw !== '') parsed = Number(raw);
                      void sendCommands(selectedDevice, [{ code, value: parsed }], `Configuração ${code} enviada.`);
                    }}
                    className="px-3.5 py-2 rounded-lg text-xs font-bold"
                    style={{
                      backgroundColor: theme.accent,
                      color: theme.isLight ? '#ffffff' : '#080a0c',
                    }}
                  >
                    Enviar
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
