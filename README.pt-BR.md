# KPlayer TV — Central de Mídia para Android TV Box (v3.0.0)

Central de mídia 10-foot (16:9 / 4K) projetada para **Android TV Box** e navegação completa por controle remoto (D-Pad, OK, Voltar).

## Recursos Principais

- **IPTV & Guia EPG:** Canais ao vivo com grade EPG, catálogo de filmes, séries por temporada/episódio, listas personalizadas `.m3u` / `.m3u8` (URL ou arquivo) e controle parental (+18 bloqueado por padrão).
- **Rádio Online:** Diretório mundial Radio-Browser por gênero + suas próprias estações `.pls` / `.m3u` e favoritos.
- **Músicas Hi-Fi:** Reprodução local/USB com letras sincronizadas (`.LRC`), 10 visualizadores de áudio, equalizador de 3 bandas e timer de sono.
- **Vídeos Locais & Cinema:** Player fullscreen com suporte a HLS (`.m3u8`), MP4, MKV e WebM, proporção de tela e atalhos de controle remoto.
- **Placar da Bola:** Resultados ao vivo (Brasil e Europa) com estatísticas, eventos e escalações.
- **Notícias & Clima:** Leitor de manchetes em português e previsão do tempo Open-Meteo (horária e 7 dias) com localização por IP ou busca manual.
- **Arquivos & Pen Drive USB:** Explorador de pastas (`/Movies`, `/Music`, `/IPTV`, `/Radios`, `/Downloads`, `/USB_Drive`), leitura de listas, PDFs, textos e extração de ZIPs.
- **14 Temas & Modo Ambiente:** Paletas de alto contraste para sala de estar e descanso de tela com relógio, clima e visualizador.

## Projeto Nativo Android TV Box

O código nativo em Kotlin + Jetpack Compose + Media3 (ExoPlayer) com suporte ao launcher **Android TV Leanback** está em `android/`. Consulte `docs/ANDROID.md` para instruções de compilação do APK.

## Desenvolvimento Web

```bash
npm install
npm run dev
```
