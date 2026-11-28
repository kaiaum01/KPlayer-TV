# KPlayer TV v3.2.0 — Lançador Padrão & Central de Mídia para Android TV Box

O **KPlayer TV** é um lançador principal (`CATEGORY_HOME` / `RoleManager.ROLE_HOME`) e central de mídia completa projetada exclusivamente para **Android TV Box**, **Google TV** e **Smart TVs Android** (API 26–35 / Android 8.0+), otimizada para navegação 100% por controle remoto **D-Pad** (Setas, OK, Voltar, Menu, Busca, CH+/CH-, Play/Pause) em telas 16:9 e 4K.

## Recursos

- **Interface 10-Foot OS Launcher (16:9):** barra superior 3-zonas com relógio, clima local, rede real (`Ethernet`/`Wi-Fi`), detecção de Pen Drive USB, Hero Cinema com papéis de parede 4K, trilho **Continuar Assistindo & Recentes**, Central Embutida com foco D-Pad animado e ícones reais dos apps instalados (com fixação de favoritos).
- **Lançador Padrão & Modo Imersivo:** detecção automática de Home/Launcher Intent com remoção da barra de status e navegação do sistema quando operando como tela inicial.
- **IPTV ao Vivo + EPG + Zapping Pro:** gaveta lateral de zapping sem sair do vídeo, guia de programação ao vivo (Agora / A seguir) no OSD, proporção de tela, reconexão automática de streams, listas `.m3u` / `.m3u8` e proteção por **PIN parental de 4 dígitos (SHA-256)** para listas privadas.
- **Busca Global com Voz:** pesquisa unificada em canais IPTV, rádios, músicas, vídeos e apps instalados com suporte ao microfone do controle remoto (`RecognizerIntent`).
- **Rádio Online, Músicas Hi-Fi, Vídeos USB, Esportes, Notícias & Clima:** tudo integrado diretamente no launcher sem depender de apps externos.
- **Auto-Update OTA:** verificação automática via `updates/latest.json` e GitHub Releases com download, validação SHA-256 e instalação em 1 clique.

## Compilar APK para Android TV Box

Requisitos: **JDK 17**, **Android SDK (API 35)** e **Gradle 8.10.2**.

```bash
cd android
gradle assembleRelease --no-daemon
```

O APK é gerado em `android/app/build/outputs/apk/release/app-release.apk` (também compilado automaticamente via `.github/workflows/auto-update.yml` e `.github/workflows/android-build.yml`).

## Configurar Assinatura Fixa (Release Keystore) para Auto-Update OTA

Para que o Android TV permita atualizar o APK por cima da versão anterior sem conflito de assinatura, gere uma keystore fixa uma única vez e cadastre os 4 secrets no GitHub (**Settings → Secrets and variables → Actions**):

```bash
keytool -genkey -v -keystore release-keystore.jks \
  -keyalg RSA -keysize 2048 -validity 10000 \
  -alias kplayer-tv
base64 -w 0 release-keystore.jks > keystore.b64
```

Cadastre os 4 **Repository Secrets**:
- `ANDROID_KEYSTORE_BASE64` — conteúdo em base64 do arquivo `release-keystore.jks`
- `ANDROID_KEYSTORE_PASSWORD` — senha da keystore
- `ANDROID_KEY_ALIAS` — alias da chave (ex: `kplayer-tv`)
- `ANDROID_KEY_PASSWORD` — senha da chave

Se esses secrets não forem definidos, o workflow continua compilando normalmente usando a assinatura de debug como fallback.
