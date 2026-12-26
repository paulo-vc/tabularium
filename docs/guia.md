# Guia de uso

Como jogar com o Tabularium RPG: para quem mestra, para quem joga e para quem cria sistemas. Tudo fica no seu aparelho, sem conta.

- [Primeiros passos](#primeiros-passos)
- [Para o Mestre](#para-o-mestre)
- [Para o jogador](#para-o-jogador)
- [Mural](#mural)
- [Navio do bando](#navio-do-bando)
- [Na sessão](#na-sessão)
- [No celular](#no-celular)
- [Para quem cria sistemas](#para-quem-cria-sistemas)
- [Não perder nada](#não-perder-nada)
- [Quando a conexão não abre](#quando-a-conexão-não-abre)

## Primeiros passos

Baixe o instalador do computador (Windows ou Linux) ou o APK do Android na [página de versões](https://github.com/paulo-vc/tabularium/releases). Na primeira vez, o app pergunta o que você quer fazer: mestrar, jogar ou só montar uma ficha. Se quiser só conhecer, abra a ficha de exemplo. No Android, o app é [só para jogar](#no-celular).

![Boas-vindas, com os três caminhos](imagens/boas-vindas.png)

A ficha calcula sozinha o que depende de outros valores (modificadores, perícias, CA). Os botões de dado ao lado dos valores rolam o teste. PV e os outros recursos ficam no painel da ficha (no topo, ou numa coluna à esquerda em telas largas): −1 e +1 ajustam um ponto; para mais, digite a quantidade e toque em Dano ou Cura. No celular, a barra de baixo traz PV, condições, rolagem rápida e vantagem ao alcance do polegar. Na lista de ataques, **Ataque** rola o acerto e **Ataque + dano** rola os dois. Com vantagem ou desvantagem, escolha **Vantagem** ou **Desvantagem** no painel do topo antes de rolar: o próximo teste ou ataque rola dois d20 e fica com o maior ou o menor, e a escolha volta a Normal. No 20 natural, o **Ataque + dano** rola o dobro de dados no dano e marca "crítico". Depois de um descanso, toque em **Descansar**, no topo da ficha: a janela mostra o que volta (no D&D 5e, PV, espaços de magia, metade dos Dados de Vida, um nível de Exaustão) e recupera ao confirmar.

![Ficha de exemplo](imagens/ficha.png)

## Para o Mestre

Mestrar é no computador; os jogadores podem estar no computador ou no celular.

1. Em **Campanhas**, toque em **Nova campanha**, dê um nome e escolha o sistema.
2. Toque em **Convidar jogadores**. Quem já é seu amigo recebe o convite dentro do app. Aos outros, mande o **código curto** de 20 letras, bom para ditar ou mandar no grupo (ele funciona com a sessão aberta), ou o **convite completo**, que funciona a qualquer hora.
3. Quando o jogo começar, toque em **Iniciar sessão**. Os jogadores entram pela campanha deles, e você vê as fichas mudando ao vivo.

![O convite da campanha](imagens/convite.png)

![O Mestre com a sessão aberta](imagens/mestre-sessao.png)

Na sessão, o Mestre também tem: o **combate** (ordem de turno, com criaturas ocultas que só ele vê e criaturas com PV, dano e cura em um toque), as **rolagens** (inclusive secretas), **cutscene** (imagens em tela cheia para a mesa), **documentos** (cartas, jornais e outros papéis para os jogadores), **música** (trilhas que tocam no aparelho de todos), o **diário** (notas só suas e entradas para a mesa) e a ficha de cada jogador, que ele pode alterar.

![Combate com uma criatura](imagens/combate.png)

**As partes da campanha.** **Mesa** (os jogadores e o convite), **História** (capítulos, canvas, grafo, colunas e diário), **Mural** (o quadro de investigação da mesa), **Acervo** (documentos, imagens e música), **Consulta** (bestiário, NPCs e códice) e **Ajustes** (capa, avisos no Discord, tela para o OBS, convite e excluir). Elas ficam numa coluna ao lado do menu do app, e o combate e as rolagens aparecem ao lado da mesa. Com a janela estreita, vão para a barra de baixo, e o resto está em **Mais**.

**Próximas sessões.** Na **Mesa**, toque em **Marcar sessão** e escolha o dia e a hora, com um recado se quiser. Dá para deixar até seis marcadas. Os jogadores respondem se vão, e os nomes aparecem embaixo de cada data. O lápis muda ou desmarca; mudar o dia ou a hora pede as respostas de novo. A data chega a quem entra na sessão e, com a mesa fechada, a quem é seu [amigo](#amigos) no app e foi convidado por lá ou já jogou nesta campanha.

**Calendário do mundo.** É a data da história, separada do dia em que vocês jogam. Na **Mesa**, toque em **Calendário do mundo** e comece pelo calendário comum ou escreva os meses e os dias da semana do seu mundo. A data passa a aparecer no topo da Mesa, para você e para os jogadores, e **Passar 1 dia** a faz andar. Toque nela para abrir o mês: em cada dia dá para anotar acontecimentos, que a mesa vê ou que ficam só com você, e **Hoje é este dia** leva a história direto para lá. O lápis muda os meses e o ano. Os jogadores recebem as mudanças na sessão.

**Avisos no Discord.** Em **Ajustes**, o app pode avisar um canal do seu servidor quando você marca, muda ou desmarca uma sessão e quando ela começa. No Discord, abra **Editar canal › Integrações › Webhooks**, crie um webhook e toque em **Copiar URL**. Cole no Tabularium e toque em **Salvar e testar**: uma mensagem de teste aparece no canal. Os jogadores não precisam configurar nada. Quem tem esse endereço consegue escrever no canal, então não o mostre: ele fica só neste aparelho e não vai na cópia de segurança. Se ele vazar, apague o webhook no Discord e crie outro.

**Tela para o OBS.** Para transmitir a mesa, no app de computador. Em **Ajustes**, escolha o que mostrar e toque em **Abrir janela**: ela acompanha a sessão com o grupo, a ordem do combate e a última rolagem. No OBS, adicione uma **Captura de janela**, escolha **Tabularium · OBS** e ponha nela o filtro **Chroma Key**, na mesma cor do fundo. A janela pode ficar atrás das outras, mas não minimizada. Se um retrato com muito verde ficar com partes transparentes, troque o fundo para magenta. O que é só do Mestre (rolagens secretas, participantes ocultos, PV das criaturas) nunca aparece nela.

**História.** É onde você prepara a campanha. São as mesmas notas, vistas de quatro jeitos:

- **Escrever:** crie capítulos e ponha as cenas na ordem, arrastando ou pelo menu de cada uma. Tocar no nome do capítulo mostra ele inteiro para ler. As notas fora dos capítulos ficam embaixo, por tipo (Pessoa, Lugar, Pista…). Uma nota em branco oferece modelos com perguntas.
- **Canvas:** um quadro de investigação. Toque duas vezes no fundo, ou em **Cartão**, para criar; **Trazer nota** prende uma que já existe. Arraste os cartões, e puxe um fio pelo alfinete até outro cartão (ou use **Ligar com fio** e toque nos dois). Tocar no fio deixa escrever o que liga os dois ou cortá-lo. A roda do mouse, ou a pinça, amplia.
- **Grafo:** todas as notas como pontos ligados. Um ponto tracejado é uma nota citada que ainda não existe: toque para criar. Os botões do alto escondem um tipo ou mostram as tags.
- **Colunas:** os cartões em etapas, para ver o que falta preparar. Mude as colunas pelo menu de cada uma.

O texto aparece formatado enquanto você escreve, pelos botões ou pelas marcas de sempre do Markdown:

| Escreva                                                   | Para ter                                                                                 |
| --------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| `[[Nome]]`                                                | uma ligação a outra nota, página do códice ou criatura (a lista aparece ao digitar `[[`) |
| `![[Nome]]`, sozinho na linha                             | a nota inteira, mostrada ali dentro                                                      |
| `#tag`                                                    | uma tag, que filtra as notas no índice e na busca                                        |
| `- [ ] texto`                                             | uma tarefa para marcar                                                                   |
| `> [!leia]`                                               | um quadro para ler em voz alta (há também `segredo`, `pista`, `perigo` e `nota`)         |
| `**negrito**`, `*itálico*`, `==destaque==`, `~~riscado~~` | o texto com esse realce                                                                  |

Um toque na ligação abre a página, ou cria a nota que falta; com o cursor em cima dela, use **Ctrl** e clique. Ao lado do texto ficam o **Sumário**, **Citada em** e **Mencionada sem ligação**, que mostra quem escreveu o nome desta nota sem ligar. **Ctrl+O** vai direto a uma nota pelo nome. O texto salva sozinho. Tudo isso é só seu, mesmo com a sessão aberta; para contar algo à mesa, use o **Diário** e deixe a entrada compartilhada.

**Bestiário.** Em **Consulta → Bestiário**, na campanha, ficam as criaturas: as que vêm com o sistema (o D&D 5e traz algumas do SRD) e as suas, criadas ali ou copiadas do sistema para ajustar. Cada uma tem PV, iniciativa, características, recursos (mana, cargas) e habilidades, divididas em passivas, ações, reações e especiais; as que têm acerto ou dano rolam, e as que têm **Usos** acabam. As da campanha podem ter também um retrato. No combate, escolha a criatura em **Do bestiário**: nome, iniciativa e PV já vêm preenchidos. Na ordem de turno, toque no PV para dar dano ou curar, e na ficha da criatura para rolar os ataques dela (se quiser, em segredo) e gastar os recursos e usos, contados por criatura. Tocar no retrato o abre inteiro, com **Mostrar à mesa**. Os jogadores veem só se ela está ilesa, ferida, muito ferida ou caída.

**NPCs.** Em **Consulta → NPCs** ficam aliados, vilões e chefes com a ficha inteira do sistema: crie um em **Novo NPC** ou traga uma ficha que você já tem. Tocar no cartão abre a ficha, e **Tirar** só a tira dali (ela continua em **Fichas**). No combate, escolha o NPC na mesma lista do bestiário: a iniciativa e o PV vêm da ficha. O PV do combate é separado: dano e cura ali não mudam a ficha. Os jogadores não veem nada disso.

**Imagens.** Em **Acervo → Imagens**, guarde imagens de NPCs, lugares e mapas, com nome e legenda, e use **Mostrar** para abri-las em tela cheia para a mesa. Quem viu pode rever quando quiser em **Imagens**, na campanha; quem não estava na sessão não a recebe até você mostrar de novo.

**Personagens.** Na **Mesa**, com a sessão aberta, ficam os personagens de todos: os que os jogadores trouxeram e os que você colocou. Toque num para abrir a ficha. Para dar uma ficha sua, toque em **Colocar ficha** e escolha para quem vai: qualquer jogador da mesa ou quem quiser. Quem já joga com outra recebe a oferta na hora. O jogador leva uma cópia, e a sua continua com você.

**Documentos.** Em **Acervo → Documentos**, escolha o modelo (pergaminho, carta, jornal, ficha policial, e-mail ou celular) e escreva: o papel aparece ao lado. O texto salva sozinho. No modelo de celular, cada mensagem tem uma seta que troca o lado dela, e **Enter** começa a próxima. **Mandar** escolhe entre todos ou um jogador: quem está na mesa vê o papel abrir em tela cheia, e quem está fora recebe ao entrar na sessão. Se você mudar o texto depois, os jogadores continuam com a versão mandada até você mandar de novo. **Tirar dos jogadores**, no mesmo menu, recolhe o documento.

Em **Mandar → Fixar no mural**, o documento vira um cartão que toda a mesa abre quando quiser.

**Mural.** O quadro é o mesmo para o Mestre e os jogadores: veja [como ele funciona](#mural). O Mestre muda e tira o cartão de qualquer um, e em **Cartão → Imagem** escolhe entre as imagens do Acervo ou do aparelho. O **Canvas** da História continua só dele.

**Dados lacrados.** Em **Pedir rolagem**, na barra da sessão ou no card de um jogador, escolha o teste, quem rola, a DT (só você vê) e deixe **Lacrada** ligada: cada um vê só o próprio resultado, e você e a mesa veem o selo com o cadeado. Revele todos de uma vez ou um a um. Com **Dados lacrados** ligado na barra da sessão, toda rolagem dos jogadores chega lacrada. O resultado revelado vem conferido com o lacre: ninguém troca o número depois de rolar. A mesa toda precisa estar na mesma versão do app.

**Condições no combate.** O botão de etiqueta, em cada linha da ordem de turno, marca condições em quem está no combate, jogador ou criatura: as do códice do sistema num toque (no D&D 5e, Caído, Envenenado, Atordoado…) ou qualquer outra digitada ("Concentrado em Bênção"). Em **Duração**, escolha antes de marcar por quantas rodadas ela vale: a condição pega as próximas vezes do participante (contando a atual, se for a vez dele) e some sozinha quando a última termina; o número ao lado mostra as rodadas que faltam. A mesa toda vê. Tocando numa condição que tem página no códice, ela abre ali mesmo, para todos; na ficha, as condições marcadas abrem a página do mesmo jeito.

**Códice.** Em **Consulta → Códice** ficam as páginas de consulta do sistema (habilidades, regras, itens), com busca. Os jogadores leem pelo botão **Códice do sistema** na campanha, sem as páginas marcadas como "só o Mestre". O D&D 5e já traz as regras do SRD que mais se consultam na mesa: condições, ações em combate, cobertura, cair a 0 PV, descanso e testes.

## Para o jogador

Os passos abaixo são do computador. No Android, veja [No celular](#no-celular).

1. Em **Campanhas → Entrar com convite**, digite o código curto ou cole o convite completo que o Mestre mandou. Se o Mestre é seu amigo no app, o convite aparece no **Início**: toque em **Entrar**.
2. Escolha uma ficha sua ou crie uma nova, do sistema da campanha.
3. Quando o Mestre abrir a sessão, toque em **Entrar na sessão**. A ficha vai junto: o que você mudar nela aparece para o Mestre na hora.

![A campanha do lado do jogador](imagens/jogador-campanha.png)

**Próximas sessões.** Quando o Mestre marca uma sessão, ela aparece no **Início** e na campanha: responda **Vou**, **Talvez** ou **Não vou** (só o Mestre vê). Em **Campanhas → Agenda** ficam as sessões de todas as suas campanhas num calendário só. O botão ao lado de cada uma a salva no Google Agenda ou, no computador, num arquivo `.ics` que as outras agendas abrem. Se o Mestre desmarcar, apague o evento na sua agenda também.

**Anotações.** A aba **Anotações** da ficha guarda um cartão para cada pista, pessoa, lugar, missão ou sessão. Toque em **+ Anotação** para criar e no cartão para abrir. O texto aceita a mesma formatação da [História](#para-o-mestre): `[[` liga a outra anotação, ou a uma página do códice, e `#` põe uma tag. Só você vê o que anota. Numa campanha, **Mostrar ao Mestre** deixa o Mestre ler aquela anotação, e **Esconder do Mestre** volta atrás. As anotações vão junto com a ficha quando você a exporta, também as que só você vê. O alfinete do cartão, ou **Fixar no mural** com a anotação aberta, coloca uma cópia dela no [mural](#mural), que toda a mesa vê; fixar de novo atualiza o cartão.

**Documentos.** O que o Mestre manda abre em tela cheia e fica guardado em **Documentos**, no menu da campanha, para reler mesmo fora da sessão. Com ele aberto, **Fixar no mural** o prende no quadro de todos.

Quando chega a sua vez no combate, o app avisa com uma faixa grande na tela e um som (e, no computador, o ícone pisca na barra de tarefas).

## Mural

O quadro de investigação da campanha, em **Mural**, no menu dela. O Mestre e os jogadores montam juntos.

- **Cartões:** em **Cartão**, escolha **Pista**, **Pessoa** ou **Imagem**, ou toque duas vezes no fundo. Toque num cartão para abrir. Cada um mostra quem o colocou.
- **Imagens da campanha:** abra a imagem em **Acervo → Imagens** (ou em **Imagens**, para o jogador) e toque em **Fixar no mural**. O cartão leva o nome e a legenda. Se ela já está no mural, o botão leva até o cartão.
- **Arrastar e ligar:** todos podem arrastar qualquer cartão e ligar dois deles com um fio, puxando pelo alfinete ou com **Ligar com fio**. Toque no fio para escrever o que liga os dois ou para cortá-lo.
- **Escrever e tirar:** só quem colocou o cartão e o Mestre. **Tirar do mural**, no menu do cartão, vale para todos e não tem volta.
- **Ao vivo:** com a sessão do Mestre aberta, e você nela, as mudanças aparecem para todos na hora. Fora da sessão, cada um mexe na própria cópia, e tudo se junta na próxima. Se dois mudaram o mesmo texto, fica o mais recente.

Cabem 300 cartões, até 100 com imagem. Todos na mesa precisam da mesma versão do app: quem estiver numa antiga não vê o mural.

## Navio do bando

Nas campanhas de One Piece (OP RPG), o grupo divide um navio só. O jogador o abre na aba **Navio** da ficha; o Mestre, em **Navio**, no menu da campanha.

- **Criar:** o Mestre toca em **Criar navio** e escolhe o nome e o tamanho. O navio já vem pronto, e em **Editar** dá para mudar madeira, velas, canhões e o resto. Trocar o tamanho troca tudo pelo modelo dele.
- **A bordo:** cada personagem sobe a bordo quando o jogador abre a própria ficha. O Mestre toca na pessoa para torná-la capitã ou tirá-la do navio.
- **Postos:** toque em **Assumir** para entrar num posto. Cada pessoa tem até 3 funções, e ser capitão conta como uma. Cada posto mostra o que acontece quando falta gente. Em **Tripulantes** ficam os contratados.
- **Casco:** toque nos pontos de vida para dar dano ou reparar. **Acerto** rola o ataque do canhão com o maior entre o Espírito do capitão e a sua Destreza.
- **Cômodos:** toque num deles para ver o que faz. Só o capitão e o Mestre constroem ou tiram.
- **Cofre do bando:** em **Movimentar**, o que você guarda sai do dinheiro da sua ficha, e o que retira volta para ela.

Com a sessão aberta, as mudanças aparecem para todos na hora. Fora dela, cada um mexe na própria cópia, e tudo se junta na próxima: danos e dinheiro se somam. Todos precisam da mesma versão do app.

## Amigos

Em **Amigos** (no menu; no celular, o ícone no alto da lista de fichas), copie o seu código e mande a quem você quer adicionar, ou mostre o QR. Para adicionar alguém, digite o código da pessoa e toque em **Enviar pedido**; quando ela aceitar, um aparece na lista do outro.

![A página Amigos](imagens/amigos.png)

- **Convidar** chama o amigo para a campanha que você mestra. Com a sessão aberta, é a da sessão; sem ela, e com mais de uma campanha, o app pergunta qual. Com o app fechado, a pessoa recebe o convite quando abrir, até uma semana depois.
- Para **mandar uma ficha**, abra o menu dela (no computador, também com o botão direito no cartão) e escolha **Enviar a um amigo**. Vai uma cópia, sem as suas anotações, quando vocês dois estiverem com o app aberto. Quem recebe escolhe no **Início** se guarda.
- No **…** de cada amigo você muda o apelido (só você vê), remove ou bloqueia.
- A lista fica neste aparelho. Para levá-la a outro, use a cópia de segurança.

## Na sessão

**Dados.** Ao rolar pela ficha, a mesa de dados abre e os dados caem nela, em 3D, até parar no resultado; sem ninguém mexer, ela fecha sozinha. Para rolar à mão, abra **Dados** (no celular, **Rolar**, na barra de baixo), toque nos dados que quer pôr na mesa e toque em **Rolar**, ou arraste e solte para arremessar. Com **Jogar com a mão** ligado, as rolagens da ficha esperam você arremessar; **Limpar** ou fechar a janela desiste da rolagem. As rolagens dos outros aparecem num cartão no alto da tela, ou caem na sua mesa se ela estiver aberta, na cor de quem rolou (escolha a sua em Configurações). No computador, arraste a janela pelo título para mudar de lugar.

![A mesa de dados aberta na ficha](imagens/dados.png)

**Chat.** Fale como você ou como o personagem, descreva ações com `/me`, role com `/r 1d20+3` e sussurre a uma pessoa só. Os sussurros entre jogadores vão cifrados: nem o Mestre lê.

![O chat da sessão](imagens/chat.png)

## No celular

O app do Android é para quem joga: tudo parte da sua ficha, e ele abre na última que você usou.

![A ficha no celular](imagens/celular.png)

- **Entrar numa mesa:** toque em **Entrar**, digite o código do Mestre, diga o seu nome na mesa e escolha quem vai jogar: uma ficha sua, uma pronta da campanha ou uma nova.
- **Ficha e Mesa:** numa ficha de campanha, os dois botões do alto trocam de lado. Em **Mesa** ficam **Agora** (o combate, as rolagens e a próxima sessão), **Mostrado** (imagens, documentos, o mural e o diário) e **Chat**. No celular, o mural é só para olhar.
- **Menu da ficha (⋮):** descansar, ler o códice, enviar a um amigo, duplicar, salvar em PDF, trocar de personagem, sair da campanha ou excluir.
- **Outra ficha:** a seta do alto leva à lista, onde ficam **Nova ficha**, os amigos e as configurações.

**Você mestrava pelo celular?** A campanha continua guardada, no fim da lista de fichas. Abra-a, toque em **Salvar cópia para levar** e leve o arquivo para o computador. Lá, em **Configurações → Cópia de segurança**, restaure a cópia: você continua sendo o Mestre.

## Para quem cria sistemas

Em **Sistemas → Criar sistema**, comece de um modelo pronto (d20 ou 2d6), em branco, ou de uma cópia de um sistema que você já tem. O editor mostra as etapas e a prévia da ficha ao lado.

![O criador de sistemas](imagens/criador.png)

- **Campos:** números, textos, recursos (como PV), listas (ataques, inventário), escolhas e campos calculados por [fórmulas](formulas.md). O campo de fórmula traz exemplos prontos. Num campo calculado de teste, **Dados do teste** faz rolar tantos dados quanto outro campo (ex.: o atributo), ficando com o maior. Para uma regra opcional, use **Aparece na ficha**: o campo só aparece com um sim/não marcado (ou desmarcado), como a Determinação no lugar de PE e Sanidade.
- **Menor é melhor:** em Informações, marque se nos testes o menor resultado é o melhor (ex.: 1d100); a vantagem passa a ficar com o menor dado.
- **Visual do sistema:** em Informações, escolha a cor de destaque, a fonte dos títulos e o sigilo da ficha, o desenho em marca d'água do painel da personagem (rosa dos ventos para fantasia, círculo ritual para terror e cenários atuais, mira para ficção científica, engrenagem para pós-apocalipse); nos campos, a cor da barra de cada recurso, "Mostrar dentro de um escudo" (Defesa, CA) e, nos números, se o valor é quantos dados o teste rola; nas seções, a exibição "Em círculo" para os atributos. A ficha e a campanha do sistema ficam com a cara dele.
- **Seções lado a lado:** marque **Meia página** numa seção para ela ficar ao lado da seguinte em telas largas, como os blocos de uma ficha de papel.
- **Sempre à vista:** marque numa seção essencial (como os atributos) para ela ficar na coluna fixa ao lado da ficha, junto de PV e defesa, em vez de numa aba.
- **Listas em cartões:** no editor de uma lista (poderes, magias, rituais), marque **Mostrar cada item como um cartão** para a descrição longa ficar sempre aberta.
- **Dados do sistema:** dados com faces próprias, como o dado Fate (`4dF`) ou Esperança e Medo.
- **Ícone:** uma imagem pequena que aparece nas listas.
- **Códice:** páginas de consulta para a mesa (habilidades, regras, itens, magias), com títulos, listas, tabelas, negrito e links entre páginas (`[[Fúria]]`). Uma página pode ser só do Mestre: some para os jogadores, mas quem abre o arquivo do sistema ainda a vê. As páginas da categoria **Condições** viram as sugestões ao marcar condições no combate.
- **Bestiário:** as características que toda criatura do sistema tem (CA, Deslocamento…) e criaturas prontas, que o Mestre usa no combate. Marque **Os jogadores podem ler o bestiário** para abri-lo a todos, em Sistemas e na campanha; sem isso, só o Mestre vê. O sistema inteiro, com códice e bestiário, tem de caber em 450 KB, o tamanho que a sessão consegue enviar.
- **Importar:** em Sistemas → Importar sistema, escolha o arquivo ou cole o JSON (o exportado pelo app ou só o sistema). Os problemas aparecem com o lugar de cada um.

Para dividir com outras pessoas, exporte o sistema ou publique na comunidade (Sistemas → Explorar comunidade).

## Não perder nada

Tudo fica no aparelho. Em **Configurações → Cópia de segurança**, "Fazer cópia" guarda fichas, campanhas, sistemas e preferências num arquivo. Para trocar de computador ou de celular, restaure a cópia no aparelho novo: você continua sendo o Mestre das mesmas campanhas. A cópia leva a sua chave de Mestre, então guarde o arquivo só com você.

## Quando a conexão não abre

Os aparelhos da mesa se conectam direto. Em algumas redes (de empresa, faculdade e, às vezes, o 4G) a conexão direta é bloqueada, e em alguns segundos o app passa sozinho para um servidor de apoio, que repassa tudo cifrado. Para saber antes do jogo, use **Configurações → Conexão → Testar minha rede**: em alguns segundos o app diz se a sua rede conecta direto, se é restritiva (comum no 4G) ou se bloqueia a conexão. Se alguém ficar em "procurando o Mestre":

- confira se todos estão na mesma versão do app;
- troque de rede (o Wi-Fi de casa costuma funcionar);
- no 4G, quem estiver nele pode tentar compartilhar a internet do celular com o computador.

Mais detalhes sobre o que passa pela rede em [Privacidade](privacidade.md).
