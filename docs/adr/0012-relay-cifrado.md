# 0012 — Relay cifrado quando a conexão direta falha

- **Status:** Aceita. Substitui a [ADR 0008](0008-lancar-sem-relay.md) e retoma o último recurso da [ADR 0004](0004-sincronizacao.md).
- **Data:** 2026-12-20 (registrada em 2026-12-24)

## Contexto

A ADR 0008 lançou o app só com conexão direta e previa rever a decisão se relatos reais mostrassem problema. Jogadores no 4G/5G (CGNAT, NAT simétrico) e em Wi-Fi restrito não conseguiam entrar na mesa.

## Decisão

- **Relay WebSocket próprio** (`services/relay`), na porta 443, em Cloudflare Workers com Durable Objects, no plano gratuito. Quem preferir informa outro em Configurações → Conexão.
- **Cego:** o conteúdo vai em AES-256-GCM, com a chave tirada do segredo da campanha. O relay recebe só um resumo da sala e bytes cifrados.
- **Direto primeiro.** O app fica ligado ao relay em escuta. Quem ainda não alcançou quem procura em 3 s, ou recebe uma falha do WebRTC, chama os outros por ele.
- **Só chama quem precisa** (2026-12-24). Responder a um chamado não faz o aparelho chamar os demais. Antes, o Mestre que abria a mesa sozinho passava a chamar todos que chegavam, e a mesa ia para o relay mesmo quando a conexão direta abriria.
- **O jogador procura o Mestre, não um par qualquer** (2026-12-24). Estar ligado direto a outro jogador não encerra a busca (`SyncTransport.setSeeking`).

## Consequências

- A mesa abre em redes que bloqueiam a conexão direta, com um pouco mais de atraso.
- Passa a existir um serviço para manter, com a cota diária do plano gratuito. Se ele cair, a conexão direta continua funcionando.
- O relay vê endereços de internet e o tamanho e a hora das mensagens ([Privacidade](../privacidade.md)).
- Uma conexão que começou pelo relay fica nele até cair: trocar de caminho no meio da sessão arrisca mais do que economiza.
