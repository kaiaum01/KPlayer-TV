# KPlayer TV Auto-Update Channel (`updates/`)

Esta pasta é o canal oficial de **Auto-Update OTA** do **KPlayer TV** (Android TV Box APK e Interface Web).

## Como publicar novas versões automaticamente no GitHub

1. Atualize a versão em `android/app/build.gradle.kts` (`versionCode` e `versionName`), `package.json` e `releases/RELEASE_NOTES.md`.
2. Faça `git push` para a branch `main` (ou crie uma tag `vX.Y.Z`, ex: `git tag v3.1.0 && git push --tags`).
3. O workflow automático `.github/workflows/auto-update.yml`:
   - Compila o **KPlayer TV Android TV Box** (`KPlayer-TV-vX.Y.Z-AndroidTV.apk` + `.sha256`) embutindo automaticamente o slug `${{ github.repository }}` no `BuildConfig.DEFAULT_UPDATE_REPO`.
   - Publica a **GitHub Release** (`vX.Y.Z`) com o APK e o arquivo `.sha256` anexados.
   - Executa `tools/publish_update_manifest.py` para atualizar `updates/latest.json` e `updates/history.json` com a URL de download da release, tamanho em bytes e checksum SHA-256.
   - Faz commit automático dos manifestos em `updates/` (`[skip ci]`).

## Como o Auto-Update funciona no TV Box

- Ao iniciar o aplicativo, o `AutoUpdater.kt` consulta `updates/latest.json` (com fallback automático para a API oficial de **GitHub Releases**).
- Quando encontra uma versão mais recente, exibe o aviso direto na barra superior e na tela inicial do Launcher.
- Em **Ajustes → Auto-Update**, o usuário baixa o APK com barra de progresso, validação **SHA-256** e instala via `FileProvider` preservando todas as playlists `.m3u`/`.m3u8`, rádios, favoritos e configurações.
