# KPlayer TV — Documentação Completa de Funções, APIs e Links

Guia técnico completo para reutilizar e integrar todas as funcionalidades, rotas de API interna (`/api/*`), fontes de dados e links externos do **KPlayer TV (v0.0.2)** em outro projeto (Web React/Node.js ou Android TV Kotlin/Compose).

---

## 1. Visão Geral da Arquitetura

O projeto possui duas camadas integradas que consomem as mesmas fontes externas:

- **Web / Servidor Local**: React + Vite + TypeScript (`src/`) servido por um backend Express (`server.ts` + `server/tuyaService.ts`) na porta `3000`.
- **Android TV Box Nativo**: Kotlin + Jetpack Compose + Media3 ExoPlayer (`android/app/src/main/java/io/kplayer/android/`).

---

## 2. Catálogo Completo de Funções

### 2.1 Launcher TV & Navegação por Controle Remoto (D-Pad)
- **Navegação Espacial 2D por Setas (`src/utils/tvDpadNav.ts` / `TvLauncherShell.kt`)**: movimentação direcional (`Cima`, `Baixo`, `Esquerda`, `Direita`, `OK/Enter`, `Voltar`) entre botões com foco de alto contraste (`.tv-focus-btn` / `focusable()`).
- **4 Temas Cinematográficos (`src/themes.ts` / `KPlayerThemes.kt`)**: `Cinema`, `Glass`, `Midnight`, `Minimal` + temas adicionais e seleção de papel de parede.
- **Tela Inicial Minimalista (`TvLauncherHome.tsx` / `TvLauncherHomeScreen`)**: relógio em tempo real, data localizada, clima resumido, grade principal de 6 botões, **botões rápidos Liga/Desliga da Casa Smart** configuráveis direto na inicial e seção *Continuar* (histórico recente).
- **Android Home Launcher (`DefaultLauncherManager.kt` / `BootCompletedReceiver.kt`)**: configuração para definir o app como lançador padrão (`CATEGORY_HOME`) e iniciar automaticamente com o TV Box.
- **Modo Paisagem / Descanso de Tela (`ScreensaverOverlay.tsx`)**: descanso de tela com relógio, clima e visualizador de áudio.
- **Backup e Restauração (`FlixSettingsPanels.tsx` / `FlixLauncherPrefs.kt`)**: exportação e importação das configurações em JSON, perfis de usuário e suporte a idiomas (`PT-BR`, `EN`, `ES`).

### 2.2 TV ao Vivo (IPTV), Filmes, Séries & Guia EPG
- **Layout Split-Screen TV (`TvIptvView.tsx` / `IptvPortraitScreen`)**:
  - Coluna esquerda com faixa horizontal de categorias e lista numerada de canais/títulos.
  - Coluna direita com **player reproduzindo ao vivo lado a lado** (HLS via `hls.js` na Web; ExoPlayer `PlayerView` no Android TV) + cartão EPG com programa atual, horário e próximo programa.
  - **1º clique**: reproduz no player lateral; **2º clique** no mesmo canal (ou botão **Tela Cheia**): expande sem interromper o stream.
- **Busca por Botão**: botão compacto **Buscar** que abre o filtro sob demanda sem ocupar o topo da tela.
- **Catálogo de Filmes e Séries por Categorias**:
  - **Destaques**: *Em alta*, *Lançamentos*.
  - **Categorias Especiais**: *Animes*, *Doramas*, *Infantil/Kids*, *Novelas*.
  - **Gêneros TMDB**: *Ação*, *Comédia*, *Drama*, *Terror*, *Animação*, *Ficção Científica*, *Romance*, *Suspense*, etc.
  - **Índice A–Z** sob demanda (`#`, `A`–`Z`) + seleção de **Temporadas e Episódios** para séries.
- **Guia de Programação EPG (XMLTV)**: download em segundo plano e cache de arquivos `.xml.gz` com programa atual, barra de progresso e próximo programa.
- **Listas do Usuário (`.m3u` / `.m3u8`)**: adicionar por URL ou upload de arquivo local, remoção de listas e bloqueio opcional por **PIN parental de 4 dígitos** (hash SHA-256).
- **Proxy de Streaming (`/api/stream`)**: retransmite HLS (`.m3u8`), TS e MP4 contornando CORS e reescrevendo playlists relativas com validação contra SSRF.

### 2.3 Casa Inteligente (Tuya / Smart Life)
- **Login Oficial por QR Code (`server/tuyaService.ts` / `TuyaQrAuthManager.kt`)**:
  - Gera QR Code com token temporário para escanear diretamente pelo app **Smart Life** no celular (sem digitar senha ou chaves de nuvem).
  - Polling automático de autenticação, renovação automática de `access_token` via `refresh_token` e logout seguro.
- **Descoberta Local em Rede (LAN UDP)**: escuta broadcasts Tuya nas portas **UDP 6666** (texto/v3.1) e **UDP 6667** (criptografado AES-128-ECB/v3.3–v3.4).
- **Controle Direto Local (LAN TCP)**: envio de comandos de Data Points (DPs) pela porta **TCP 6668** (protocolo Tuya v3.3).
- **Controle via Nuvem (Cloud QR & OpenAPI)**:
  - Ligar / desligar individualmente (`switch_1`, `switch_led`, etc.).
  - **Botões Liga / Desliga na Tela Inicial**: seletor *"Escolher botões"* na Home e botão *"Fixar / Na inicial"* na aba Casa Smart.
  - **Desligar Tudo / Modo Cinema**: desligamento em lote por categoria (ex.: somente lâmpadas ou todos os dispositivos).
  - Ajustes avançados por dispositivo: brilho, temperatura de cor, cores/cenas RGB, timer regressivo e comandos DP personalizados.

### 2.4 Rádio Online
- **Diretório Aberto Radio-Browser (`TvRadioView.tsx` / `RadioPortraitScreen`)**: busca por país, tags/gêneros (*Brasil*, *Mais ouvidas*, *Pop*, *Rock*, *Notícias*, *Sertanejo*, *MPB*, *Eletrônica*, *Lo-Fi*), favoritos e rádios personalizadas do usuário (`.m3u`/`.pls`).

### 2.5 Esportes (Placar da Bola)
- **Placar ao Vivo (`TvSportsView.tsx` / `FootballPortraitScreen`)**: partidas do Brasil, América do Sul e Europa via API pública da ESPN, filtro de **Time Favorito** e tela de detalhes da partida (estádio, árbitro, estatísticas, eventos/gols e escalações).

### 2.6 Clima, Localização & Notícias
- **Clima (`TvWeatherView.tsx`)**: detecção automática de localização por IP, busca manual de cidades, temperatura atual, previsão horária e previsão de **7 dias**.
- **Notícias (`TvNewsView.tsx`)**: agregador de feeds RSS brasileiros (*G1*, *GE*, *BBC Brasil*) com suporte opcional à API **NewsData.io**.

### 2.7 Mídia Local, Armazenamento USB & Apps do TV Box
- **Player de Música (`TvMusicView.tsx`)**: fila de reprodução, shuffle, repeat, equalizador de 5 bandas, timer de sono, letras sincronizadas (`.lrc`) e visualizador de áudio.
- **Player de Vídeo (`VideoScreen.tsx` / `KPlayerEngine.kt`)**: suporte a MP4/MKV/WebM/HLS, ajuste de tela (*Conter*, *Preencher*, *Original*), velocidade e troca rápida de canais (zapping).
- **Gerenciador de Arquivos / USB (`TvStorageView.tsx`)**: navegação de pastas locais/USB, leitura/edição de texto, visualizador de PDF, leitura de playlists `.m3u`/`.pls`, listagem de arquivos compactados e operações assíncronas (`mkdir`, `rename`, copiar/mover/excluir com progresso e cancelamento).
- **Apps do TV Box (`TvAppsDrawerView.tsx` / `InstalledAppsRepository.kt`)**: lista e abre apps Android instalados com ícones reais e sistema de apps fixados.

### 2.8 Atualização Automática (Auto-Update)
- **Web (`server.ts` + `App.tsx`)**: verifica `updates/latest.json` na inicialização e a cada **15 minutos**, permitindo sincronização automática quando ativado em Ajustes.
- **Android TV (`AutoUpdater.kt` + `MainActivity.kt`)**: verifica na abertura e a cada **30 minutos**, baixa o APK somente de domínios HTTPS oficiais do GitHub, valida o hash **SHA-256**, valida a compatibilidade da **assinatura do APK** e abre o instalador automaticamente quando nenhum vídeo está em reprodução.

---

## 3. Referência Completa da API Interna (Backend Express — `/api/*`)

Base local padrão: `http://localhost:3000`

### 3.1 IPTV, Filmes, Séries & Streaming
| Método | Endpoint | Parâmetros / Body | Descrição |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/iptv/categories` | `?source=canais\|filmes\|series\|usuario\|adult18\|xvideos&refresh=1` | Lista categorias, destaques, gêneros e playlists do usuário |
| `GET` | `/api/iptv/items` | `?source=...&category=...&refresh=1` | Lista canais, filmes ou séries de uma categoria (`all`, `grp:`, `shelf:`, `cat:`, `gen:`, `az:`) |
| `GET` | `/api/iptv/epg` | `?channel=...&tvgId=...` | Retorna programação ao vivo atual (`now`) e próxima (`next`) via XMLTV |
| `GET` | `/api/iptv/episodes` | `?title=...&letter=...&shard=...` | Carrega temporadas e episódios de uma série |
| `GET` | `/api/iptv` | `?source=canais\|filmes&refresh=1` | Atalho rápido de canais ou filmes em alta |
| `GET` | `/api/iptv/adult/resolve` | `?provider=pornhub\|xvideos&id=...&url=...` | Resolve URL de stream sob demanda |
| `POST` | `/api/iptv/user/url` | `{ "name": "Minha TV", "url": "https://.../lista.m3u8" }` | Salva uma playlist M3U remota do usuário |
| `POST` | `/api/iptv/user/upload` | `{ "filename": "lista.m3u", "content": "#EXTM3U..." }` | Importa arquivo `.m3u` / `.m3u8` / `.txt` |
| `DELETE` | `/api/iptv/user` | `{ "kind": "url\|file", "target": "..." }` | Remove uma lista personalizada do usuário |
| `GET` | `/api/stream` | `?url=https://...` | Proxy seguro de streaming (HLS `.m3u8`, MP4, áudio) com reescrita de segmentos |

### 3.2 Casa Inteligente (Tuya / Smart Life)
| Método | Endpoint | Parâmetros / Body | Descrição |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/tuya/status` | — | Retorna status da conexão QR, nuvem OpenAPI, região e dispositivos LAN |
| `POST` | `/api/tuya/qr/start` | `{ "userCode": "opcional" }` | Inicia sessão de login QR Code Smart Life e retorna URL/token do QR |
| `POST` | `/api/tuya/qr/poll` | `{ "token": "..." }` | Consulta se o usuário já confirmou o login no celular |
| `POST` | `/api/tuya/qr/logout` | — | Encerra a sessão QR Code salva |
| `GET` | `/api/tuya/devices` | `?refresh=1` | Lista dispositivos reais (nuvem QR / OpenAPI + descoberta LAN) |
| `POST` | `/api/tuya/scan` | — | Executa varredura LAN UDP (portas 6666/6667) na rede local |
| `GET` | `/api/tuya/devices/:id/spec` | — | Retorna especificações e funções suportadas (DPs) do dispositivo |
| `POST` | `/api/tuya/devices/:id/commands` | `{ "commands": [{ "code": "switch_1", "value": true }] }` | Envia comandos de liga/desliga, brilho, cor, timer ou DP para o dispositivo |
| `POST` | `/api/tuya/devices/bulk-power` | `{ "power": false, "categories": ["dj"] }` | Liga ou desliga vários dispositivos em lote (ex.: Modo Cinema / Desligar Tudo) |

### 3.3 Rádio Online
| Método | Endpoint | Parâmetros / Body | Descrição |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/radio` | `?tag=...&country=BR&q=...&limit=60` | Busca estações de rádio ao vivo via Radio-Browser |
| `GET` | `/api/user-radios` | — | Retorna estações de rádio personalizadas salvas localmente |

### 3.4 Futebol / Esportes
| Método | Endpoint | Parâmetros / Body | Descrição |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/football` | `?region=all\|br\|eu&date=YYYYMMDD` | Lista jogos ao vivo, agendados e encerrados das principais ligas |
| `GET` | `/api/football/match` | `?league=bra.1&eventId=...` | Retorna detalhes completos do jogo (estatísticas, gols, cartões, escalações) |

### 3.5 Clima, Localização & Notícias
| Método | Endpoint | Parâmetros / Body | Descrição |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/location` | — | Detecta cidade, estado, país, latitude e longitude aproximados por IP |
| `GET` | `/api/weather/search` | `?q=Sao+Paulo` | Busca cidades por nome via Open-Meteo Geocoding |
| `GET` | `/api/weather` | `?lat=-23.55&lon=-46.63&name=São+Paulo` | Retorna clima atual, previsão horária e previsão de 7 dias |
| `GET` | `/api/news` | `?category=geral\|brasil\|mundo\|esportes\|entretenimento` | Retorna manchetes via RSS (G1, GE) ou NewsData.io |

### 3.6 Atualização Automática (Auto-Update)
| Método | Endpoint | Parâmetros / Body | Descrição |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/update/check` | `?refresh=1` | Compara versão instalada com `updates/latest.json` do GitHub |
| `GET` | `/api/update/history` | — | Retorna histórico de versões de `updates/history.json` |
| `POST` | `/api/update/repo` | `{ "repository": "usuario/repo", "branch": "main" }` | Altera repositório/branch de origem das atualizações |
| `POST` | `/api/update/apply` | — | Aplica atualização preservando pastas e listas do usuário |

### 3.7 Gerenciador de Arquivos / USB / PDF
| Método | Endpoint | Parâmetros / Body | Descrição |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/fm/list` | `?path=...` | Lista arquivos e pastas locais/USB |
| `GET` | `/api/fm/text` | `?path=...` | Lê conteúdo de arquivo de texto |
| `POST` | `/api/fm/text` | `{ "path": "...", "content": "..." }` | Salva edição em arquivo de texto |
| `GET` | `/api/fm/raw` | `?path=...` | Faz streaming/download direto de mídia ou arquivo local |
| `POST` | `/api/fm/parse-playlist` | `{ "path": "..." }` | Interpreta playlists `.m3u`, `.m3u8` e `.pls` |
| `GET` | `/api/fm/pdf` | `?path=...` | Serve arquivo PDF |
| `POST` | `/api/fm/pdf/info` | `{ "path": "..." }` | Retorna metadados/páginas de um PDF |
| `POST` | `/api/fm/mkdir` | `{ "path": "..." }` | Cria nova pasta |
| `POST` | `/api/fm/rename` | `{ "from": "...", "to": "..." }` | Renomeia arquivo ou pasta |
| `POST` | `/api/fm/archive/list` | `{ "path": "..." }` | Lista conteúdo de arquivos compactados (`.zip`, etc.) |
| `POST` | `/api/fm/job/start` | `{ "op": "copy\|move\|delete", "sources": [...], "dest": "..." }` | Inicia tarefa assíncrona em arquivos |
| `GET` | `/api/fm/job/:id` | — | Consulta progresso de tarefa em andamento |
| `POST` | `/api/fm/job/:id/cancel` | — | Cancela tarefa em andamento |

---

## 4. Todos os Links e APIs Externas Utilizadas

### 4.1 IPTV — Canais ao Vivo
- **Catálogo Principal (Saimo Canais)**:
  - Base: `https://canais-saimo.pages.dev/`
  - Catálogo completo: `https://canais-saimo.pages.dev/catalogo.txt`
  - Lista de canais: `https://canais-saimo.pages.dev/canais.txt`
- **Listas Abertas Complementares / Fallback**:
  - `https://raw.githubusercontent.com/Ramys/Iptv-Brasil-2026/master/Canais.m3u8`
  - `https://iptv-org.github.io/iptv/countries/br.m3u`
  - `https://iptv-org.github.io/iptv/languages/por.m3u`
- **Streams Públicos de Teste**:
  - NASA TV HLS: `https://ntv1.akamaized.net/hls/live/2014075/NASA-NTV1-HLS/master.m3u8`
  - Mux Test Stream: `https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8`

### 4.2 Filmes & Séries (Catálogo VOD + Capas)
- **Base Saimo Filmes & Séries**: `https://filmes-saimo.pages.dev/`
  - Índice de bases e contadores A–Z: `https://filmes-saimo.pages.dev/indice.txt`
  - Prateleiras de destaques (*Em alta*, *Lançamentos*): `https://filmes-saimo.pages.dev/destaques.txt`
  - Categorias especiais (*Animes*, *Doramas*, *Kids*, *Novelas*): `https://filmes-saimo.pages.dev/categorias.txt`
  - Gêneros TMDB (*Ação*, *Comédia*, *Drama*, *Terror*, etc.): `https://filmes-saimo.pages.dev/generos.txt`
  - Listas de filmes por letra: `https://filmes-saimo.pages.dev/filmes-{letra}.txt` (`num` para `#`, `a`–`z`)
  - Listas de séries por letra: `https://filmes-saimo.pages.dev/series-{letra}.txt`
  - Episódios por shard: `https://filmes-saimo.pages.dev/series-{letra}-{shard}.txt`
- **Capas / Pôsteres TMDB**: `https://image.tmdb.org/t/p/w342{caminho_poster}`
- **Addon Exemplo Stremio (opcional)**: `https://v3-cinemeta.strem.io/manifest.json`

### 4.3 Guia EPG (Programação de TV — XMLTV)
- `https://epgshare01.online/epgshare01/epg_ripper_BR1.xml.gz`
- `https://epgshare01.online/epgshare01/epg_ripper_BR2.xml.gz`

### 4.4 Rádio Online (Radio-Browser + Streams Exemplo)
- **Servidores Radio-Browser (API aberta JSON)**:
  - `https://de1.api.radio-browser.info`
  - `https://nl1.api.radio-browser.info`
  - `https://fr1.api.radio-browser.info`
  - `https://at1.api.radio-browser.info`
  - Exemplo de consulta: `https://de1.api.radio-browser.info/json/stations/search?countrycode=BR&hidebroken=true&order=clickcount&reverse=true&limit=60`
- **Streams de Exemplo**:
  - `https://ice1.somafm.com/groovesalad-128-mp3`
  - `https://ice1.somafm.com/defcon-128-mp3`
  - `https://stream.zeno.fm/f3wvbbqmdg8uv`

### 4.5 Futebol / Esportes (ESPN Public Soccer API)
- **Placar da rodada (Scoreboard)**:
  - `https://site.api.espn.com/apis/site/v2/sports/soccer/{liga}/scoreboard`
- **Detalhes completos da partida (Summary)**:
  - `https://site.api.espn.com/apis/site/v2/sports/soccer/{liga}/summary?event={eventId}`
- **Slugs de Ligas usadas**:
  - Brasil / América do Sul: `bra.1` (Brasileirão A), `bra.2` (Brasileirão B), `bra.copa_do_brasil`, `conmebol.libertadores`, `conmebol.sudamericana`
  - Europa: `uefa.champions`, `eng.1` (Premier League), `esp.1` (LaLiga), `ita.1` (Serie A Itália), `ger.1` (Bundesliga)

### 4.6 Clima & Geolocalização
- **Previsão do Tempo (Open-Meteo)**:
  - `https://api.open-meteo.com/v1/forecast?latitude={lat}&longitude={lon}&current=temperature_2m,weather_code,is_day&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&forecast_days=7&timezone=auto`
- **Busca de Cidades (Open-Meteo Geocoding)**:
  - `https://geocoding-api.open-meteo.com/v1/search?name={cidade}&count=6&language=pt&format=json`
- **Detecção de Localização por IP**:
  - `https://ipwho.is/`
  - `http://ip-api.com/json/?fields=status,city,regionName,region,country,lat,lon`

### 4.7 Notícias (RSS & API)
- **Feeds RSS Públicos**:
  - G1 Geral: `https://g1.globo.com/rss/g1/`
  - G1 Brasil: `https://g1.globo.com/rss/g1/brasil/`
  - G1 Mundo: `https://g1.globo.com/rss/g1/mundo/`
  - G1 Pop & Arte: `https://g1.globo.com/rss/g1/pop-arte/`
  - GE Esportes: `https://ge.globo.com/rss/ge/`
  - BBC Brasil: `https://feeds.bbci.co.uk/portuguese/rss.xml`
- **API Opcional (requer chave)**:
  - `https://newsdata.io/api/1/latest` (`NEWSDATA_API_KEY`)

### 4.8 Casa Inteligente (Tuya / Smart Life)
- **Login por QR Code (Smart Life OAuth)**:
  - Host inicial: `https://apigw.iotbing.com`
  - Iniciar QR: `POST /v1.0/m/life/home-assistant/qrcode/tokens?clientid=...`
  - Consultar status (Polling): `POST /v1.0/m/life/home-assistant/qrcode/tokens/{token}`
  - Renovar token: `GET /v1.0/m/token/{refreshToken}`
  - Listar residências e dispositivos: `GET /v1.0/m/life/users/homes` e `GET /v1.0/m/life/ha/home/devices`
- **Gateways Regionais Smart Life / Tuya OpenAPI**:
  - Américas (`us`): `https://apigw.tuyaus.com` / `https://openapi.tuyaus.com`
  - Américas Leste (`ue`): `https://apigw-ueaz.tuyaus.com` / `https://openapi-ueaz.tuyaus.com`
  - Europa Central (`eu`): `https://apigw.tuyaeu.com` / `https://openapi.tuyaeu.com`
  - Europa Oeste (`we`): `https://apigw-weaz.tuyaeu.com` / `https://openapi-weaz.tuyaeu.com`
  - China (`cn`): `https://apigw.tuyacn.com` / `https://openapi.tuyacn.com`
  - Índia (`in`): `https://apigw.tuyain.com` / `https://openapi.tuyain.com`
  - Ícones de dispositivos: `https://images.tuyaus.com/{iconPath}`
- **Protocolo Local LAN (sem internet)**:
  - Descoberta UDP: portas `6666` (v3.1) e `6667` (v3.3 / v3.4 AES-128-ECB)
  - Controle TCP: porta `6668` (protocolo v3.3)

### 4.9 Auto-Update (GitHub Releases & Manifestos)
- **Repositório Padrão**: `kaiaum01/KPlayer-TV` (branch `main`)
- **Manifesto da última versão**:
  - `https://raw.githubusercontent.com/kaiaum01/KPlayer-TV/main/updates/latest.json`
- **Histórico de versões**:
  - `https://raw.githubusercontent.com/kaiaum01/KPlayer-TV/main/updates/history.json`
- **API de Releases do GitHub**:
  - `https://api.github.com/repos/kaiaum01/KPlayer-TV/releases/latest`
- **Download direto do APK (exemplo v0.0.2)**:
  - `https://github.com/kaiaum01/KPlayer-TV/releases/download/v0.0.2/KPlayer-TV-v0.0.2-AndroidTV.apk`

---

## 5. Variáveis de Ambiente (`.env`)

A maioria dos recursos (IPTV, Filmes, Séries, EPG, Rádio, Futebol, Clima, RSS, Smart Life QR e LAN) funciona **sem nenhuma chave de API**. As variáveis abaixo são opcionais:

```env
# Opcional — Notícias via NewsData.io (sem chave, usa RSS G1/GE/BBC automaticamente)
NEWSDATA_API_KEY=

# Opcional — Tuya Cloud OpenAPI (sem chaves, usa Login QR Smart Life ou LAN UDP)
TUYA_ACCESS_ID=
TUYA_ACCESS_SECRET=
TUYA_REGION=us
TUYA_UID=
```

---

## 6. Mapa de Arquivos para Reutilizar em Outro Projeto

### Backend (Node.js / Express)
- `server.ts` — Todas as rotas `/api/*`, parsers Saimo IPTV/Filmes/Séries, EPG XMLTV, proxy `/api/stream`, Rádio, ESPN, Open-Meteo, RSS, gerenciador de arquivos e Auto-Update.
- `server/tuyaService.ts` — Login QR Smart Life, Tuya OpenAPI assinado (HMAC-SHA256), descoberta LAN UDP 6666/6667 e controle TCP 6668.

### Frontend Web (React + TypeScript)
- `src/components/TvLauncherHome.tsx` — Tela inicial minimalista com botões Liga/Desliga da Casa Smart.
- `src/components/TvIptvView.tsx` — TV ao Vivo split-screen com player lateral HLS + Filmes e Séries por categorias.
- `src/components/TvSmartHomeView.tsx` — Casa Inteligente com QR Code, controles avançados e fixação na Home.
- `src/components/VideoScreen.tsx` — Player de vídeo fullscreen com `hls.js` e troca de canais.
- `src/components/TvRadioView.tsx`, `TvSportsView.tsx`, `TvWeatherView.tsx`, `TvNewsView.tsx`, `TvMusicView.tsx`, `TvStorageView.tsx`, `TvAppsDrawerView.tsx`, `TvSettingsView.tsx`.
- `src/utils/tvDpadNav.ts` — Navegação espacial 2D por controle remoto / setas do teclado.

### Android TV Box Nativo (Kotlin + Jetpack Compose)
- `android/app/src/main/java/io/kplayer/android/data/NetworkRepository.kt` — Cliente HTTP para IPTV, Filmes/Séries por gênero, EPG XMLTV, Rádio, Futebol, Clima e Notícias.
- `android/app/src/main/java/io/kplayer/android/smarthome/TuyaQrAuthManager.kt` & `TuyaSmartManager.kt` — Login QR Smart Life e controle LAN/Cloud Tuya.
- `android/app/src/main/java/io/kplayer/android/player/KPlayerEngine.kt` — Motor Media3 ExoPlayer (áudio, vídeo, rádio, IPTV, equalizador).
- `android/app/src/main/java/io/kplayer/android/updater/AutoUpdater.kt` — Auto-update periódico com verificação SHA-256 e assinatura do APK.
- `android/app/src/main/java/io/kplayer/android/ui/` — Telas Compose TV (`TvLauncherShell.kt`, `AndroidScreens.kt`, `SmartHomeScreen.kt`, `FlixWidgets.kt`).
