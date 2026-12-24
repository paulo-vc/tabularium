# Roteiro

O que está em andamento e as ideias para depois. As fases já entregues ficam em [`architecture.md`](architecture.md#roadmap); as mudanças de cada versão, no [CHANGELOG](../CHANGELOG.md).

## Plano para a 1.0 (entregue)

**A v1.0.0 foi lançada em 2026-10-28**, para Windows, Linux e Android ([release](https://github.com/paulo-vc/tabularium/releases/tag/v1.0.0)). O plano abaixo fica como registro do que levou até ela. Entre a v0.4.2 e a 1.0, nenhuma versão foi lançada: o CHANGELOG acumulou em "Próxima versão", que virou a v1.0.0.

**Plataformas da 1.0** (decidido em 2026-10-24): **desktop e Android**. A versão de navegador deixa de ser distribuída; o app web continua sendo a base do desktop e do celular e é onde rodam os testes, mas não é publicado como site.

**A 1.0 está pronta quando** um grupo que nunca viu o app consegue, sem ajuda: instalar no computador ou no Android, criar as fichas, entrar na mesa pelo convite, jogar uma sessão inteira e voltar na semana seguinte com tudo no lugar, inclusive trocando de aparelho.

### Essencial

1. **Não perder nada.** Feito: a cópia de segurança completa (Configurações → Cópia de segurança), que também leva as campanhas do Mestre a outro aparelho, e o lembrete na tela inicial. O que era:
   - cópia de segurança completa do aparelho num arquivo (fichas, campanhas com a chave do Mestre, sistemas, diário; imagens e trilhas opcionais) e restaurar a partir dela;
   - levar uma campanha de Mestre para outro aparelho;
   - lembrete discreto de fazer a cópia (ex.: depois de uma sessão, se a última tem mais de um mês).
2. **Conectar sempre que der, sem retransmissão** (decidido: a 1.0 segue só com conexão direta, [ADR 0008](adr/0008-lancar-sem-relay.md); nada de servidor para manter). Falta medir de verdade, sobretudo no 4G do Android (a ferramenta `tools/conn-test` existe), aproveitar tudo o que a conexão direta permite e, quando ela falhar, explicar com clareza o que fazer (ex.: trocar para o Wi-Fi, usar o celular como roteador para os outros). Feito: o teste de rede em Configurações → Conexão (o mesmo diagnóstico do `tools/conn-test`, agora em `@tabula/sync/network`), apontado pelo aviso de falha da sessão. Medido em 2026-10-27: o celular Android no 5G entrou na sessão do Mestre no PC por conexão direta. A biblioteca já usa quatro servidores STUN de duas empresas (Google e Cloudflare), o máximo sem retransmissão.
3. **Primeira experiência.** Feito: boas-vindas no aparelho vazio (mestrar, jogar ou só uma ficha), ficha de exemplo (as dicas na campanha saíram na v2, para a tela ficar limpa). O convite e o combate já se explicam na própria tela.
4. **Revisão de interface.** Feito: identidade visual "Noite arcana" (escuro como padrão, cobalto, títulos condensados, números em mono) e uma passada tela por tela, nos dois temas e no celular, com prints reais.
5. **Formatos estáveis.** Feito: saíram o convite em JSON e o Mestre sem prova, todo convite leva a chave do Mestre, e os formatos da 1.0 e as regras para mudá-los estão em [`formatos.md`](formatos.md), com testes que travam os bytes do convite. Os efeitos temporários antigos dos sistemas ficam para quando os sistemas forem retomados.
6. **Segurança e privacidade.** Feito: revisão do que vem de outros participantes, de arquivos e cópias, do app desktop e do convite; limite por jogador no que ele manda à mesa; conferência completa da cópia de segurança; e a [política de privacidade](privacidade.md), resumida em Configurações.

### Importante

- **App no celular** (só Android). Em andamento: o APK já é gerado pelo workflow Android e anexado às releases (assinado com a chave dos segredos do repositório). Feita uma passada de toque e tela pequena (alvos maiores em telas de toque, cabeçalho, editor e chat no celular), conferida com emulação. Testado num aparelho em 2026-10-27 (APK de teste): instala, abre e entra na sessão pelo 5G. Falta a chave de assinatura nos segredos, para o APK das releases. iOS fica de fora (exige um Mac e a conta paga da Apple).
- **Criador de sistemas mais fácil.** Feito: modelos prontos (d20 e 2d6), etapas no editor, exemplos de fórmula com os campos do sistema, dados do sistema e ícone pelo editor.
- **Importar sistemas mais fácil.** Feito: "Importar sistema" aceita o arquivo exportado e o sistema puro, por arquivo ou colando o JSON, e lista os problemas em português, com o lugar de cada um.
- **Guia de uso.** Feito: [`guia.md`](guia.md), com imagens, para o Mestre, o jogador e quem cria sistemas; e o README refeito como página do projeto.

### Depois da 1.0

Entregue na v1.1.0: textura dos dados, resultado da dualidade, códice do sistema e bestiário (com as regras e criaturas do SRD no D&D 5e), condições no combate com duração, descanso, vantagem e crítico, e o visual novo (carvão e dourado, cada sistema com a sua cara, fichas que abrem no combate).

Entregue na v1.2.0: a cara nova Grafite em todo o app (menu lateral, Início, Fichas com busca e filtro, sigilos, carimbo de estado grave e ícone novo), a mesa redonda do Mestre e os dados lacrados (rolagem pedida e modo da mesa, com revelação conferida).

Entregue na v1.3.0: a história do Mestre (notas ligadas, capítulos, grafo, canvas e colunas), os documentos, o mural da mesa, as anotações da ficha, os amigos com convite direto, a mesa de dados em 3D, os dados de passo, a leitura do códice e do bestiário em Sistemas e as fichas próprias de Ordem Paranormal 2 - Mysterium e One Piece, com o navio do bando.

Entregue na v1.4.0: fichas próprias em tela cheia com animações, visualização das fichas próprias pelo Mestre na sessão, fichas colocadas na mesa pelo Mestre, envio de ficha a um amigo, munição com máximo no Ordem Paranormal 2, exclusão de qualquer ficha pelo cartão e correção do tema dos avisos.

Entregue na v1.5.0: calendário de sessões com respostas e agenda, Personagens com as fichas da mesa toda, ficha para quem já joga, NPCs com ficha inteira, imagens para rever, história e aparência no D&D 5e e a conexão direta antes do relay (que chegou na 1.4.3).

### Decisões tomadas

- Desktop e Android; o site deixa de ser distribuído (desligado em 2026-10-28, [ADR 0010](adr/0010-distribuicao-desktop-e-android.md)); sem iOS.
- Conexão direta sempre que der; quando não der, relay próprio e cifrado ([ADR 0012](adr/0012-relay-cifrado.md), desde a 1.4.3).
- Custo zero também para o projeto: Android pelo APK nas releases, sem Play Store.
- O app traz só o D&D 5e (SRD); os outros sistemas vivem no repositório da comunidade como fichas de fã, com o nome original quando a política do dono permite (decidido em 2026-11-03).
- Sem mapa de batalha (grid com fichas arrastáveis) no Tabularium (decidido em 2026-11-05).
- Sem soundboard no Tabularium (decidido em 2026-11-03): o autor já tem um projeto à parte para isso.
- Sem YouTube nem Spotify na música (decidido em 2026-11-07): o player do YouTube precisa ficar visível em cada aparelho (no mínimo 200×200), não pode tocar escondido nem só como áudio e, no app desktop e no Android, exige uma identificação que o app não manda; o Spotify exige conta Premium de cada jogador. A música da mesa segue com as trilhas MP3/OGG do Mestre.
- O criador de sistemas mais fácil e a importação de sistemas entram na 1.0.

## Depois (sem data)

As ideias levantadas em 2026-10 já foram feitas ou descartadas (veja as decisões acima). Ideias novas entram aqui.

## Já existe

- **Notas e diário da campanha** (v0.3.0): notas só do Mestre e entradas compartilhadas com a mesa.
- **Cutscene** (v0.3.0): imagens do Mestre em tela cheia para a mesa.
- **Retrato do personagem** (v0.3.2): imagem na ficha, que vai junto ao Mestre e na exportação.
- **Configurações** (v0.4.2): uma página com as preferências do aparelho (nome, tema, sons, dados, música, armazenamento).
- **Dados do sistema** (v0.4.2): faces próprias (`4dF`, Esperança e Medo), na ficha, no chat e em 3D.
- **Dados 3D** (v0.4.1): rolagens em 3D que param na face sorteada; a mesa vê os dados de todos.
- **Música do Mestre** (v0.4.0): trilhas MP3/OGG tocadas para a mesa, com volume por aparelho.
- **Imprimir a ficha** (v0.4.0): folha para papel ou PDF, pelo menu da ficha.
- **Convite curto** (v0.4.0): código de 20 caracteres para digitar, com a sessão do Mestre aberta.
- **Sussurro entre jogadores** (v0.4.0): cifrado de ponta a ponta; o Mestre repassa sem ler.
- **Sons** (v0.3.3): sua vez, rolagens, mensagens e sussurros, com volume e opção de desligar.
- **Capa da campanha** (v0.3.2): escolhida pelo Mestre, chega aos jogadores na sessão.
- **Chat da sessão** (v0.3.0): falar como o personagem, ações com `/me`, rolagens com `/r` e sussurros entre o Mestre e um jogador.

- **Alterar a ficha com a sessão fechada:** a ficha é local-first. O jogador edita fora da sessão e, ao entrar de novo, só as diferenças vão ao Mestre; alterações dos dois lados se combinam (CRDT), sem perder nenhuma.
