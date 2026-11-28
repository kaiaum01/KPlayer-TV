# KPlayer TV v3.1.0 — Lançador Padrão Android TV Box & Auto-Update OTA

Interface **10-Foot Android TV OS Launcher** completa para **Android TV Box**, **Google TV** e **Smart TVs Android**, com detecção de Lançador Padrão, barra de status oculta e atualização automática via **GitHub Releases + Updater**.

---

## Novidades da v3.1.0

- **Interface 10-Foot do Visualizador Web aplicada ao APK Android TV:** Barra superior limpa em 3 zonas com relógio digital, Hero Cinema com 3 papéis de parede 4K (`Horizonte Alpino`, `Sala Cinema` e `Obsidiana`), Central Embutida com foco D-Pad para controle remoto, trilho de aplicativos instalados do TV Box e estantes ao vivo de IPTV, Rádio e Placar da Bola.
- **Detecção de Lançador Padrão (`CATEGORY_HOME` / `RoleManager.ROLE_HOME`):** Permite definir o KPlayer TV como a tela inicial principal da TV e remove automaticamente a barra de status e a barra de navegação do Android (`WindowInsetsControllerCompat` + suporte legado API 26–29) quando em modo launcher.
- **Auto-Update Nativo (OTA):** Verifica automaticamente novas versões no canal `updates/latest.json` e no **GitHub Releases**, exibe aviso direto na tela inicial e permite baixar o APK com barra de progresso, validação **SHA-256** e instalação direta via `FileProvider`.
- **Publicação Automática no GitHub Actions (`.github/workflows/auto-update.yml`):** Compila o APK com o repositório já embutido (`BuildConfig.DEFAULT_UPDATE_REPO`), cria a GitHub Release com `KPlayer-TV-v3.1.0-AndroidTV.apk` + `.sha256` e atualiza `updates/latest.json` e `updates/history.json`.

---

## Como Instalar ou Atualizar no Android TV Box

1. **Instalação Inicial:** Baixe `KPlayer-TV-v3.1.0-AndroidTV.apk` nos anexos desta release e instale no seu TV Box (via Pen Drive USB ou Downloader).
2. **Definir como Lançador Padrão:** Pressione **HOME (Casinha)** no controle remoto ou abra **Ajustes → Definir como Lançador Padrão**.
3. **Atualizações Automáticas Futuras:** Sempre que uma nova versão for enviada para a branch `main` ou via tag `v*`, o próprio KPlayer TV detectará a atualização e permitirá baixar e instalar em 1 clique preservando suas listas `.m3u`, rádios e preferências.
