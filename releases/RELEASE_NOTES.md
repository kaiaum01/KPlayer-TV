# KPlayer TV v3.2.0 — Refinamento Completo Android TV OS Launcher

Interface **10-Foot Android TV OS Launcher** completa para **Android TV Box**, **Google TV** e **Smart TVs Android**, agora com todos os refinamentos de TV Box: zapping sem sair do vídeo, ícones reais de apps, busca global por voz, bandeja de sistema viva, PIN parental e assinatura fixa para Auto-Update OTA.

---

## Novidades da v3.2.0

- **Assinatura Fixa de Release (Keystore) no CI/CD:** Suporte opcional aos secrets `ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS` e `ANDROID_KEY_PASSWORD` no Gradle e GitHub Actions para garantir atualizações OTA por cima da versão instalada sem erro de assinatura.
- **Ícones Reais de Aplicativos & Favoritos Fixáveis:** Os aplicativos instalados no Android TV Box exibem seus ícones oficiais nativos e podem ser fixados ou removidos diretamente da tela inicial do Launcher.
- **Navegação D-Pad 10-Foot Fluida + Teclas Físicas do Controle:** Animação suave de escala ao focar cartões no controle remoto, foco inicial no botão principal do Hero e suporte às teclas `MENU`, `SEARCH`, `CH+` e `CH-`.
- **Player de Vídeo & IPTV Pro:** Gaveta lateral de **Zapping Rápido** sem sair da transmissão, barra superior com **EPG ao vivo (Agora / A seguir)** e progresso, troca instantânea de proporção de tela (`Conter`, `Preencher`, `Original`) e reconexão automática de streams com botão manual de reconectar.
- **Continuar Assistindo & Recentes:** Novo trilho logo abaixo do Hero com histórico persistido dos últimos canais IPTV, rádios, vídeos e músicas reproduzidos para retomada em 1 clique.
- **Busca Global Unificada com Comando de Voz:** Pesquise simultaneamente em IPTV, Rádios, Músicas, Vídeos e Aplicativos usando o microfone do controle remoto (`RecognizerIntent` no Android TV / Web Speech API na Web).
- **Bandeja de Sistema Viva & PIN Parental de 4 Dígitos:** Temperatura local em tempo real, ícone real de rede (`Ethernet` / `Wi-Fi` / `Offline`), detecção automática de **Pen Drive USB** conectado e proteção por PIN de 4 dígitos (SHA-256) para listas privadas.

---

## Como Instalar ou Atualizar no Android TV Box

1. **Instalação Inicial:** Baixe `KPlayer-TV-v3.2.0-AndroidTV.apk` nos anexos desta release e instale no seu TV Box (via Pen Drive USB ou Downloader).
2. **Definir como Lançador Padrão:** Pressione **HOME (Casinha)** no controle remoto ou abra **Ajustes → Definir como Lançador Padrão**.
3. **Atualizações Automáticas Futuras:** Configure os 4 secrets de Keystore no repositório GitHub (detalhes em `docs/ANDROID.md`) para que todas as releases futuras sejam instaladas automaticamente pelo Auto-Update sem precisar desinstalar a versão anterior.
