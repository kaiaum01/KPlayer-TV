# KPlayer TV v3.0.0 — Central de Mídia para Android TV Box

O **KPlayer TV** é uma central de mídia completa projetada exclusivamente para **Android TV Box**, **Google TV** e **Smart TVs Android** (API 26–35 / Android 8.0+), otimizada para navegação 100% por controle remoto **D-Pad** (Setas, OK, Voltar, Menu, Play/Pause) em telas 16:9 e 4K.

## Recursos

- **Interface 10-Foot Leanback (16:9):** barra lateral de navegação com foco D-Pad de alto contraste, margens seguras de overscan e tipografia legível à distância.
- **IPTV ao Vivo + EPG + Filmes e Séries:** catálogo por categorias, guia de programação ao vivo (Agora / A seguir), busca instantânea, importação de listas `.m3u` / `.m3u8` (URL ou arquivo local/USB) e player HLS/MP4 em tela cheia.
- **Rádio Online:** estações do Brasil e do mundo via Radio-Browser + estações locais `.pls` / `.m3u` e favoritos.
- **Músicas Hi-Fi & Visualizadores:** leitura local/USB, letras sincronizadas `.LRC` clicáveis, 10 visualizadores reativos ao áudio, equalizador de 5 bandas, timer de sono e modo Protetor de Tela Ambiente na TV.
- **Vídeos Locais:** reprodução em tela cheia com proporção de tela (`Conter`, `Preencher`, `Esticar`) e controle de velocidade (`0.75x` a `2.0x`).
- **Placar da Bola:** jogos ao vivo, encerrados e futuros com estatísticas, eventos e escalações.
- **Notícias & Clima:** manchetes atualizadas por categoria e previsão do tempo completa (Open-Meteo).
- **Explorador de Armazenamento & Pen Drive USB:** navegue pelas pastas `/Movies`, `/Music`, `/Downloads`, `/IPTV`, `/Radios` e `/USB_Drive`, reproduza mídias diretamente, leia documentos e descompacte arquivos `.zip`.

## Compilar APK para Android TV Box

Requisitos: **JDK 17**, **Android SDK (API 35)** e **Gradle 8.10.2**.

```bash
cd android
gradle assembleRelease --no-daemon
```

O APK é gerado em `android/app/build/outputs/apk/release/app-release.apk` (também compilado automaticamente via `.github/workflows/android-build.yml`).
