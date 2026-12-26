<img src="apps/web/public/icon.svg" alt="" width="88" />

# Tabularium RPG

Fichas de RPG de mesa com **sessão ao vivo**: o Mestre acompanha a ficha de cada jogador em tempo real, a mesa rola dados em 3D, conversa no chat e ouve a música do Mestre. No computador (Windows e Linux) e no Android. Gratuito e sem conta: os dados ficam no seu aparelho, e a mesa se conecta direto entre os participantes.

![O Mestre com a sessão aberta](docs/imagens/mestre-sessao.png)

## Baixar

Na [página de versões](https://github.com/paulo-vc/tabularium/releases):

- **Windows:** o instalador (`.exe` ou `.msi`), ou o executável que roda sem instalar. No computador, o app se atualiza sozinho.
- **Linux:** `.AppImage`, `.deb` ou `.rpm`.
- **Android** (só para jogar; o Mestre usa o computador): o `.apk`, aberto pelo navegador do celular. Na primeira vez, o Android pede para permitir instalar de "fontes desconhecidas". O app avisa quando há versão nova.

> No Windows, o aviso "O Windows protegeu seu computador" aparece porque o executável não tem assinatura digital paga. Clique em **Mais informações → Executar assim mesmo**.

O [guia de uso](docs/guia.md) mostra como mestrar, jogar e criar sistemas, com imagens.

## O que ele faz

- **Começo guiado:** na primeira vez, o app pergunta se você vai mestrar, jogar ou só montar uma ficha, e mostra uma ficha de exemplo já preenchida.
- **Fichas** de D&D 5ª Edição (SRD 5.1), com os cálculos automáticos: modificadores, CA, perícias, carga, bônus de itens, maldições e bênçãos. Ataques, testes e dano rolam pela própria ficha; dá para imprimir ou salvar em PDF. Cada ficha tem anotações em cartões, que só quem joga vê até mostrar ao Mestre. Outros sistemas (Pathfinder 2e, Tormenta20, Ordem Paranormal, Chamado de Cthulhu, Dualidade…) se instalam pelo catálogo da comunidade, em um toque.
- **Sessão ao vivo:** o Mestre cria a campanha e manda o convite (um código curto, para ditar ou mandar no grupo). Cada jogador entra com a própria ficha, e o Mestre vê tudo mudar na hora, pode alterar as fichas e guardar campos secretos.
- **Amigos:** adicione pessoas por código ou QR, veja quem está no app e chame para a mesa sem sair dele. Sem conta: tudo vai cifrado.
- **Combate:** ordem de turno com iniciativas, rodadas e criaturas ocultas; cada jogador recebe um aviso na vez dele.
- **Dados em 3D:** toda rolagem cai na tela e para na face sorteada; a mesa vê os dados de todos, cada um na sua cor. Histórico de rolagens no chat.
- **Chat:** falas de personagem, ações, rolagens com `/r` e sussurros; entre jogadores, cifrados de ponta a ponta.
- **Para o Mestre:** bestiário com criaturas que entram no combate com PV e ataques que rolam, cutscene (imagens em tela cheia), documentos para os jogadores (carta, jornal, ficha policial, celular…), um mural de investigação que a mesa monta junta, música para a mesa, a história em capítulos, com notas ligadas, grafo, canvas com fios e colunas, diário da campanha e rolagens secretas.
- **Criador de sistemas:** monte o seu sistema a partir de um modelo pronto, com fórmulas, dados próprios (como `4dF`) e prévia ao vivo, sem programar. Escreva o **códice** (habilidades, regras, itens) que a mesa consulta durante o jogo e o bestiário do sistema. Instale sistemas da comunidade e publique os seus.
- **Seus dados com você:** tudo fica no aparelho, com cópia de segurança completa para trocar de computador ou celular.

![A mesa de dados em 3D, com o resultado da rolagem](docs/imagens/dados.png)

## Como a mesa se conecta

Os participantes se conectam **diretamente** (WebRTC); serviços públicos ajudam os aparelhos a se encontrarem. Em algumas redes (empresa, faculdade e, às vezes, o 4G) a conexão direta é bloqueada, e o app passa sozinho para um [servidor de apoio](services/relay/README.md), que repassa tudo cifrado sem conseguir ler. Em **Configurações → Conexão → Testar minha rede**, o app diz em segundos se a sua rede deixa a conexão direta abrir. Detalhes em [Privacidade](docs/privacidade.md).

## Sistemas incluídos e licenças

- **D&D 5ª Edição (SRD 5.1):** inclui material do System Reference Document 5.1 da Wizards of the Coast LLC, sob a [CC-BY-4.0](https://creativecommons.org/licenses/by/4.0/legalcode).

As fichas do catálogo da comunidade ([`tabula-templates`](https://github.com/paulo-vc/tabula-templates)) são feitas por fãs e não são oficiais; cada uma traz a licença e os avisos do seu sistema.

O Tabularium RPG não é afiliado, patrocinado nem endossado por nenhuma dessas empresas.

## Desenvolvimento

Pré-requisitos: **Node.js 24+** e **pnpm** (via `corepack enable pnpm`). Para o app de computador, também **Rust** ([rustup](https://rustup.rs)) e os [pré-requisitos do Tauri](https://tauri.app/start/prerequisites/). O APK do Android é gerado pelo workflow Android no GitHub.

```bash
pnpm install
pnpm dev            # o app no navegador, em http://localhost:5173 (para desenvolver)
pnpm desktop:dev    # o app de computador (requer Rust)
pnpm desktop:build:local  # instalador local, sem a assinatura de atualização
pnpm check          # tudo que o CI verifica
```

- [Guia de uso](docs/guia.md) · [Arquitetura](docs/architecture.md) · [Decisões (ADRs)](docs/adr/README.md) · [Formatos](docs/formatos.md) · [Fórmulas](docs/formulas.md) · [Roteiro](docs/roadmap.md) · [Como contribuir](CONTRIBUTING.md)

## Licença

Código sob [MIT](LICENSE). Os sistemas incluídos seguem as licenças indicadas acima.
