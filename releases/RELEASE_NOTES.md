# KPlayer TV v3.3.0 — Início Prioritário no Boot, Destaque Rotativo e Placar da Bola Completo

Atualização principal do **KPlayer TV Launcher** para **Android TV Box**, **Google TV** e **Smart TVs Android**, trazendo inicialização prioritária no boot antes de outros apps, carrossel rotativo inteligente no topo da tela inicial e acesso completo às estatísticas e canais ao vivo no Placar da Bola.

---

## Novidades da v3.3.0

- **Iniciar Primeiro com o Sistema (Direct Boot + Prioridade Máxima):** O KPlayer TV agora é `directBootAware`, possui prioridade máxima (`999`) no filtro `HOME` e registra o `BootCompletedReceiver` para `LOCKED_BOOT_COMPLETED`, `BOOT_COMPLETED`, `QUICKBOOT_POWERON` e `MY_PACKAGE_REPLACED` — abrindo automaticamente antes dos demais aplicativos ao ligar a TV Box. Inclui controle e atalho de permissão **Sobrepor Apps (Android 10+)** em **Ajustes → Lançador Padrão**.
- **Rodízio Inteligente no Topo da Tela Inicial:** O banner superior agora faz rodízio automático a cada 7,5 segundos (com abas selecionáveis pelo controle remoto) entre:
  1. **Clima Agora + Previsão da Semana:** temperatura atual, condição e previsão dos próximos 6 dias.
  2. **Notícias em Destaque:** manchetes em tempo real do Brasil e do mundo (G1, ge, BBC Brasil).
  3. **Placar do Seu Time Favorito:** placar ao vivo ou último/próximo jogo do clube escolhido, com seletor rápido de time.
  4. **TV ao Vivo & Launcher:** atalho rápido para IPTV ao vivo e modo Lançador Padrão.
- **Placar da Bola com Estatísticas Completas & Ao Vivo:** Toque em qualquer partida para abrir **Estatísticas** (posse de bola, finalizações, chutes no gol, escanteios, faltas e cartões com barras comparativas), **Eventos/Gols** minuto a minuto e **Escalações** com formação tática. Inclui contador de jogos **Ao vivo**, atualização automática a cada 45s, filtro **Meu Time** e botão **Assistir Esportes Ao Vivo** abrindo direto os canais esportivos no IPTV.
- **IPTV & CI/CD Corrigidos:** Parser nativo para catálogos Saimo (`catalogo.txt` / `filmes` / `séries`) + fallback aberto Brasil sem bloqueio pelo EPG, e workflow GitHub Actions corrigido para gerar e publicar automaticamente novas releases OTA.

---

## Como Instalar ou Atualizar no Android TV Box

1. **Via Auto-Update:** Abra **Ajustes → Auto-Update → Verificar → Baixar e Instalar** diretamente no KPlayer TV.
2. **Instalação Manual:** Baixe `KPlayer-TV-v3.3.0-AndroidTV.apk` nos anexos desta release e instale no TV Box.
3. **Abrir Primeiro ao Ligar a TV:** Defina o KPlayer TV como **Lançador Padrão** (botão **HOME**) e, no Android 10+, autorize **Sobrepor Apps** em **Ajustes → Lançador Padrão** para garantir abertura instantânea no boot.
