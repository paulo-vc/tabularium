# 0011 — Amigos por caixas cifradas em relays Nostr

- **Status:** Aceita. Complementa a [ADR 0003](0003-local-first.md) (sem servidor próprio) e a [ADR 0004](0004-sincronizacao.md).
- **Data:** 2026-12-16

## Contexto

Chamar alguém para a mesa exigia mandar um código por fora do app. Para ter amigos, pedidos e convites dentro dele, uma mensagem precisa chegar também a quem está com o app **fechado**. A conexão da mesa não serve para isso (os dois aparelhos precisam estar abertos), e um servidor do projeto traria contas, custo e dados de terceiros para guardar.

## Decisão

- **Identidade por aparelho.** Um par de chaves Ed25519, criado quando a pessoa usa a página Amigos pela primeira vez. Antes disso, o app não fala com os relays dos amigos. O **código de amigo** são 100 bits do resumo da chave pública, no mesmo formato do convite curto: quem recebe um pedido ou um aceite confere que a chave é mesmo a daquele código.
- **Correio em relays públicos.** Seis relays Nostr, os mesmos para todos, guardam eventos endereçáveis (tipo 30078): de cada par (chave que assina, caixa), só o mais novo. Toda mensagem leva o **estado atual inteiro**, então repetir não acumula e perder uma não faz falta. O app manda a todos e lê de todos; basta um em comum no ar.
- **Três caixas**, todas cifradas com AES-GCM:
  - _Pedidos:_ endereço e chave saem do código de quem recebe. O pedido vai assinado e amarrado ao código de destino.
  - _Bilhete:_ uma por direção entre dois amigos. Endereço, chave e a assinatura do Nostr saem do segredo X25519 dos dois. Leva o nome, o convite (o mesmo do link) e como ler a presença.
  - _Presença:_ uma por pessoa, a cada 2 minutos: no app ou não, e o nome da mesa. A chave troca quando ela remove ou bloqueia alguém.
- **Fichas entre amigos** (2026-12-20) não passam pelos relays, que só guardam mensagens pequenas. O bilhete leva os identificadores dos envios; com os dois no app, os aparelhos abrem uma sala WebRTC cujo endereço e segredo saem do segredo X25519 do par, e cada mensagem vai cifrada também com a chave dele. O envio só termina quando o outro lado confirma que guardou.
- **Cada amizade tem um identificador** (o do pedido que a criou). Bilhetes de uma amizade desfeita não valem na seguinte.
- Cliente Nostr próprio e pequeno (`sync/src/friends/`), atrás da porta `PostOffice`.

## Consequências

- Convite e pedido chegam em cerca de um segundo com os dois apps abertos, ou quando o outro abrir. Nenhum servidor do projeto, nenhuma conta.
- Os relays veem o endereço de internet do aparelho, quando ele se conecta e que caixas acompanha. Não veem nomes, códigos, convites nem presença.
- **Não coberto (limitações conhecidas):**
  - Quem tem o código de uma pessoa consegue abrir a caixa de pedidos dela e ver quem pediu amizade.
  - Os relays são de terceiros e podem apagar mensagens. Por isso o app reenvia pedidos e bilhetes com mais de 3 dias quando abre. A lista de relays só muda com uma versão nova do app.
  - Sem sigilo retroativo: quem obtiver a chave de um aparelho lê os bilhetes que ainda estiverem nos relays.
  - A lista é do aparelho. A cópia de segurança a leva, com a chave, para outro; os dois passam a ser a mesma pessoa.
  - "No app" depende do relógio dos aparelhos: com mais de 5 minutos de diferença, a pessoa aparece fora do app.
