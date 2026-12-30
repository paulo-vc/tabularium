# 0015 — Catálogo de sistemas no repositório do app

- **Status:** Aceita
- **Data:** 2026-12-30

## Contexto

Os sistemas da comunidade ficavam num repositório à parte, o `tabula-templates` ([0006](0006-repositorio-de-templates.md)). Com as fichas próprias, um sistema passou a ter duas metades: a folha, no código do app, e o arquivo com os campos, no outro repositório. Cada ficha nova pedia dois PRs, em ordem, e nada garantia que as duas combinassem.

## Decisão

- Os sistemas publicados ficam na pasta `catalogo/` deste repositório, no mesmo formato de antes. O app lê dali pela mesma CDN, com o GitHub direto como reserva.
- **O `index.json` entra no PR.** A `main` só muda por PR, então um robô não pode gravá-lo depois do merge. `pnpm catalogo add` e a publicação pelo formulário já o geram, e um teste falha se ele estiver velho.
- **Versão publicada não muda:** o CI recusa um PR que altere ou apague um arquivo já publicado.
- A publicação pelo app continua igual, com o formulário e a automação agora neste repositório.
- **O `tabula-templates` fica congelado, sem ser apagado:** o app até a 1.4 só conhece aquele endereço. Ele continua instalando os sistemas que já estavam lá, mas não recebe novos.

## Alternativas

- **Copiar o catálogo para o repositório antigo a cada mudança.** Pediria uma chave com permissão de escrita lá, para levar novidades a quem não atualizou. Os sistemas novos já pedem o app novo.
- **Embutir os sistemas no app.** Dispensa a internet, mas a licença de vários não cobre isso com clareza, e cada correção pediria uma versão do app.

## Consequências

- Folha e sistema entram no mesmo PR, e os testes veem os dois.
- Uma versão nova de um sistema chega a todos no merge, mesmo antes da versão do app: se ela depende de algo novo, precisa de `minAppVersion`.
- Um PR aberto pela automação não dispara o CI (regra do GitHub): quem modera fecha e reabre o PR.
- Dois pedidos ao mesmo tempo conflitam no `index.json`: o segundo roda `pnpm catalogo index`.
