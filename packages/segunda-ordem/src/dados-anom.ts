/* Objetos Anômalos, do Mysterium, e itens amaldiçoados, de Ordem. Todos os exemplos foram criados para esta ficha.
   Cada elemento tem um jeito de ativar: Hemogeia sangra, Talasso derrama, Entropia desfaz, Abscôndito abre, Catáclise rompe, Vetor liga, Parallax reflete. Essa ideia é do Fernando. */
import { noUmb } from './dados-nivel';
import { uid, type F, type It } from './tipos';
export interface An {
  e: string;
  n: string;
  g: 1 | 2 | 3;
  s: number;
  x: string;
  cu: string;
  d: string;
}
export const GAN = ['', 'Menor', 'Médio', 'Maior'],
  NAN = [0, 1, 3, 6];
export const nomeA = (f: F | null, um = false) =>
  noUmb(f)
    ? um
      ? 'objeto anômalo'
      : 'Objetos Anômalos'
    : um
      ? 'item amaldiçoado'
      : 'Itens amaldiçoados';
const L = (t: string): An[] =>
  t
    .trim()
    .split('\n')
    .map((q) => {
      const [e, g, s, n, x, cu, d] = q.split('|').map((z) => z.trim());
      return { e, g: Number(g) as 1, s: Number(s), n, x, cu, d };
    });
export const ANOM: An[] = L(`
Hemogeia|1|0|Lenço que Não Seca|Molhe com o sangue de alguém. Até o fim da missão, ele fica *morno* na direção da pessoa, e gela se ela cair a 0 PV|O sangue tem que ser fresco. Quem dá perde 1 PV|Algodão branco com uma mancha que muda de lugar.
Hemogeia|2|0|Agulha de Osso|Uma ação e Medicina (DT 7): a ferida fecha, e a pessoa recupera a *RA* em PV. Uma vez por pessoa em cada cena|O fio sai de quem costura: perde 2 PV|Fina, amarelada, e pulsa devagar entre os dedos.
Hemogeia|3|1|Cutelo do Açougue Velho|arma corpo a corpo, dano RA+4, corte. Quando derruba alguém, quem segura recupera [6] PV|Se um conflito acaba e ele não cortou ninguém, corta você: perde 2 PV|O cabo está sempre quente, como se alguém tivesse acabado de soltar.
Talasso|1|0|Concha do Ouvido Errado|Uma vez por cena, encoste no ouvido: você ouve o que falam perto da *água* mais próxima, até um quilômetro|Ela também escuta. O mestre guarda uma frase sua para usar depois|Dentro dela o mar respira, em vez de chiar.
Talasso|2|1|Cantil do Afogado|Uma vez por missão, derrame no chão: a água sobe até o joelho no cômodo inteiro, por uma cena. Quem não é do grupo fica *lento*|Quem derrama tosse água salgada: perde 2 PD|Nunca pesa menos, mesmo vazio.
Talasso|3|1|Máscara da Mergulhadora|Com ela, você respira debaixo d'água e enxerga no escuro. Soma +[6] em Vigor e Disciplina contra Talasso|Para tirar, passe em Disciplina (DT 9). Se falhar, perde 2 PD e continua com ela|Vidro redondo, com uma marca de mão do lado de dentro.
Entropia|1|0|Relógio Atrasado|Uma vez por missão, dê corda logo depois de falhar: role o teste *de novo*|O segundo resultado vale, mesmo se for pior. Um item comum seu enferruja e quebra|Anda para trás quando ninguém confere a hora.
Entropia|2|0|Prego de Caixão|Uma vez por cena, crave em porta, corda ou metal: aquilo *apodrece* na hora. Em uma criatura, causa RB+5|Até o descanso, toda cura em você devolve 1 a menos|Volta para o bolso sozinho, sempre mais torto.
Entropia|3|1|Sino do Último Dia|Uma vez por missão, toque: *a última rodada não aconteceu*. PV, PD e posições voltam a ser como eram|Só quem tocou se lembra, e fica com um *trauma*|Bronze rachado. O som chega antes do toque.
Abscôndito|1|0|Envelope Sem Dono|O que estiver guardado nele *ninguém percebe*, nem revistando você. Aparece quando alguém abre|Você também esquece o que guardou, até abrir|Papel pardo, sem selo, com o endereço raspado.
Abscôndito|2|0|Medalhão da Foto Virada|Uma vez por cena, feche na mão: ninguém lembra que você está ali. Você *não pode ser alvo* até o fim da rodada, ou até atacar|Alguém do grupo esquece uma coisa sobre você. Vocês escolhem o quê|A foto está de costas, e não adianta virar.
Abscôndito|3|0|Chave de Porta Nenhuma|Uma vez por missão, use em qualquer parede: abre um quarto *que não existia*. O grupo cabe, e nada entra por uma cena|Quando saem, um item de vocês ficou lá dentro. O mestre escolhe|Os dentes da chave mudam cada vez que você olha.
Catáclise|1|0|Fósforos de Cor Errada|São três. Riscado, ilumina por três rodadas com uma *cor sem nome*, e tudo que é do Umbral brilha, mesmo escondido|Quem olha direto para a chama perde 1 PD|A caixa não tem marca, e o desenho dela dá enjoo.
Catáclise|2|1|Vidro Trincado|Uma vez por cena, arremesse: causa RB+5 em área e o chão vira *cristal cortante* até o fim da cena|Ele volta inteiro para você no fim da cena, com uma trinca a mais. Na quinta, estoura na sua mão: RA+5|Pedaço de vitral de uma igreja que ninguém conhece.
Catáclise|3|2|Arco de Corda Viva|arma à distância, dano RA+4, perfuração. Uma vez por cena, o que o alvo segura vira *cristal* e fica inútil|A cada crítico, um dedo seu endurece: Crime desce um passo até o descanso|A corda estala sozinha antes de temporal.
Vetor|1|1|Rádio Sem Pilha|Uma vez por cena, ligue: você fala por qualquer aparelho ligado em até um quilômetro, como se estivesse lá|Ele não desliga. Até o fim da cena, o que for de Vetor sabe onde você está|No fundo da estática, alguém conta números.
Vetor|2|1|Câmera do Quadro Seguinte|Uma vez por cena, fotografe: a foto mostra a *próxima ação* de uma pessoa ou criatura. O grupo soma +[4] contra ela|Sempre aparece alguém a mais na foto. Quem revela perde 1 PD|O contador já passou do fim do filme.
Vetor|3|1|Luva de Circuito|Uma vez por cena, toque em um aparelho e ele *obedece*, sem teste. Em alguém, atordoa por uma rodada se falhar em Vigor (DT 9)|Enquanto usa, você só fala por dados: Enganação e Persuasão descem um passo|Os fios entram pela pele, e a pele deixa.
Parallax|1|0|Espelho de Bolso Atrasado|Uma vez por cena, veja nele *o que aconteceu* naquele lugar há um minuto|O seu reflexo demora a voltar: Percepção desce um passo até o fim da cena|Quando você sorri, ele espera um pouco.
Parallax|2|0|Óculos de Outro Rosto|Enquanto usa, você percebe *ilusão e disfarce* sem teste|Tudo fica meio metro fora do lugar: Pontaria e Luta descem um passo|A armação serve em qualquer pessoa. Isso não é bom.
Parallax|3|1|Fita da Versão Errada|Uma vez por cena, rebobine depois de uma rolagem: vire *um dado* para o lado oposto. Em um [8], o 2 vira 7|Alguma coisa pequena no mundo muda junto, e só você percebe|A etiqueta tem a sua letra, com uma data que não chegou.
Sangue|1|0|Coleira de Caça|Uma vez por cena, amarre em um objeto de alguém: ela *puxa* na direção do dono até o fim da cena|Dá fome. Se não comer antes do descanso, você recupera só metade dos PV|O couro ainda tem pelo, e ele cresce.
Sangue|2|0|Dente Emprestado|Uma vez por cena, morda: *Luta* sobe um passo até o fim da cena|Até lá, você não consegue recuar nem se esconder|Grande demais para ser de gente, e pequeno demais para ser de bicho.
Sangue|3|2|Machado que Ri|arma corpo a corpo, dano RA+5, corte. No crítico, o alvo fica *sangrando*|Com alguém ferido por perto, passe em Disciplina (DT 7) ou gaste a ação atacando essa pessoa|A risada vem do cabo, e só quem segura ouve.
Morte|1|0|Ampulheta Parada|Uma vez por cena, vire: algo pequeno que cai, queima ou vaza *para* por uma rodada|O tempo sai de você: recupera 1 PD a menos no próximo descanso|A areia é cinza, e às vezes tem um pedacinho de osso.
Morte|2|0|Véu de Viúva|Enquanto usa, mortos e criaturas de Morte *não notam você* até você atacar|Os vivos também quase não notam: Persuasão e Intimidar descem um passo|Renda preta que cheira a flor velha.
Morte|3|0|Moeda na Língua|Uma vez por missão, ponha na boca de quem chegou a 0 PV: a pessoa levanta com a *RB* em PV|Alguém que ama essa pessoa sonha com o enterro. Quem pôs a moeda perde 3 PD|O rosto gravado é o de quem está segurando.
Conhecimento|1|1|Caderno que Responde|Uma vez por missão, escreva uma pergunta de *sim ou não*. Ele responde a verdade|Na página seguinte, aparece um segredo seu, para qualquer um ler|A letra da resposta é igual à sua.
Conhecimento|2|0|Monóculo do Escriba|Enquanto usa, você lê *qualquer língua e sigilo*|Cada cena usando custa 1 PD, e os símbolos continuam lá quando fecha o olho|Aro de ouro, com letras miúdas por dentro.
Conhecimento|3|0|Língua de Ouro|Uma vez por cena, dê uma ordem de *uma palavra*. Um alvo que ouça obedece por uma rodada, se falhar em Disciplina (DT 9)|Você perde a palavra: não pode dizer ela na mesa até o fim da missão. Se disser, perde 2 PD|Fica gelada na boca, e encaixa perfeitamente.
Energia|1|1|Lâmpada Teimosa|Acende sem tomada, e pisca quando algo paranormal chega em *alcance médio*|O que ela percebe também enxerga a luz|Queimou em 1987, e nunca apagou.
Energia|2|0|Isqueiro do Improvável|Uma vez por cena, acenda antes de um teste e jogue uma moeda. *Cara:* soma +[8]|*Coroa:* tira 2 do resultado, e alguma coisa pega fogo|A chama muda de cor conforme a sua sorte.
Energia|3|1|Pistola Sem Bala|arma de fogo, dano RA+4, elétrico. *Nunca* precisa recarregar|Se um dos dados do ataque cair em 1, o choque volta: você perde 3 PV|No lugar do pente, tem um pedaço de relâmpago.
Medo|1|0|Caixinha de Música|Uma vez por missão, dê corda: por *três rodadas*, quem estiver perto não faz teste de medo|Quando ela para, algo que ouviu aprende a melodia|A bailarina olha sempre para a porta.
Medo|2|0|Vela de Olhos Fechados|Só uma. Acesa, por uma cena, o que está na escuridão *não entra na luz*|Quem olhar para fora da luz perde 2 PD|A cera escorre para cima.
Medo|3|0|Nome Riscado|Uma vez por missão, escreva o nome de uma criatura e risque: ela *esquece você* até o fim da cena|Alguém do grupo esquece o seu nome até o próximo descanso|Uma folha com muitos nomes riscados. O último é novo.`);
export const poeA = (q: An): It => ({
  id: uid(),
  n: q.n,
  e: q.s,
  x: q.x,
  d: q.d,
  el: q.e,
  cu: q.cu,
});
