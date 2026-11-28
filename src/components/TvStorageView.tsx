import React, { useCallback, useEffect, useState } from 'react';
import {
  Archive,
  ArrowUp,
  Edit3,
  FileAudio,
  FileText,
  FileVideo,
  Folder,
  FolderPlus,
  HardDrive,
  ListMusic,
  Play,
  Radio,
  RefreshCw,
  Save,
  Trash2,
  X,
} from 'lucide-react';
import type { KpTheme } from '../themes';
import { formatBytes } from '../utils/media';
import { rgbToRgba, themeHairline, tvCardStyle, tvPanelStyle } from './TvMediaVisuals';

interface StorageEntry {
  name: string;
  path: string;
  isDir: boolean;
  size: number;
  mtime: number;
  isHidden: boolean;
  isArchive: boolean;
  isPdf: boolean;
  isText: boolean;
  isPlaylist: boolean;
  isRadio: boolean;
  isAudio: boolean;
  isVideo: boolean;
  ext: string;
}

interface QuickRoot {
  label: string;
  path: string;
}

interface ParsedPlaylistItem {
  title: string;
  url: string;
  isLocal: boolean;
  isVideo: boolean;
  group: string;
}

interface ArchiveInspect {
  archivePath: string;
  count: number;
  totalSize: number;
  items: Array<{ name: string; size: number; isDir: boolean }>;
}

export const TvStorageView: React.FC<{
  theme: KpTheme;
  onPlayAudioUrl: (title: string, url: string, subtitle?: string) => void;
  onPlayVideoUrl: (title: string, url: string, isLive: boolean, subtitle?: string) => void;
  notify: (msg: string) => void;
}> = ({ theme, onPlayAudioUrl, onPlayVideoUrl, notify }) => {
  const [curPath, setCurPath] = useState('/');
  const [parentPath, setParentPath] = useState('/');
  const [entries, setEntries] = useState<StorageEntry[]>([]);
  const [quickRoots, setQuickRoots] = useState<QuickRoot[]>([
    { label: 'Armazenamento', path: '/' },
    { label: 'Filmes', path: '/Movies' },
    { label: 'Músicas', path: '/Music' },
    { label: 'IPTV', path: '/IPTV' },
    { label: 'Rádios', path: '/Radios' },
    { label: 'Downloads', path: '/Downloads' },
    { label: 'Pen Drive USB', path: '/USB_Drive' },
  ]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<StorageEntry | null>(null);

  // Detail panels
  const [textModal, setTextModal] = useState<{ path: string; name: string; content: string } | null>(null);
  const [savingText, setSavingText] = useState(false);
  const [playlistView, setPlaylistView] = useState<{
    name: string;
    kind: string;
    items: ParsedPlaylistItem[];
  } | null>(null);
  const [archiveView, setArchiveView] = useState<ArchiveInspect | null>(null);
  const [pdfUrl, setPdfUrl] = useState<{ name: string; url: string } | null>(null);

  // Simple inline dialogs (no window.prompt / window.alert)
  const [mkdirOpen, setMkdirOpen] = useState(false);
  const [mkdirName, setMkdirName] = useState('');
  const [renameTarget, setRenameTarget] = useState<StorageEntry | null>(null);
  const [renameValue, setRenameValue] = useState('');
  const [confirmDelete, setConfirmDelete] = useState<StorageEntry | null>(null);

  const loadDir = useCallback(
    async (targetPath: string) => {
      setLoading(true);
      try {
        const res = await fetch(`/api/fm/list?path=${encodeURIComponent(targetPath)}`);
        const data = (await res.json()) as {
          ok?: boolean;
          path?: string;
          parentPath?: string;
          entries?: StorageEntry[];
          quickRoots?: QuickRoot[];
          error?: string;
        };
        if (data.ok) {
          setCurPath(data.path || '/');
          setParentPath(data.parentPath || '/');
          setEntries(Array.isArray(data.entries) ? data.entries : []);
          if (Array.isArray(data.quickRoots) && data.quickRoots.length > 0) {
            setQuickRoots(data.quickRoots);
          }
          setSelected(null);
        } else {
          notify(data.error || 'Falha ao abrir pasta.');
        }
      } catch {
        notify('Erro ao acessar armazenamento do TV Box.');
      } finally {
        setLoading(false);
      }
    },
    [notify]
  );

  useEffect(() => {
    void loadDir('/');
  }, [loadDir]);

  const openEntry = async (entry: StorageEntry) => {
    setSelected(entry);
    if (entry.isDir) {
      void loadDir(entry.path);
      return;
    }

    if (entry.isVideo) {
      onPlayVideoUrl(entry.name, `/api/fm/raw?path=${encodeURIComponent(entry.path)}`, false, curPath);
      return;
    }

    if (entry.isAudio) {
      onPlayAudioUrl(entry.name, `/api/fm/raw?path=${encodeURIComponent(entry.path)}`, curPath);
      return;
    }

    if (entry.isPlaylist || entry.isRadio) {
      try {
        const res = await fetch('/api/fm/parse-playlist', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ path: entry.path }),
        });
        const data = (await res.json()) as {
          ok?: boolean;
          name?: string;
          kind?: string;
          items?: ParsedPlaylistItem[];
          error?: string;
        };
        if (data.ok) {
          setArchiveView(null);
          setPdfUrl(null);
          setPlaylistView({
            name: data.name || entry.name,
            kind: data.kind || 'playlist',
            items: Array.isArray(data.items) ? data.items : [],
          });
        } else {
          notify(data.error || 'Não foi possível ler a lista.');
        }
      } catch {
        notify('Falha ao analisar playlist.');
      }
      return;
    }

    if (entry.isArchive) {
      try {
        const res = await fetch('/api/fm/archive/list', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ path: entry.path }),
        });
        const data = (await res.json()) as {
          ok?: boolean;
          archivePath?: string;
          count?: number;
          totalSize?: number;
          items?: Array<{ name: string; size: number; isDir: boolean }>;
          error?: string;
        };
        if (data.ok) {
          setPlaylistView(null);
          setPdfUrl(null);
          setArchiveView({
            archivePath: data.archivePath || entry.path,
            count: data.count || 0,
            totalSize: data.totalSize || 0,
            items: Array.isArray(data.items) ? data.items : [],
          });
        } else {
          notify(data.error || 'Arquivo compactado inválido.');
        }
      } catch {
        notify('Falha ao inspecionar arquivo ZIP.');
      }
      return;
    }

    if (entry.isPdf) {
      setPlaylistView(null);
      setArchiveView(null);
      setPdfUrl({ name: entry.name, url: `/api/fm/pdf?path=${encodeURIComponent(entry.path)}` });
      return;
    }

    if (entry.isText) {
      try {
        const res = await fetch(`/api/fm/text?path=${encodeURIComponent(entry.path)}`);
        const data = (await res.json()) as { ok?: boolean; content?: string; error?: string };
        if (data.ok && typeof data.content === 'string') {
          setTextModal({ path: entry.path, name: entry.name, content: data.content });
        } else {
          notify(data.error || 'Não foi possível abrir o arquivo.');
        }
      } catch {
        notify('Falha ao abrir arquivo de texto.');
      }
    }
  };

  const handleCreateFolder = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = mkdirName.trim();
    if (!trimmed) return;
    try {
      const res = await fetch('/api/fm/mkdir', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ parent: curPath, name: trimmed }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (data.ok) {
        notify(`Pasta "${trimmed}" criada.`);
        setMkdirName('');
        setMkdirOpen(false);
        void loadDir(curPath);
      } else {
        notify(data.error || 'Não foi possível criar a pasta.');
      }
    } catch {
      notify('Erro ao criar pasta.');
    }
  };

  const handleRename = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!renameTarget || !renameValue.trim()) return;
    try {
      const res = await fetch('/api/fm/rename', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ path: renameTarget.path, newName: renameValue.trim() }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (data.ok) {
        notify('Item renomeado com sucesso.');
        setRenameTarget(null);
        setRenameValue('');
        void loadDir(curPath);
      } else {
        notify(data.error || 'Não foi possível renomear.');
      }
    } catch {
      notify('Erro ao renomear item.');
    }
  };

  const handleDelete = async (entry: StorageEntry) => {
    try {
      const res = await fetch('/api/fm/job/start', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'delete', sources: [entry.path] }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (data.ok) {
        notify(`"${entry.name}" removido.`);
        setConfirmDelete(null);
        setTimeout(() => void loadDir(curPath), 350);
      } else {
        notify(data.error || 'Não foi possível excluir.');
      }
    } catch {
      notify('Erro ao excluir item.');
    }
  };

  const handleExtractArchive = async (archivePath: string) => {
    try {
      const res = await fetch('/api/fm/job/start', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'extract', sources: [archivePath], dest: curPath }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (data.ok) {
        notify('Extração iniciada na pasta atual.');
        setTimeout(() => void loadDir(curPath), 700);
      } else {
        notify(data.error || 'Falha ao extrair ZIP.');
      }
    } catch {
      notify('Erro ao extrair arquivo.');
    }
  };

  const handleSaveText = async () => {
    if (!textModal) return;
    setSavingText(true);
    try {
      const res = await fetch('/api/fm/text', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ path: textModal.path, content: textModal.content }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (data.ok) {
        notify('Arquivo salvo no armazenamento do TV Box.');
        setTextModal(null);
      } else {
        notify(data.error || 'Erro ao salvar arquivo.');
      }
    } catch {
      notify('Falha ao salvar alterações.');
    } finally {
      setSavingText(false);
    }
  };

  const renderEntryIcon = (entry: StorageEntry) => {
    if (entry.isDir) return <Folder className="w-5 h-5 shrink-0" style={{ color: theme.accent }} />;
    if (entry.isVideo) return <FileVideo className="w-5 h-5 shrink-0" style={{ color: theme.accent }} />;
    if (entry.isAudio) return <FileAudio className="w-5 h-5 shrink-0" style={{ color: theme.accent }} />;
    if (entry.isRadio) return <Radio className="w-5 h-5 shrink-0" style={{ color: theme.accent }} />;
    if (entry.isPlaylist) return <ListMusic className="w-5 h-5 shrink-0" style={{ color: theme.accent }} />;
    if (entry.isArchive) return <Archive className="w-5 h-5 shrink-0" style={{ color: theme.muted }} />;
    return <FileText className="w-5 h-5 shrink-0" style={{ color: theme.muted }} />;
  };

  return (
    <div className="h-full flex flex-col gap-5 min-h-0">
      {/* Quick Roots & Actions */}
      <div className="flex flex-wrap items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {quickRoots.map((root) => {
            const active = curPath === root.path;
            return (
              <button
                key={root.path}
                type="button"
                onClick={() => void loadDir(root.path)}
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-sm font-semibold whitespace-nowrap shrink-0 transition-colors"
                style={{
                  backgroundColor: active ? theme.accent : theme.panel,
                  color: active ? (theme.isLight ? '#ffffff' : '#080a0c') : theme.text,
                  border: active ? `1px solid ${theme.accent}` : `1px solid ${themeHairline(theme)}`,
                }}
              >
                <HardDrive className="w-3.5 h-3.5" />
                {root.label}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {curPath !== '/' && (
            <button
              type="button"
              onClick={() => void loadDir(parentPath)}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-sm font-semibold whitespace-nowrap"
              style={{
                backgroundColor: theme.panel,
                color: theme.text,
                border: `1px solid ${themeHairline(theme)}`,
              }}
            >
              <ArrowUp className="w-4 h-4" />
              Subir
            </button>
          )}
          <button
            type="button"
            onClick={() => setMkdirOpen((v) => !v)}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-sm font-semibold whitespace-nowrap"
            style={{
              backgroundColor: theme.panel,
              color: theme.text,
              border: `1px solid ${themeHairline(theme)}`,
            }}
          >
            <FolderPlus className="w-4 h-4" />
            Nova pasta
          </button>
          <button
            type="button"
            onClick={() => void loadDir(curPath)}
            className="p-2 rounded-lg"
            style={{
              backgroundColor: theme.panel,
              color: theme.text,
              border: `1px solid ${themeHairline(theme)}`,
            }}
            aria-label="Atualizar pasta"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Inline New Folder Form */}
      {mkdirOpen && (
        <form
          onSubmit={handleCreateFolder}
          className="rounded-xl p-3.5 flex items-center gap-3 shrink-0"
          style={tvPanelStyle(theme, true)}
        >
          <input
            type="text"
            value={mkdirName}
            onChange={(e) => setMkdirName(e.target.value)}
            placeholder="Nome da nova pasta (ex: Filmes 4K)..."
            className="flex-1 bg-transparent text-sm outline-none px-2"
            style={{ color: theme.text }}
            autoFocus
          />
          <button
            type="submit"
            className="px-4 py-1.5 rounded-lg text-sm font-bold whitespace-nowrap"
            style={{
              backgroundColor: theme.accent,
              color: theme.isLight ? '#ffffff' : '#080a0c',
            }}
          >
            Criar
          </button>
          <button
            type="button"
            onClick={() => setMkdirOpen(false)}
            className="p-1.5 rounded-lg"
            style={{ color: theme.muted }}
          >
            <X className="w-4 h-4" />
          </button>
        </form>
      )}

      {/* Main Split Explorer */}
      <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Directory List */}
        <div
          className="lg:col-span-7 rounded-2xl p-4 flex flex-col min-h-0 overflow-hidden"
          style={tvPanelStyle(theme)}
        >
          <div
            className="flex items-center justify-between pb-3 mb-3 border-b text-xs"
            style={{ borderColor: themeHairline(theme), color: theme.muted }}
          >
            <span className="font-mono font-semibold truncate" style={{ color: theme.text }}>
              {curPath}
            </span>
            <span className="tabular-nums shrink-0">{entries.length} itens</span>
          </div>

          {loading ? (
            <div className="flex-1 flex items-center justify-center text-sm" style={{ color: theme.muted }}>
              Lendo armazenamento do Android TV Box...
            </div>
          ) : entries.length === 0 ? (
            <div className="flex-1 flex items-center justify-center text-sm" style={{ color: theme.muted }}>
              Esta pasta está vazia.
            </div>
          ) : (
            <div className="flex-1 overflow-y-auto space-y-2 pr-1">
              {entries.map((entry) => {
                const isSel = selected?.path === entry.path;
                return (
                  <div
                    key={entry.path}
                    className="rounded-xl p-3 flex items-center justify-between gap-3 transition-all"
                    style={tvCardStyle(theme, isSel)}
                  >
                    <button
                      type="button"
                      onClick={() => void openEntry(entry)}
                      className="flex items-center gap-3 min-w-0 flex-1 text-left"
                    >
                      {renderEntryIcon(entry)}
                      <div className="min-w-0">
                        <div className="text-sm font-semibold truncate">{entry.name}</div>
                        <div className="text-xs flex items-center gap-2 mt-0.5" style={{ color: theme.muted }}>
                          <span>
                            {entry.isDir
                              ? 'Pasta'
                              : entry.isVideo
                              ? 'Vídeo'
                              : entry.isAudio
                              ? 'Áudio'
                              : entry.isRadio
                              ? 'Rádio'
                              : entry.isPlaylist
                              ? 'Lista IPTV'
                              : entry.isArchive
                              ? 'ZIP'
                              : entry.isPdf
                              ? 'PDF'
                              : 'Texto'}
                          </span>
                          {!entry.isDir && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="tabular-nums">{formatBytes(entry.size)}</span>
                            </>
                          )}
                        </div>
                      </div>
                    </button>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          setRenameTarget(entry);
                          setRenameValue(entry.name);
                        }}
                        className="p-2 rounded-lg hover:bg-white/10 transition-colors"
                        style={{ color: theme.muted }}
                        title="Renomear"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDelete(entry)}
                        className="p-2 rounded-lg hover:bg-red-500/20 text-red-400 transition-colors"
                        title="Excluir"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Right Preview / Playlist / Archive / PDF Inspector */}
        <div
          className="lg:col-span-5 rounded-2xl p-5 flex flex-col min-h-0 overflow-hidden"
          style={tvPanelStyle(theme)}
        >
          {playlistView ? (
            <div className="flex flex-col h-full min-h-0">
              <div className="flex items-center justify-between pb-3 mb-3 border-b" style={{ borderColor: themeHairline(theme) }}>
                <div className="min-w-0">
                  <div className="text-base font-bold truncate">{playlistView.name}</div>
                  <div className="text-xs tabular-nums" style={{ color: theme.muted }}>
                    {playlistView.items.length} transmissões encontradas
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setPlaylistView(null)}
                  className="p-1.5 rounded-lg"
                  style={{ color: theme.muted }}
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="flex-1 overflow-y-auto space-y-2 pr-1">
                {playlistView.items.map((item, idx) => (
                  <button
                    key={`${item.url}-${idx}`}
                    type="button"
                    onClick={() => {
                      const targetUrl = item.isLocal
                        ? `/api/fm/raw?path=${encodeURIComponent(item.url)}`
                        : item.url;
                      if (item.isVideo) {
                        onPlayVideoUrl(item.title, targetUrl, !item.isLocal, item.group);
                      } else {
                        onPlayAudioUrl(item.title, targetUrl, item.group);
                      }
                    }}
                    className="w-full p-3 rounded-xl flex items-center justify-between gap-3 text-left transition-colors"
                    style={tvCardStyle(theme, false)}
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-semibold truncate">{item.title}</div>
                      <div className="text-xs truncate" style={{ color: theme.muted }}>
                        {item.group}
                      </div>
                    </div>
                    <Play className="w-4 h-4 shrink-0" style={{ color: theme.accent }} />
                  </button>
                ))}
              </div>
            </div>
          ) : archiveView ? (
            <div className="flex flex-col h-full min-h-0">
              <div className="flex items-center justify-between pb-3 mb-3 border-b" style={{ borderColor: themeHairline(theme) }}>
                <div className="min-w-0">
                  <div className="text-base font-bold truncate">Conteúdo do ZIP</div>
                  <div className="text-xs tabular-nums" style={{ color: theme.muted }}>
                    {archiveView.count} arquivos · {formatBytes(archiveView.totalSize)}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => void handleExtractArchive(archiveView.archivePath)}
                  className="px-3.5 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap"
                  style={{
                    backgroundColor: theme.accent,
                    color: theme.isLight ? '#ffffff' : '#080a0c',
                  }}
                >
                  Extrair aqui
                </button>
              </div>
              <div className="flex-1 overflow-y-auto space-y-1.5 pr-1 text-xs">
                {archiveView.items.map((it, idx) => (
                  <div
                    key={`${it.name}-${idx}`}
                    className="flex items-center justify-between gap-2 py-1.5 border-b"
                    style={{ borderColor: themeHairline(theme) }}
                  >
                    <span className="truncate">{it.name}</span>
                    <span className="tabular-nums shrink-0" style={{ color: theme.muted }}>
                      {it.isDir ? 'Pasta' : formatBytes(it.size)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          ) : pdfUrl ? (
            <div className="flex flex-col h-full min-h-0">
              <div className="flex items-center justify-between pb-3 mb-3 border-b" style={{ borderColor: themeHairline(theme) }}>
                <span className="text-sm font-bold truncate">{pdfUrl.name}</span>
                <button type="button" onClick={() => setPdfUrl(null)} style={{ color: theme.muted }}>
                  <X className="w-4 h-4" />
                </button>
              </div>
              <iframe
                src={pdfUrl.url}
                title={pdfUrl.name}
                className="flex-1 w-full rounded-xl bg-white"
              />
            </div>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-center p-6">
              <div
                className="w-14 h-14 rounded-2xl flex items-center justify-center mb-4"
                style={{ backgroundColor: rgbToRgba(theme.accent, 0.14) }}
              >
                <HardDrive className="w-7 h-7" style={{ color: theme.accent }} />
              </div>
              <div className="text-base font-bold">Armazenamento e Pen Drive USB</div>
              <p className="text-sm mt-1.5 max-w-xs" style={{ color: theme.muted }}>
                Clique em qualquer vídeo, música, lista M3U8, rádio PLS, documento ou arquivo ZIP para reproduzir ou inspecionar na TV.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Text Editor Modal */}
      {textModal && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-6">
          <div
            className="w-full max-w-3xl rounded-2xl p-6 flex flex-col gap-4 max-h-[85vh]"
            style={tvPanelStyle(theme, true)}
          >
            <div className="flex items-center justify-between">
              <span className="text-lg font-bold truncate">{textModal.name}</span>
              <button type="button" onClick={() => setTextModal(null)} style={{ color: theme.muted }}>
                <X className="w-5 h-5" />
              </button>
            </div>
            <textarea
              value={textModal.content}
              onChange={(e) => setTextModal({ ...textModal, content: e.target.value })}
              className="w-full h-80 p-4 rounded-xl font-mono text-sm outline-none resize-none"
              style={{
                backgroundColor: theme.bg,
                color: theme.text,
                border: `1px solid ${themeHairline(theme)}`,
              }}
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setTextModal(null)}
                className="px-4 py-2 rounded-lg text-sm font-semibold"
                style={{ backgroundColor: theme.panel, color: theme.text }}
              >
                Fechar
              </button>
              <button
                type="button"
                disabled={savingText}
                onClick={() => void handleSaveText()}
                className="flex items-center gap-2 px-5 py-2 rounded-lg text-sm font-bold"
                style={{
                  backgroundColor: theme.accent,
                  color: theme.isLight ? '#ffffff' : '#080a0c',
                }}
              >
                <Save className="w-4 h-4" />
                {savingText ? 'Salvando...' : 'Salvar'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Rename Modal */}
      {renameTarget && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-6">
          <form
            onSubmit={handleRename}
            className="w-full max-w-md rounded-2xl p-6 flex flex-col gap-4"
            style={tvPanelStyle(theme, true)}
          >
            <h3 className="text-lg font-bold">Renomear item</h3>
            <input
              type="text"
              value={renameValue}
              onChange={(e) => setRenameValue(e.target.value)}
              className="px-4 py-2.5 rounded-lg text-sm outline-none"
              style={{
                backgroundColor: theme.bg,
                color: theme.text,
                border: `1px solid ${themeHairline(theme)}`,
              }}
              autoFocus
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setRenameTarget(null)}
                className="px-4 py-2 rounded-lg text-sm font-semibold"
                style={{ backgroundColor: theme.panel, color: theme.text }}
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-lg text-sm font-bold"
                style={{
                  backgroundColor: theme.accent,
                  color: theme.isLight ? '#ffffff' : '#080a0c',
                }}
              >
                Salvar nome
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Confirm Delete Modal */}
      {confirmDelete && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-6">
          <div
            className="w-full max-w-md rounded-2xl p-6 flex flex-col gap-4"
            style={tvPanelStyle(theme, true)}
          >
            <h3 className="text-lg font-bold">Confirmar exclusão</h3>
            <p className="text-sm" style={{ color: theme.muted }}>
              Deseja remover permanentemente <strong>{confirmDelete.name}</strong> do armazenamento?
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmDelete(null)}
                className="px-4 py-2 rounded-lg text-sm font-semibold"
                style={{ backgroundColor: theme.panel, color: theme.text }}
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => void handleDelete(confirmDelete)}
                className="px-5 py-2 rounded-lg text-sm font-bold bg-red-600 text-white"
              >
                Excluir
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
