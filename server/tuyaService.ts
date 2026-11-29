import crypto from 'node:crypto';
import dgram from 'node:dgram';
import net from 'node:net';
import QRCode from 'qrcode';

export type TuyaRegion = 'us' | 'eu' | 'cn' | 'in' | 'we' | 'ue';

const TUYA_ENDPOINTS: Record<TuyaRegion, string> = {
  us: 'https://openapi.tuyaus.com',
  eu: 'https://openapi.tuyaeu.com',
  cn: 'https://openapi.tuyacn.com',
  in: 'https://openapi.tuyain.com',
  we: 'https://openapi-weaz.tuyaeu.com',
  ue: 'https://openapi-ueaz.tuyaus.com',
};

// Public Smart Life / Tuya Device Sharing QR protocol constants
const TUYA_QR_AUTH_HOST = 'https://apigw.iotbing.com';
const TUYA_QR_CLIENT_ID = 'HA_3y9q4ak7g4ephrvke';
const TUYA_QR_SCHEMA = 'haauthorize';
const ALLOWED_TUYA_SHARING_ORIGINS = new Set<string>([
  'https://apigw.iotbing.com',
  'https://apigw.tuyaus.com',
  'https://apigw.tuyaeu.com',
  'https://apigw.tuyacn.com',
  'https://apigw.tuyain.com',
  'https://apigw-weaz.tuyaeu.com',
  'https://apigw-ueaz.tuyaus.com',
]);

// Standard Tuya UDP broadcast decryption key (public protocol constant: md5("yGAdlopoPVldABfn"))
const TUYA_UDP_KEY = crypto.createHash('md5').update('yGAdlopoPVldABfn').digest();
const DEVICE_ID_RE = /^[a-zA-Z0-9_-]{6,64}$/;
const DP_CODE_RE = /^[a-zA-Z0-9_]{1,48}$/;
const USER_CODE_RE = /^[a-zA-Z0-9]{4,32}$/;
const QR_TOKEN_RE = /^[a-zA-Z0-9_-]{8,128}$/;

export interface SmartDeviceDp {
  code: string;
  value: boolean | number | string;
}

export interface SmartDeviceFunctionSpec {
  code: string;
  type: string; // Boolean | Integer | Enum | Json | String
  values: Record<string, unknown>;
  desc?: string;
}

export interface SmartDevice {
  id: string;
  name: string;
  category: string;
  categoryLabel: string;
  productName: string;
  productId?: string;
  online: boolean;
  source: 'cloud' | 'lan' | 'cloud+lan';
  ip?: string;
  protocolVersion?: string;
  isOn: boolean;
  powerDpCode: string;
  status: SmartDeviceDp[];
  icon?: string;
  lastSeenAt: number;
}

export interface SmartDeviceSpec {
  deviceId: string;
  category: string;
  functions: SmartDeviceFunctionSpec[];
  status: SmartDeviceFunctionSpec[];
}

interface TuyaTokenCache {
  accessToken: string;
  uid: string;
  expiresAt: number;
  region: TuyaRegion;
}

interface TuyaQrSession {
  userCode: string;
  uid: string;
  accessToken: string;
  refreshToken: string;
  expireTimeMs: number;
  endpoint: string;
  terminalId: string;
}

let tokenCache: TuyaTokenCache | null = null;
let qrSession: TuyaQrSession | null = null;
let qrRefreshing = false;

const discoveredLanDevices = new Map<
  string,
  {
    id: string;
    ip: string;
    version: string;
    productKey: string;
    lastSeenAt: number;
  }
>();

const CATEGORY_LABELS: Record<string, string> = {
  dj: 'Lâmpada Smart',
  dd: 'Fita LED',
  fwd: 'Luminária',
  xdd: 'Plafon LED',
  dc: 'Luz Decorativa',
  cz: 'Tomada Smart',
  pc: 'Régua de Energia',
  kg: 'Interruptor',
  tdq: 'Disjuntor Smart',
  kt: 'Ar-Condicionado',
  wk: 'Termostato',
  fs: 'Ventilador',
  cl: 'Cortina Motorizada',
  wnykq: 'Controle IR Universal',
  sp: 'Câmera Smart',
  wsdcg: 'Sensor Clima',
  pir: 'Sensor Presença',
  mcs: 'Sensor Porta/Janela',
  ywbj: 'Sensor Fumaça',
  qt: 'Dispositivo Smart',
};

function getTuyaRegion(): TuyaRegion {
  const raw = (process.env.TUYA_REGION || 'us').trim().toLowerCase() as TuyaRegion;
  return raw in TUYA_ENDPOINTS ? raw : 'us';
}

function getTuyaCredentials(): { accessId: string; accessSecret: string; region: TuyaRegion; uid: string } {
  return {
    accessId: (process.env.TUYA_ACCESS_ID || '').trim(),
    accessSecret: (process.env.TUYA_ACCESS_SECRET || '').trim(),
    region: getTuyaRegion(),
    uid: (process.env.TUYA_UID || '').trim(),
  };
}

export function isTuyaQrConnected(): boolean {
  return Boolean(qrSession && qrSession.accessToken && qrSession.refreshToken);
}

export function isTuyaCloudConfigured(): boolean {
  if (isTuyaQrConnected()) return true;
  const { accessId, accessSecret } = getTuyaCredentials();
  return accessId.length > 0 && accessSecret.length > 0;
}

export function getTuyaStatusSummary() {
  const { region } = getTuyaCredentials();
  return {
    cloudConfigured: isTuyaCloudConfigured(),
    qrConnected: isTuyaQrConnected(),
    qrUserCode: qrSession?.userCode || '',
    qrUid: qrSession?.uid || '',
    region,
    endpoint: qrSession?.endpoint || TUYA_ENDPOINTS[region],
    lanDiscoveredCount: discoveredLanDevices.size,
  };
}

function sha256Hex(payload: string): string {
  return crypto.createHash('sha256').update(payload, 'utf8').digest('hex');
}

function signTuyaRequest(params: {
  clientId: string;
  secret: string;
  accessToken?: string;
  method: string;
  urlPath: string;
  bodyStr: string;
  timestamp: string;
  nonce: string;
}): string {
  const contentHash = sha256Hex(params.bodyStr);
  const stringToSign = [params.method.toUpperCase(), contentHash, '', params.urlPath].join('\n');
  const signPayload = params.accessToken
    ? `${params.clientId}${params.accessToken}${params.timestamp}${params.nonce}${stringToSign}`
    : `${params.clientId}${params.timestamp}${params.nonce}${stringToSign}`;
  return crypto.createHmac('sha256', params.secret).update(signPayload, 'utf8').digest('hex').toUpperCase();
}

async function tuyaCloudRequest<T = unknown>(
  method: 'GET' | 'POST' | 'PUT' | 'DELETE',
  urlPath: string,
  body?: unknown,
  requireToken = true
): Promise<{ success: boolean; result?: T; msg?: string; code?: number }> {
  const { accessId, accessSecret, region } = getTuyaCredentials();
  if (!accessId || !accessSecret) {
    return { success: false, msg: 'Credenciais Tuya Cloud não configuradas no servidor.' };
  }

  let accessToken = '';
  if (requireToken) {
    const token = await ensureTuyaAccessToken();
    if (!token) {
      return { success: false, msg: 'Falha ao autenticar no Tuya IoT Cloud. Verifique TUYA_ACCESS_ID, TUYA_ACCESS_SECRET e TUYA_REGION.' };
    }
    accessToken = token.accessToken;
  }

  const endpoint = TUYA_ENDPOINTS[region];
  const bodyStr = body !== undefined ? JSON.stringify(body) : '';
  const timestamp = String(Date.now());
  const nonce = crypto.randomUUID().replace(/-/g, '');
  const sign = signTuyaRequest({
    clientId: accessId,
    secret: accessSecret,
    accessToken: requireToken ? accessToken : undefined,
    method,
    urlPath,
    bodyStr,
    timestamp,
    nonce,
  });

  const headers: Record<string, string> = {
    client_id: accessId,
    sign,
    t: timestamp,
    nonce,
    sign_method: 'HMAC-SHA256',
    'Content-Type': 'application/json',
  };
  if (requireToken && accessToken) {
    headers.access_token = accessToken;
  }

  const resp = await fetch(`${endpoint}${urlPath}`, {
    method,
    headers,
    body: bodyStr || undefined,
    signal: AbortSignal.timeout(12_000),
  });
  const json = (await resp.json().catch(() => ({}))) as {
    success?: boolean;
    result?: T;
    msg?: string;
    code?: number;
  };
  return {
    success: Boolean(json.success),
    result: json.result,
    msg: json.msg,
    code: json.code,
  };
}

async function ensureTuyaAccessToken(): Promise<TuyaTokenCache | null> {
  const { region } = getTuyaCredentials();
  if (tokenCache && tokenCache.region === region && tokenCache.expiresAt > Date.now() + 30_000) {
    return tokenCache;
  }
  const resp = await tuyaCloudRequest<{
    access_token?: string;
    expire_time?: number;
    uid?: string;
  }>('GET', '/v1.0/token?grant_type=1', undefined, false);

  if (!resp.success || !resp.result?.access_token) {
    tokenCache = null;
    return null;
  }
  tokenCache = {
    accessToken: resp.result.access_token,
    uid: resp.result.uid || '',
    expiresAt: Date.now() + Math.max(60, resp.result.expire_time || 7200) * 1000,
    region,
  };
  return tokenCache;
}

function detectPowerState(status: SmartDeviceDp[]): { isOn: boolean; powerDpCode: string } {
  const priorityCodes = ['switch_led', 'switch_1', 'switch', 'Power', 'power', 'switch_on'];
  for (const code of priorityCodes) {
    const match = status.find((s) => s.code === code && typeof s.value === 'boolean');
    if (match) {
      return { isOn: Boolean(match.value), powerDpCode: match.code };
    }
  }
  const anySwitch = status.find((s) => s.code.startsWith('switch') && typeof s.value === 'boolean');
  if (anySwitch) {
    return { isOn: Boolean(anySwitch.value), powerDpCode: anySwitch.code };
  }
  return { isOn: false, powerDpCode: 'switch_1' };
}

function normalizeCloudDevice(raw: Record<string, unknown>): SmartDevice | null {
  const id = String(raw.id || '').trim();
  if (!id) return null;
  const category = String(raw.category || 'qt').trim();
  const rawStatus = Array.isArray(raw.status) ? raw.status : [];
  const status: SmartDeviceDp[] = rawStatus
    .filter((entry): entry is { code: string; value: boolean | number | string } => {
      return (
        Boolean(entry) &&
        typeof entry === 'object' &&
        typeof (entry as { code?: unknown }).code === 'string'
      );
    })
    .map((entry) => ({ code: entry.code, value: entry.value }));
  const { isOn, powerDpCode } = detectPowerState(status);
  const lan = discoveredLanDevices.get(id);
  const iconPath = typeof raw.icon === 'string' && raw.icon.trim() ? raw.icon.trim() : undefined;
  return {
    id,
    name: String(raw.custom_name || raw.name || `Dispositivo ${id.slice(-4)}`),
    category,
    categoryLabel: CATEGORY_LABELS[category] || 'Dispositivo Smart',
    productName: String(raw.product_name || 'Tuya Smart'),
    productId: typeof raw.product_id === 'string' ? raw.product_id : undefined,
    online: Boolean(raw.online ?? lan),
    source: lan ? 'cloud+lan' : 'cloud',
    ip: lan?.ip || (typeof raw.ip === 'string' ? raw.ip : undefined),
    protocolVersion: lan?.version,
    isOn,
    powerDpCode,
    status,
    icon: iconPath ? `https://images.tuyaus.com/${iconPath.replace(/^\/+/, '')}` : undefined,
    lastSeenAt: Date.now(),
  };
}

export async function listTuyaCloudDevices(): Promise<{ devices: SmartDevice[]; error?: string }> {
  if (isTuyaQrConnected()) {
    return listTuyaQrDevices();
  }
  if (!isTuyaCloudConfigured()) {
    return { devices: [] };
  }
  const creds = getTuyaCredentials();
  const token = await ensureTuyaAccessToken();
  if (!token) {
    return { devices: [], error: 'Não foi possível autenticar no Tuya IoT Cloud. Verifique as chaves de ambiente.' };
  }

  const uid = creds.uid || token.uid;
  const candidatePaths = [
    ...(uid ? [`/v1.0/users/${encodeURIComponent(uid)}/devices`] : []),
    '/v1.0/iot-01/associated-users/devices?last_row_key=&size=50',
    '/v1.0/devices?page_no=1&page_size=50',
  ];

  let lastError = '';
  for (const apiPath of candidatePaths) {
    const resp = await tuyaCloudRequest<unknown>('GET', apiPath);
    if (!resp.success) {
      lastError = resp.msg || `Erro Tuya (${resp.code || 'desconhecido'})`;
      continue;
    }
    const res = resp.result;
    let rawList: Record<string, unknown>[] = [];
    if (Array.isArray(res)) {
      rawList = res as Record<string, unknown>[];
    } else if (res && typeof res === 'object') {
      const obj = res as Record<string, unknown>;
      if (Array.isArray(obj.devices)) rawList = obj.devices as Record<string, unknown>[];
      else if (Array.isArray(obj.list)) rawList = obj.list as Record<string, unknown>[];
    }
    const normalized = rawList
      .map(normalizeCloudDevice)
      .filter((d): d is SmartDevice => d !== null);
    if (normalized.length > 0 || resp.success) {
      return { devices: normalized };
    }
  }
  return { devices: [], error: lastError || undefined };
}

export async function fetchTuyaDeviceSpec(deviceId: string): Promise<{ spec?: SmartDeviceSpec; error?: string }> {
  if (!DEVICE_ID_RE.test(deviceId)) {
    return { error: 'ID de dispositivo inválido.' };
  }
  if (isTuyaQrConnected()) {
    return fetchTuyaQrDeviceSpec(deviceId);
  }
  if (!isTuyaCloudConfigured()) {
    return { error: 'Tuya Cloud não configurado no servidor.' };
  }
  const resp = await tuyaCloudRequest<{
    category?: string;
    functions?: Array<{ code?: string; type?: string; values?: string; desc?: string }>;
    status?: Array<{ code?: string; type?: string; values?: string; desc?: string }>;
  }>('GET', `/v1.0/devices/${encodeURIComponent(deviceId)}/specification`);

  if (!resp.success || !resp.result) {
    return { error: resp.msg || 'Não foi possível obter especificações do dispositivo.' };
  }

  const parseFn = (item: { code?: string; type?: string; values?: string; desc?: string }): SmartDeviceFunctionSpec | null => {
    if (!item.code) return null;
    let parsedValues: Record<string, unknown> = {};
    if (typeof item.values === 'string' && item.values.trim()) {
      try {
        const v = JSON.parse(item.values);
        if (v && typeof v === 'object') parsedValues = v as Record<string, unknown>;
      } catch {
        // leave empty
      }
    }
    return {
      code: item.code,
      type: item.type || 'String',
      values: parsedValues,
      desc: item.desc,
    };
  };

  return {
    spec: {
      deviceId,
      category: resp.result.category || 'qt',
      functions: (resp.result.functions || []).map(parseFn).filter((x): x is SmartDeviceFunctionSpec => x !== null),
      status: (resp.result.status || []).map(parseFn).filter((x): x is SmartDeviceFunctionSpec => x !== null),
    },
  };
}

// =========================================================================
// REAL TUYA LOCAL LAN UDP DISCOVERY (Ports 6666 plaintext + 6667 AES-ECB)
// =========================================================================

function tryParseTuyaUdpPacket(buf: Buffer): { gwId: string; ip: string; version: string; productKey: string } | null {
  if (buf.length < 28) return null;
  // Tuya packets start with 0x000055AA and end with 0x0000AA55
  if (buf.readUInt32BE(0) !== 0x000055aa) return null;
  const payloadLen = buf.readUInt32BE(12);
  if (payloadLen <= 8 || 16 + payloadLen > buf.length) return null;

  // Strip 16-byte header and 8-byte trailer (4-byte CRC + 4-byte 0x0000AA55)
  const payload = buf.subarray(16, 16 + payloadLen - 8);
  let text = '';

  // 1) Try plaintext JSON (port 6666 / protocol v3.1)
  const asUtf8 = payload.toString('utf8').trim();
  if (asUtf8.startsWith('{') && asUtf8.endsWith('}')) {
    text = asUtf8;
  } else {
    // 2) Try AES-128-ECB decryption (port 6667 / protocol v3.3 / v3.4)
    try {
      const decipher = crypto.createDecipheriv('aes-128-ecb', TUYA_UDP_KEY, null);
      const decrypted = Buffer.concat([decipher.update(payload), decipher.final()]).toString('utf8').trim();
      if (decrypted.startsWith('{')) text = decrypted;
    } catch {
      return null;
    }
  }

  if (!text) return null;
  try {
    const parsed = JSON.parse(text) as Record<string, unknown>;
    const gwId = String(parsed.gwId || parsed.devId || parsed.id || '').trim();
    const ip = String(parsed.ip || '').trim();
    if (!gwId || !ip || !isSafeLanIp(ip)) return null;
    return {
      gwId,
      ip,
      version: String(parsed.version || '3.3'),
      productKey: String(parsed.productKey || ''),
    };
  } catch {
    return null;
  }
}

export function isSafeLanIp(ip: string): boolean {
  if (!/^\d{1,3}(\.\d{1,3}){3}$/.test(ip)) return false;
  const parts = ip.split('.').map(Number);
  if (parts.some((p) => Number.isNaN(p) || p < 0 || p > 255)) return false;
  const [a, b] = parts;
  // Allow ONLY private RFC1918 LAN addresses; block loopback (127.x), metadata (169.254.x), and public IPs
  if (a === 192 && b === 168) return true;
  if (a === 10) return true;
  if (a === 172 && b >= 16 && b <= 31) return true;
  return false;
}

export async function scanTuyaLanDevices(durationMs = 2600): Promise<SmartDevice[]> {
  const clampedDuration = Math.min(Math.max(durationMs, 800), 5000);
  const sockets: dgram.Socket[] = [];

  const bindPort = (port: number) =>
    new Promise<void>((resolve) => {
      try {
        const sock = dgram.createSocket({ type: 'udp4', reuseAddr: true });
        sock.on('error', () => {
          try {
            sock.close();
          } catch {
            // ignore
          }
          resolve();
        });
        sock.on('message', (msg, rinfo) => {
          const parsed = tryParseTuyaUdpPacket(msg);
          if (parsed) {
            discoveredLanDevices.set(parsed.gwId, {
              id: parsed.gwId,
              ip: parsed.ip || rinfo.address,
              version: parsed.version,
              productKey: parsed.productKey,
              lastSeenAt: Date.now(),
            });
          }
        });
        sock.bind(port, '0.0.0.0', () => {
          try {
            sock.setBroadcast(true);
          } catch {
            // ignore
          }
          sockets.push(sock);
          resolve();
        });
      } catch {
        resolve();
      }
    });

  await Promise.all([bindPort(6666), bindPort(6667)]);
  await new Promise((r) => setTimeout(r, clampedDuration));
  for (const s of sockets) {
    try {
      s.close();
    } catch {
      // ignore
    }
  }

  return Array.from(discoveredLanDevices.values()).map((lan) => ({
    id: lan.id,
    name: `Tuya Smart (${lan.ip})`,
    category: 'qt',
    categoryLabel: 'Dispositivo Rede Local',
    productName: lan.productKey ? `Produto ${lan.productKey}` : `Tuya LAN v${lan.version}`,
    productId: lan.productKey || undefined,
    online: true,
    source: 'lan',
    ip: lan.ip,
    protocolVersion: lan.version,
    isOn: false,
    powerDpCode: '1',
    status: [],
    lastSeenAt: lan.lastSeenAt,
  }));
}

// =========================================================================
// REAL TUYA LOCAL LAN TCP CONTROL (Protocol v3.3 on port 6668)
// =========================================================================

function crc32Unsigned(buf: Buffer): number {
  let crc = 0xffffffff;
  for (let i = 0; i < buf.length; i += 1) {
    crc ^= buf[i];
    for (let j = 0; j < 8; j += 1) {
      crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
    }
  }
  return (crc ^ 0xffffffff) >>> 0;
}

export async function sendTuyaLanCommandV33(params: {
  ip: string;
  deviceId: string;
  localKey: string;
  dps: Record<string, boolean | number | string>;
}): Promise<{ success: boolean; error?: string }> {
  if (!isSafeLanIp(params.ip)) {
    return { success: false, error: 'Endereço IP local inválido (apenas rede privada LAN permitida).' };
  }
  if (!DEVICE_ID_RE.test(params.deviceId)) {
    return { success: false, error: 'ID de dispositivo inválido.' };
  }
  if (params.localKey.length !== 16) {
    return { success: false, error: 'Local Key Tuya deve conter exatamente 16 caracteres.' };
  }

  const payloadObj = {
    gwId: params.deviceId,
    devId: params.deviceId,
    uid: params.deviceId,
    t: String(Math.floor(Date.now() / 1000)),
    dps: params.dps,
  };
  const cipher = crypto.createCipheriv('aes-128-ecb', Buffer.from(params.localKey, 'utf8'), null);
  const encrypted = Buffer.concat([
    cipher.update(Buffer.from(JSON.stringify(payloadObj), 'utf8')),
    cipher.final(),
  ]);
  const v33Header = Buffer.concat([Buffer.from('3.3', 'ascii'), Buffer.alloc(12, 0)]);
  const body = Buffer.concat([v33Header, encrypted]);

  const header = Buffer.alloc(16);
  header.writeUInt32BE(0x000055aa, 0);
  header.writeUInt32BE(1, 4); // seq
  header.writeUInt32BE(0x07, 8); // CMD_CONTROL
  header.writeUInt32BE(body.length + 8, 12);

  const withoutTrailer = Buffer.concat([header, body]);
  const trailer = Buffer.alloc(8);
  trailer.writeUInt32BE(crc32Unsigned(withoutTrailer), 0);
  trailer.writeUInt32BE(0x0000aa55, 4);
  const packet = Buffer.concat([withoutTrailer, trailer]);

  return new Promise((resolve) => {
    const socket = net.createConnection({ host: params.ip, port: 6668, timeout: 4500 }, () => {
      socket.write(packet);
    });
    let settled = false;
    const finish = (res: { success: boolean; error?: string }) => {
      if (settled) return;
      settled = true;
      socket.destroy();
      resolve(res);
    };
    socket.on('data', () => finish({ success: true }));
    socket.on('timeout', () => finish({ success: false, error: 'Tempo esgotado ao conectar na porta 6668 do dispositivo.' }));
    socket.on('error', (err) => finish({ success: false, error: `Falha na conexão LAN: ${err.message}` }));
  });
}

export async function sendTuyaCloudCommands(
  deviceId: string,
  commands: Array<{ code: string; value: unknown }>
): Promise<{ success: boolean; error?: string }> {
  if (!DEVICE_ID_RE.test(deviceId)) {
    return { success: false, error: 'ID de dispositivo inválido.' };
  }
  if (!Array.isArray(commands) || commands.length === 0 || commands.length > 12) {
    return { success: false, error: 'Envie entre 1 e 12 comandos válidos.' };
  }
  const sanitized = [];
  for (const cmd of commands) {
    if (!cmd || typeof cmd.code !== 'string' || !DP_CODE_RE.test(cmd.code)) {
      return { success: false, error: `Código de comando inválido: ${String(cmd?.code || '')}` };
    }
    const v = cmd.value;
    if (
      typeof v !== 'boolean' &&
      typeof v !== 'number' &&
      typeof v !== 'string' &&
      (typeof v !== 'object' || v === null)
    ) {
      return { success: false, error: `Valor inválido para ${cmd.code}.` };
    }
    sanitized.push({ code: cmd.code, value: v });
  }

  if (isTuyaQrConnected()) {
    return sendTuyaQrCommands(deviceId, sanitized);
  }

  const resp = await tuyaCloudRequest<boolean>(
    'POST',
    `/v1.0/devices/${encodeURIComponent(deviceId)}/commands`,
    { commands: sanitized }
  );
  if (!resp.success) {
    return { success: false, error: resp.msg || 'O dispositivo rejeitou o comando.' };
  }
  return { success: true };
}

export async function getAllMergedSmartDevices(runLanScan = false): Promise<{
  devices: SmartDevice[];
  cloudConfigured: boolean;
  qrConnected: boolean;
  qrUserCode: string;
  region: TuyaRegion;
  error?: string;
}> {
  const [lanDevices, cloudRes] = await Promise.all([
    runLanScan
      ? scanTuyaLanDevices(2200)
      : Promise.resolve(
          Array.from(discoveredLanDevices.values()).map((lan): SmartDevice => ({
            id: lan.id,
            name: `Tuya Smart (${lan.ip})`,
            category: 'qt',
            categoryLabel: 'Dispositivo Rede Local',
            productName: lan.productKey ? `Produto ${lan.productKey}` : `Tuya LAN v${lan.version}`,
            productId: lan.productKey || undefined,
            online: true,
            source: 'lan',
            ip: lan.ip,
            protocolVersion: lan.version,
            isOn: false,
            powerDpCode: '1',
            status: [],
            lastSeenAt: lan.lastSeenAt,
          }))
        ),
    listTuyaCloudDevices(),
  ]);

  const merged = new Map<string, SmartDevice>();
  for (const d of cloudRes.devices) {
    merged.set(d.id, d);
  }
  for (const lan of lanDevices) {
    const existing = merged.get(lan.id);
    if (existing) {
      merged.set(lan.id, {
        ...existing,
        source: 'cloud+lan',
        ip: lan.ip,
        protocolVersion: lan.protocolVersion,
        online: true,
      });
    } else {
      merged.set(lan.id, lan);
    }
  }

  return {
    devices: Array.from(merged.values()),
    cloudConfigured: isTuyaCloudConfigured(),
    qrConnected: isTuyaQrConnected(),
    qrUserCode: qrSession?.userCode || '',
    region: getTuyaRegion(),
    error: cloudRes.error,
  };
}

// =========================================================================
// REAL TUYA SMART LIFE QR CODE LOGIN & DEVICE SHARING API (AES-128-GCM)
// =========================================================================

const NONCE_ALPHABET = 'ABCDEFGHJKMNPQRSTWXYZabcdefhijkmnprstwxyz2345678';

function randomQrNonce(length = 12): string {
  const bytes = crypto.randomBytes(length);
  let out = '';
  for (let i = 0; i < length; i += 1) {
    out += NONCE_ALPHABET[bytes[i] % NONCE_ALPHABET.length];
  }
  return out;
}

function validateSharingOrigin(rawEndpoint: string): string | null {
  try {
    const parsed = new URL(rawEndpoint.trim());
    if (parsed.protocol !== 'https:') return null;
    if (!ALLOWED_TUYA_SHARING_ORIGINS.has(parsed.origin)) return null;
    return parsed.origin;
  } catch {
    return null;
  }
}

function deriveQrSecret(rid: string, sid: string, hashKey: string): string {
  let message = hashKey;
  if (sid) {
    const mod = 16;
    const len = Math.min(sid.length, mod);
    let ecode = '';
    for (let i = 0; i < len; i += 1) {
      const idx = sid.charCodeAt(i) % mod;
      ecode += sid[idx] || '';
    }
    message += `_${ecode}`;
  }
  return crypto.createHmac('sha256', rid).update(message, 'utf8').digest('hex').slice(0, 16);
}

function aesGcmEncryptQr(rawData: string, secret: string): string {
  const nonceStr = randomQrNonce(12);
  const nonceBuf = Buffer.from(nonceStr, 'utf8');
  const keyBuf = Buffer.from(secret, 'utf8');
  const cipher = crypto.createCipheriv('aes-128-gcm', keyBuf, nonceBuf);
  const encrypted = Buffer.concat([cipher.update(Buffer.from(rawData, 'utf8')), cipher.final()]);
  const authTag = cipher.getAuthTag();
  return nonceBuf.toString('base64') + Buffer.concat([encrypted, authTag]).toString('base64');
}

function aesGcmDecryptQr(cipherDataB64: string, secret: string): string {
  const raw = Buffer.from(cipherDataB64, 'base64');
  if (raw.length < 28) {
    throw new Error('Resposta criptografada inválida da Tuya.');
  }
  const nonce = raw.subarray(0, 12);
  const ctAndTag = raw.subarray(12);
  const ciphertext = ctAndTag.subarray(0, ctAndTag.length - 16);
  const authTag = ctAndTag.subarray(ctAndTag.length - 16);
  const decipher = crypto.createDecipheriv('aes-128-gcm', Buffer.from(secret, 'utf8'), nonce);
  decipher.setAuthTag(authTag);
  return Buffer.concat([decipher.update(ciphertext), decipher.final()]).toString('utf8');
}

function signQrRestful(
  hashKey: string,
  queryEncdata: string,
  bodyEncdata: string,
  headers: Record<string, string>
): string {
  const orderedKeys = ['X-appKey', 'X-requestId', 'X-sid', 'X-time', 'X-token'];
  const headerParts: string[] = [];
  for (const k of orderedKeys) {
    const val = headers[k];
    if (val) headerParts.push(`${k}=${val}`);
  }
  let signStr = headerParts.join('||');
  if (queryEncdata) signStr += queryEncdata;
  if (bodyEncdata) signStr += bodyEncdata;
  return crypto.createHmac('sha256', hashKey).update(signStr, 'utf8').digest('hex');
}

export async function startTuyaQrLogin(rawUserCode: string): Promise<{
  success: boolean;
  token?: string;
  qrUri?: string;
  qrDataUrl?: string;
  userCode?: string;
  error?: string;
}> {
  const userCode = rawUserCode.trim();
  if (!USER_CODE_RE.test(userCode)) {
    return {
      success: false,
      error: 'Informe o Código do Usuário do app Smart Life (ex: BabZw6W — veja em Eu → Configurações → Conta e Segurança).',
    };
  }

  const url = `${TUYA_QR_AUTH_HOST}/v1.0/m/life/home-assistant/qrcode/tokens?clientid=${encodeURIComponent(
    TUYA_QR_CLIENT_ID
  )}&usercode=${encodeURIComponent(userCode)}&schema=${encodeURIComponent(TUYA_QR_SCHEMA)}`;

  try {
    const resp = await fetch(url, {
      method: 'POST',
      signal: AbortSignal.timeout(12_000),
    });
    const json = (await resp.json().catch(() => ({}))) as {
      success?: boolean;
      result?: { qrcode?: string };
      msg?: string;
      code?: number | string;
    };

    const token = String(json.result?.qrcode || '').trim();
    if (!json.success || !token) {
      return {
        success: false,
        error: json.msg || 'Não foi possível gerar o QR Code na Tuya. Confira o Código do Usuário.',
      };
    }

    const qrUri = `tuyaSmart--qrLogin?token=${token}`;
    const qrDataUrl = await QRCode.toDataURL(qrUri, {
      width: 280,
      margin: 2,
      errorCorrectionLevel: 'M',
      color: { dark: '#0b0e14', light: '#ffffff' },
    });

    return {
      success: true,
      token,
      qrUri,
      qrDataUrl,
      userCode,
    };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? `Erro ao contatar servidor Tuya: ${err.message}` : 'Erro ao gerar QR Code.',
    };
  }
}

export async function pollTuyaQrLogin(
  rawToken: string,
  rawUserCode: string
): Promise<{
  loggedIn: boolean;
  pending?: boolean;
  uid?: string;
  userCode?: string;
  error?: string;
}> {
  const token = rawToken.trim();
  const userCode = rawUserCode.trim();
  if (!QR_TOKEN_RE.test(token) || !USER_CODE_RE.test(userCode)) {
    return { loggedIn: false, error: 'Sessão de QR Code inválida.' };
  }

  const url = `${TUYA_QR_AUTH_HOST}/v1.0/m/life/home-assistant/qrcode/tokens/${encodeURIComponent(
    token
  )}?clientid=${encodeURIComponent(TUYA_QR_CLIENT_ID)}&usercode=${encodeURIComponent(userCode)}`;

  try {
    const resp = await fetch(url, {
      method: 'GET',
      signal: AbortSignal.timeout(10_000),
    });
    const json = (await resp.json().catch(() => ({}))) as {
      success?: boolean;
      t?: number;
      code?: number | string;
      msg?: string;
      result?: {
        access_token?: string;
        refresh_token?: string;
        expire_time?: number;
        uid?: string;
        endpoint?: string;
        terminal_id?: string;
      };
    };

    if (!json.success || !json.result?.access_token || !json.result?.refresh_token) {
      const msg = String(json.msg || '').toLowerCase();
      const expired = msg.includes('expire') || msg.includes('invalid') || String(json.code || '') === '200003';
      return {
        loggedIn: false,
        pending: !expired,
        error: expired ? 'QR Code expirado. Gere um novo código.' : undefined,
      };
    }

    const safeOrigin = validateSharingOrigin(json.result.endpoint || TUYA_QR_AUTH_HOST);
    if (!safeOrigin) {
      return { loggedIn: false, error: 'Servidor regional retornado pela Tuya não é autorizado.' };
    }

    const baseT = Number(json.t) || Date.now();
    const rawExpire = Number(json.result.expire_time) || 7200;
    const expireTimeMs = rawExpire > 1e11 ? rawExpire : baseT + rawExpire * 1000;

    qrSession = {
      userCode,
      uid: String(json.result.uid || ''),
      accessToken: json.result.access_token,
      refreshToken: json.result.refresh_token,
      expireTimeMs,
      endpoint: safeOrigin,
      terminalId: String(json.result.terminal_id || ''),
    };

    return {
      loggedIn: true,
      uid: qrSession.uid,
      userCode: qrSession.userCode,
    };
  } catch (err) {
    return {
      loggedIn: false,
      pending: true,
      error: err instanceof Error ? err.message : undefined,
    };
  }
}

async function tuyaQrApiRequest<T = unknown>(
  method: 'GET' | 'POST' | 'PUT' | 'DELETE',
  apiPath: string,
  params?: Record<string, unknown>,
  body?: Record<string, unknown>,
  skipRefresh = false
): Promise<{ success: boolean; result?: T; msg?: string; code?: number | string; t?: number }> {
  if (!qrSession) {
    return { success: false, msg: 'Sessão Smart Life QR não conectada.' };
  }

  if (!skipRefresh && !qrRefreshing && qrSession.expireTimeMs - 60_000 <= Date.now()) {
    qrRefreshing = true;
    try {
      const refreshRes = await tuyaQrApiRequest<{
        expireTime?: number;
        uid?: string;
        accessToken?: string;
        refreshToken?: string;
      }>('GET', `/v1.0/m/token/${encodeURIComponent(qrSession.refreshToken)}`, undefined, undefined, true);
      if (refreshRes.success && refreshRes.result?.accessToken && refreshRes.result?.refreshToken) {
        const baseT = Number(refreshRes.t) || Date.now();
        const rawExp = Number(refreshRes.result.expireTime) || 7200;
        qrSession = {
          ...qrSession,
          uid: refreshRes.result.uid || qrSession.uid,
          accessToken: refreshRes.result.accessToken,
          refreshToken: refreshRes.result.refreshToken,
          expireTimeMs: rawExp > 1e11 ? rawExp : baseT + rawExp * 1000,
        };
      }
    } finally {
      qrRefreshing = false;
    }
  }

  const active = qrSession;
  const rid = crypto.randomUUID();
  const sid = '';
  const hashKey = crypto.createHash('md5').update(`${rid}${active.refreshToken}`, 'utf8').digest('hex');
  const secret = deriveQrSecret(rid, sid, hashKey);

  let queryEncdata = '';
  let querySuffix = '';
  if (params && Object.keys(params).length > 0) {
    queryEncdata = aesGcmEncryptQr(JSON.stringify(params), secret);
    querySuffix = `?encdata=${encodeURIComponent(queryEncdata)}`;
  }

  let bodyEncdata = '';
  let requestBody: string | undefined;
  if (body && Object.keys(body).length > 0) {
    bodyEncdata = aesGcmEncryptQr(JSON.stringify(body), secret);
    requestBody = JSON.stringify({ encdata: bodyEncdata });
  }

  const headers: Record<string, string> = {
    'X-appKey': TUYA_QR_CLIENT_ID,
    'X-requestId': rid,
    'X-sid': sid,
    'X-time': String(Date.now()),
  };
  if (active.accessToken) {
    headers['X-token'] = active.accessToken;
  }
  headers['X-sign'] = signQrRestful(hashKey, queryEncdata, bodyEncdata, headers);
  if (requestBody) {
    headers['Content-Type'] = 'application/json';
  }

  const resp = await fetch(`${active.endpoint}${apiPath}${querySuffix}`, {
    method,
    headers,
    body: requestBody,
    signal: AbortSignal.timeout(12_000),
  });

  const json = (await resp.json().catch(() => ({}))) as {
    success?: boolean;
    result?: unknown;
    msg?: string;
    code?: number | string;
    t?: number;
  };

  if (!json.success) {
    return {
      success: false,
      msg: json.msg || `Erro Smart Life (${json.code || resp.status})`,
      code: json.code,
      t: json.t,
    };
  }

  let decodedResult: unknown = json.result;
  if (typeof json.result === 'string' && json.result.length > 0) {
    const plain = aesGcmDecryptQr(json.result, secret);
    try {
      decodedResult = JSON.parse(plain);
    } catch {
      decodedResult = plain;
    }
  }

  return {
    success: true,
    result: decodedResult as T,
    t: json.t,
  };
}

export async function logoutTuyaQrSession(): Promise<void> {
  if (qrSession?.terminalId) {
    await tuyaQrApiRequest('POST', '/v1.0/m/token/terminal/expire', undefined, {
      accessToken: qrSession.accessToken,
      terminalId: qrSession.terminalId,
    }).catch(() => undefined);
  }
  qrSession = null;
}

async function listTuyaQrDevices(): Promise<{ devices: SmartDevice[]; error?: string }> {
  const homesResp = await tuyaQrApiRequest<Array<{ ownerId?: string | number; name?: string }>>(
    'GET',
    '/v1.0/m/life/users/homes'
  );
  if (!homesResp.success || !Array.isArray(homesResp.result)) {
    return { devices: [], error: homesResp.msg || 'Não foi possível listar residências da conta Smart Life.' };
  }

  const deviceMap = new Map<string, SmartDevice>();
  for (const home of homesResp.result) {
    const homeId = String(home.ownerId || '').trim();
    if (!homeId) continue;
    const devResp = await tuyaQrApiRequest<Array<Record<string, unknown>>>(
      'GET',
      '/v1.0/m/life/ha/home/devices',
      { homeId }
    );
    if (devResp.success && Array.isArray(devResp.result)) {
      for (const raw of devResp.result) {
        const normalized = normalizeCloudDevice(raw);
        if (normalized) deviceMap.set(normalized.id, normalized);
      }
    }
  }

  return { devices: Array.from(deviceMap.values()) };
}

async function fetchTuyaQrDeviceSpec(deviceId: string): Promise<{ spec?: SmartDeviceSpec; error?: string }> {
  const resp = await tuyaQrApiRequest<{
    category?: string;
    functions?: Array<{ code?: string; type?: string; values?: string | Record<string, unknown>; desc?: string }>;
    status?: Array<{ code?: string; type?: string; values?: string | Record<string, unknown>; desc?: string }>;
  }>('GET', `/v1.1/m/life/${encodeURIComponent(deviceId)}/specifications`);

  if (!resp.success || !resp.result) {
    return { error: resp.msg || 'Não foi possível obter especificações do dispositivo.' };
  }

  const parseFn = (item: {
    code?: string;
    type?: string;
    values?: string | Record<string, unknown>;
    desc?: string;
  }): SmartDeviceFunctionSpec | null => {
    if (!item.code) return null;
    let parsedValues: Record<string, unknown> = {};
    if (typeof item.values === 'string' && item.values.trim()) {
      try {
        const v = JSON.parse(item.values);
        if (v && typeof v === 'object') parsedValues = v as Record<string, unknown>;
      } catch {
        // leave empty
      }
    } else if (item.values && typeof item.values === 'object') {
      parsedValues = item.values;
    }
    return {
      code: item.code,
      type: item.type || 'String',
      values: parsedValues,
      desc: item.desc,
    };
  };

  return {
    spec: {
      deviceId,
      category: resp.result.category || 'qt',
      functions: (resp.result.functions || []).map(parseFn).filter((x): x is SmartDeviceFunctionSpec => x !== null),
      status: (resp.result.status || []).map(parseFn).filter((x): x is SmartDeviceFunctionSpec => x !== null),
    },
  };
}

async function sendTuyaQrCommands(
  deviceId: string,
  commands: Array<{ code: string; value: unknown }>
): Promise<{ success: boolean; error?: string }> {
  const resp = await tuyaQrApiRequest(
    'POST',
    `/v1.1/m/thing/${encodeURIComponent(deviceId)}/commands`,
    undefined,
    { commands }
  );
  if (!resp.success) {
    return { success: false, error: resp.msg || 'O dispositivo Smart Life rejeitou o comando.' };
  }
  return { success: true };
}

