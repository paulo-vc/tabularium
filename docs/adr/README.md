# Registros de Decisão de Arquitetura (ADRs)

Cada decisão estrutural do projeto é registrada aqui, com contexto, alternativas e consequências.

| #                                              | Decisão                                             | Status                           |
| ---------------------------------------------- | --------------------------------------------------- | -------------------------------- |
| [0001](0001-registrar-decisoes.md)             | Registrar decisões de arquitetura                   | Aceita                           |
| [0002](0002-stack-frontend.md)                 | Stack de frontend, validação e testes               | Aceita                           |
| [0003](0003-local-first.md)                    | Local-first com IndexedDB                           | Aceita                           |
| [0004](0004-sincronizacao.md)                  | Sincronização P2P com relay de último recurso       | Aceita (relay retomado na 0012)  |
| [0005](0005-distribuicao.md)                   | Distribuição: app desktop Tauri + versão web        | Aceita (site retirado pela 0010) |
| [0006](0006-repositorio-de-templates.md)       | Repositório de templates estilo plugins do Obsidian | Aceita                           |
| [0007](0007-fluxo-git.md)                      | Fluxo de Git e proteção da `main`                   | Aceita                           |
| [0008](0008-lancar-sem-relay.md)               | Lançar a v0.1 sem relay (apenas P2P)                | Substituída pela 0012            |
| [0009](0009-identidade-do-mestre.md)           | Identidade do Mestre provada por assinatura         | Aceita                           |
| [0010](0010-distribuicao-desktop-e-android.md) | Distribuição da 1.0: desktop e Android, sem site    | Aceita (Android revisto na 0013) |
| [0011](0011-amigos-por-relays-nostr.md)        | Amigos por caixas cifradas em relays Nostr          | Aceita                           |
| [0012](0012-relay-cifrado.md)                  | Relay cifrado quando a conexão direta falha         | Aceita                           |
| [0013](0013-celular-so-para-jogar.md)          | O app do Android é só para jogar                    | Aceita                           |
| [0014](0014-rodada-em-fases.md)                | Rodada em fases, para sistemas sem iniciativa       | Proposta                         |
| [0015](0015-catalogo-no-repositorio.md)        | Catálogo de sistemas no repositório do app          | Aceita                           |

## Como criar uma ADR

1. Copie o formato de uma ADR existente com o próximo número.
2. Abra um PR. A discussão acontece no PR.
3. ADRs aceitas não são editadas. Se a decisão mudar, crie uma nova ADR que **substitui** a anterior e atualize o status da antiga.
