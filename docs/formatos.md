# Formatos estáveis

O que o Tabularium grava em arquivos, manda pela rede ou guarda no aparelho. A partir da 1.0, nenhum destes formatos pode quebrar: um arquivo exportado, uma cópia de segurança ou um convite de hoje tem que continuar valendo nas versões seguintes, e versões diferentes do app têm que conseguir jogar juntas.

Antes da 1.0 (em 2026-10), sem usuários a proteger, saiu o que existia só por compatibilidade com versões antigas:

- o convite em JSON (v0.1/v0.2): só vale o formato compacto;
- o Mestre "declarado", que entrava sem provar a chave: o jogador só aceita o Mestre que prova;
- a chave do Mestre opcional no convite: todo convite leva a chave (as campanhas antigas a ganham ao abrir o app).

## Os formatos

| Formato                              | Versão                                | Onde                                                                     |
| ------------------------------------ | ------------------------------------- | ------------------------------------------------------------------------ |
| Arquivo exportado (ficha ou sistema) | `formatVersion: 1`                    | `domain/export/envelope.ts` (`tabula/sheet`, `tabula/template`)          |
| Sistema (template)                   | schema `SystemTemplateSchema`         | `domain/template/schema.ts` (`minAppVersion` opcional)                   |
| Cópia de segurança                   | `format: tabula/backup`, `version: 1` | `storage/backup.ts`                                                      |
| Convite (link e código)              | formato binário `2`, convite `v: 1`   | `app/invite-codec.ts`, `app/invite-link.ts`                              |
| Código curto do convite              | 20 caracteres (base32 de Crockford)   | `sync/invite-lobby.ts`                                                   |
| Protocolo da sessão                  | `PROTOCOL_VERSION = 1`                | `sync/protocol.ts` (mensagens 0 a 31) e sala do convite (`0xC8`, `0xC9`) |
| Banco local (IndexedDB)              | versão 19                             | `storage/database.ts`                                                    |

`apps/web/src/app/formats.test.ts` trava os bytes do convite e do código curto: se um deles mudar, o teste quebra.

## Regras depois da 1.0

- **Acrescentar, não mudar.** Campos novos entram como opcionais; quem não os conhece os ignora (os schemas descartam chaves desconhecidas). Mensagens novas do protocolo ganham um número novo, e quem não as conhece as ignora.
- **Mudança incompatível pede versão nova** (`formatVersion`, `version`, `PROTOCOL_VERSION` ou o número do formato do convite), e a versão nova continua lendo a anterior. Quem recebe uma versão mais nova do que conhece mostra "atualize o app", nunca um erro genérico.
- **Banco local:** cada mudança é uma chamada nova a `this.version(n)`, com a migração dos dados; versões anteriores nunca são editadas.
- **Códice, bestiário e criaturas no combate** (depois da 1.0): `codex`, `bestiary` e `creatureStats` no sistema, `bestiary` na campanha e `hp`/`creature` nos participantes do combate são opcionais. Os jogadores recebem `condition` (o estado da criatura) no lugar do PV; versões anteriores ignoram o campo e só não mostram o estado.
- **Ficha para um amigo** (depois da 1.3): `sheetsOut`, `sheetsWaiting`, `sheetsIn` e `sheetsSeen` em cada amigo, e `sheets` no bilhete, são opcionais. Uma versão anterior não recebe a ficha, que fica esperando no aparelho de quem mandou.
- **Fichas na mesa** (depois da 1.3): `offers` na campanha do Mestre é opcional e diz que fichas dele estão na mesa, para quem e quem já pegou. Depois da 1.4, `takenBy.sheetId` (opcional) diz qual é a cópia do jogador. Na sessão, vão pela mensagem OFFER (25), que versões anteriores ignoram.
- **NPCs e tipo de imagem** (depois da 1.4): `npcs` na campanha do Mestre, `npcSheetId` nos participantes do combate (nunca vai aos jogadores) e `group` nas imagens são opcionais. Versões anteriores os ignoram.
- **Criatura completa** (depois da 1.4): em cada criatura, `resources`, `portrait` (hash de uma imagem da campanha, de origem `criatura`) e, nos ataques, `type` e `uses` são opcionais; sem `type`, é uma ação. No combate, `spentResources` e `spentUses` ficam só no aparelho do Mestre. Versões anteriores ignoram os campos, mas **recusam o sistema** cujo bestiário tenha uma criatura com mais de 12 ataques ou uma descrição de ataque acima de 200 caracteres (agora 24 e 1000). Um sistema assim precisa declarar em `minAppVersion` a 1.5.0.
- **Sessões marcadas** (mensagens 26 e 27, depois da 1.4): as datas e as respostas. Versões anteriores ignoram as mensagens. No bilhete de amigo, `schedules` (datas assinadas com a chave da campanha, sobre `tabula/agenda/1` e o JSON das datas) e `replies` são opcionais; se um formato futuro não servir, só esse campo é ignorado. Em cada amigo, `tables` e `schedules` também são opcionais.
- **Bestiário aberto aos jogadores** (depois da 1.2): `bestiaryForPlayers` no sistema é opcional. Versões anteriores ignoram o campo e continuam mostrando o bestiário só ao Mestre.
- **Dados lacrados** (mensagem 20, depois da 1.1): o modo da mesa, a rolagem pedida, os lacres (SHA-256 da rolagem com um segredo de 128 bits) e a abertura conferida pelo Mestre. Na rolagem, `requestId` e `sealed` são opcionais. Versões anteriores ignoram a mensagem: um jogador na 1.1 rola às claras e não vê o pedido. Por isso a mesa toda deve estar na mesma versão para usar os lacres.
- **Documentos, mural e navio do bando** (mensagens 21 a 24, depois da 1.2): versões anteriores ignoram as mensagens, então quem estiver numa delas não recebe nada disso, e o resto da sessão funciona.
- **Fichas na mesa** (mensagem 25, depois da 1.3): o Mestre oferece cópias de fichas para jogadores sem personagem. Versões anteriores ignoram a mensagem; o resto da sessão funciona normalmente. Depois da 1.4, o pedido leva `copyId` (opcional), e a oferta também vai a quem já está na sessão com uma ficha; numa versão anterior, quem já joga não a vê.
- **Ações do turno** (mensagem 29, depois da 1.5): o que o jogador gastou na vez dele, a carta da iniciativa ou que ele terminou. Em cada participante do combate, `turn`, `card` e `cardSpent` são opcionais. Versões anteriores ignoram a mensagem e os campos: a ordem de turno funciona, sem as ações e sem as cartas.
- **Duelo de cartas** (mensagens 30 e 31, depois da 1.5): cada jogador recebe o duelo como ele o vê, sem as cartas do outro, e manda o que faz. Versões anteriores ignoram as mensagens e não veem o duelo.
- **Aliados na ficha** (depois da 1.5): `ally`, nos bônus da ficha, é opcional. Versões anteriores mostram o aliado como um bônus comum.
- **Rolagens com dados do sistema** (`custom` no termo) são recusadas pelas versões anteriores à v0.4.2; a mesa deve estar toda numa versão que as conheça.
- **Dados de passo e ataque por expressão** (depois da 1.2): `display: "dado"` e `rollsDice` em campos `select`, `rollDiceFrom` em `computed` e `attack.roll` em `list` são opcionais. Versões anteriores ignoram as três primeiras e mostram os campos como seleção/número comuns, mas **recusam o sistema** em dois casos: uma lista com `attack.roll` e sem `attack.bonus` (antes obrigatório) e `initiative` apontando para um `select`. Um sistema assim precisa declarar em `minAppVersion` a primeira versão com dados de passo.
- **Retrato grande** (depois da 1.2): o retrato pode ter até 768 px de lado maior. Versões anteriores recusam acima de 384 px e ficam sem ele. Por isso o app só grava o tamanho maior nas fichas de sistemas que já pedem uma versão nova (Mysterium e One Piece); nas outras continua em 384 px.
