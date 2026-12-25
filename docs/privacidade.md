# Privacidade

O Tabularium RPG não tem conta, servidor próprio, anúncios nem rastreamento. Ninguém do projeto recebe seus dados.

## O que fica no seu aparelho

Tudo: fichas, campanhas, sistemas, diário, notas da história, mural, navio do bando, documentos, chat, rolagens, imagens, músicas e preferências ficam no banco local do app, no seu computador ou celular. Eles só saem dali quando você exporta um arquivo, faz uma cópia de segurança ou joga uma sessão.

## O que passa pela rede, e por onde

**Na sessão**, os aparelhos da mesa se falam direto sempre que a rede deixa (WebRTC, conexão cifrada). Quando não deixa, passam pelo servidor de apoio, descrito abaixo, também cifrado. Vai de um aparelho ao outro o que a mesa precisa: a ficha de cada jogador (para o Mestre), com as anotações que ele escolheu mostrar, rolagens, mensagens do chat, imagens e músicas do Mestre e os documentos que ele mandou, cada um só para quem ele escolheu. O mural vai inteiro para todos os aparelhos da campanha: os cartões, as imagens deles e o nome de quem os colocou, incluindo as anotações e os documentos que alguém fixou nele. O navio do bando também vai inteiro para todos, com o nome dos personagens e o registro de quem mudou o quê. Do calendário do mundo, vão a data e os acontecimentos que o Mestre deixou a mesa ver; os que são só dele não saem do aparelho. Os sussurros entre jogadores vão cifrados de ponta a ponta: o Mestre repassa, mas não consegue ler. As anotações que o jogador não mostrou nem fixou no mural não saem do aparelho do jogador.

**Para os aparelhos se acharem**, o app usa serviços públicos de terceiros:

- **Relays Nostr públicos:** recebem o anúncio de que um aparelho quer entrar numa sala. O nome da sala vem da campanha e os dados de conexão vão cifrados com o segredo da campanha (que só está no convite).
- **Servidores STUN públicos** (do Google e da Cloudflare): veem o endereço de internet (IP) do aparelho, para descobrir o caminho da conexão direta.
- **Os outros participantes da mesa** também veem o seu endereço de internet: é assim que funciona uma conexão direta entre aparelhos.

**Quando a conexão direta não abre**, a sessão passa por um servidor de apoio (relay) do Tabularium, que roda na Cloudflare. O app se liga a ele em toda sessão, e também ao trocar fichas com amigos, para já estar pronto se precisar:

- **O que ele vê:** o endereço de internet de cada aparelho, um código embaralhado da sala, quem está nela ao mesmo tempo, e o tamanho e a hora do que passa por ele.
- **O que ele não vê:** o conteúdo. Tudo vai cifrado de um aparelho ao outro com uma chave que sai do segredo do convite, que ele nunca recebe. O código dele não guarda mensagens.
- **Outro servidor:** em **Configurações → Conexão** dá para informar o endereço de um relay seu. A mesa toda precisa usar o mesmo.

**Se você usa os Amigos** (só depois de abrir essa página pela primeira vez), o app se liga a seis relays Nostr públicos sempre que está aberto. Pedidos, convites e o aviso de que você está no app ficam guardados lá, cifrados, até a outra pessoa abrir o app:

- **Os relays** veem o seu endereço de internet e quando você se conecta. Não conseguem ler nomes, códigos, convites nem em que mesa você está.
- **Os seus amigos** veem o seu nome, se você está com o app aberto, o nome da mesa em que você está e quando foi visto por último. Quem você remove ou bloqueia deixa de ver.
- **Uma ficha enviada a um amigo** vai do seu aparelho para o dele, cifrada, sem as suas anotações. Para isso os dois aparelhos se conectam como numa sessão, e ele vê o seu endereço de internet.
- **Quem tem o seu código** pode mandar um pedido e descobrir quem mais mandou. Passe o código só a quem você quer adicionar.

**Fora da sessão:**

- **Atualizações:** o app consulta o GitHub para saber se há versão nova, e o app de computador baixa as atualizações de lá.
- **Catálogo da comunidade:** ao abrir "Explorar comunidade", a lista de sistemas vem do GitHub (pelo jsDelivr).
- **Avisos no Discord** (só se o Mestre ligar, em cada campanha): o app do Mestre manda ao canal o nome da campanha e a data e o recado das sessões. O Discord vê o endereço de internet do Mestre. O convite e os nomes e as respostas dos jogadores não vão. O endereço do webhook fica só no aparelho do Mestre, fora da cópia de segurança.
- **"Reportar um problema"** abre a página do projeto no GitHub, no seu navegador.

## Arquivos que você gera

Fichas e sistemas exportados, e a cópia de segurança, ficam onde você os salvar. A ficha exportada leva todas as anotações, também as que você não mostrou ao Mestre. A cópia de segurança leva a chave de Mestre das suas campanhas e a sua chave de amigo: quem tiver o arquivo pode abrir a sessão e falar com os seus amigos como você. Guarde-a só com você.

## Convites

O convite (link, código ou código curto) é o que dá acesso à mesa: quem o tiver entra na campanha. Mande-o só para os seus jogadores. O código curto só funciona com a sessão do Mestre aberta, e ninguém consegue se passar pelo Mestre só por ter o convite.
