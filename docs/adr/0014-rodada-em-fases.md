# 0014 — Rodada em fases, para sistemas sem iniciativa

- **Status:** Proposta
- **Data:** 2026-12-30

## Contexto

O combate do app é uma fila: cada participante tem uma iniciativa e um só tem a vez (`activeId`). Há sistemas que não jogam assim. Na Segunda Ordem (fã), a rodada tem três fases (ações gerais, à distância e corpo a corpo), cada um age uma vez na fase da ação que escolheu, e quem está na mesma fase age ao mesmo tempo.

A ficha da Segunda Ordem já tem essa rodada, mas só no aparelho do Mestre. Quem joga não vê a fase, nem quem falta agir. Mandar a cena pelo combate de hoje mostraria todos com iniciativa 0 e "Vez do Mestre" o tempo todo.

## Decisão

- **O sistema diz como a rodada anda.** Dois campos opcionais em `SystemTemplateSchema`: `turnMode: 'fases'` e `turnPhases`, com 1 a 6 nomes. Sem eles, vale a ordem por iniciativa, como hoje.
- **O combate ganha a fase.** Em `Tracker` e `PublicTracker`, `steps: { names, now }` é opcional; em cada participante, `acted` também. Num combate com `steps`, `activeId` fica nulo e a iniciativa, em 0.
- **A mesma mensagem.** Vai no `Turn` que já existe, sem número novo e sem mudar `PROTOCOL_VERSION`.
- **Só o Mestre muda a fase e marca quem agiu.** Quem joga acompanha.
- **Nada novo fica à mostra.** Vale o `publicView` de hoje: criatura oculta não sai do aparelho do Mestre, e das outras vai só o estado aproximado, nunca os PV.
- **Na tela de quem joga** (computador e celular), no lugar da ordem de turno: a rodada, as fases com a atual em destaque, e quem já agiu. Não há "É a sua vez", botão de rolar iniciativa nem de terminar a vez.
- **As regras do sistema continuam na ficha dele.** Dano no fim da fase, ataques e condições não entram no `packages/domain`: ele só sabe em que fase a mesa está.

## Alternativas

- **Deixar só na tela do Mestre.** Não custa nada, mas ele precisa anunciar cada fase em voz alta.
- **Fingir fases com a iniciativa** (3, 2 e 1). Não muda formato, mas a pessoa escolhe a fase a cada rodada, e só um poderia ter a vez.
- **Uma mensagem só da Segunda Ordem.** Deixa o combate como está, mas outro sistema com fases precisaria de tudo de novo, e o OBS e o celular teriam dois combates para ler.

## Consequências

- Outros sistemas sem iniciativa podem usar o mesmo recurso, inclusive os feitos no editor de sistemas, quando ele oferecer os campos.
- Uma versão antiga ignora os campos: quem joga nela vê a lista com iniciativa 0 e "Vez do Mestre". A sessão não cai, mas **a mesa toda precisa estar na versão nova** para ver as fases. O sistema não precisa de `minAppVersion`, porque continua abrindo.
- Tudo o que lê `activeId` precisa tratar o combate sem vez: a mesa redonda, o painel de combate, os avisos, a ficha aberta e a janela do OBS, que não mostra fila nesse caso.
- Condições com duração contam pela vez de cada um (`effectUntil`). Nas fases, passam a contar pela virada da rodada.

## Em aberto

- Quem joga pode avisar em que fase pretende agir? Fica fora desta decisão, porque exigiria uma ação nova do jogador para o Mestre.
