/* Os sete elementos do Umbral, do Mysterium. Nomes, símbolos e ideias são do Fernando; aqui vai um resumo do que ele escreveu. */
import { arte } from './arte';
const HEM = arte('el-hemogeia');
const TAL = arte('el-talasso');
const ENT = arte('el-entropia');
const ABS = arte('el-abscondito');
const CAT = arte('el-cataclise');
const VET = arte('el-vetor');
const PAR = arte('el-parallax');
const SAN = arte('el-sangue');
const MOR = arte('el-morte');
const CON = arte('el-conhecimento');
const ENE = arte('el-energia');
const MED = arte('el-medo');
export interface Umb {
  n: string;
  c: string;
  s: string;
  /** frase, horror, o que é, sinais, criaturas */ f: string;
  h: string;
  x: string;
  si: [string, string][];
  cr: [string, string][];
}
export const UMB: Umb[] = [
  {
    n: 'Hemogeia',
    c: '#c8141c',
    s: HEM,
    f: 'Nada vive. Tudo circula.',
    h: 'A continuidade',
    x: 'A vida como fluxo. O corpo é só um cano por onde algo passa, e a carne não sabe descansar.',
    si: [
      ['A pressão', 'O sangue parece grosso, e o batimento soa nas têmporas.'],
      ['Horror corporal', 'A ferida vira um canal que pulsa, em vez de cicatrizar.'],
      ['Sangue autônomo', 'O sangue anda sozinho, atrás de outro corpo.'],
    ],
    cr: [
      [
        'Drenador',
        'Humanoide esticado e sem pele. Os dedos acabam em agulhas de osso, que bombeiam o sangue da vítima para as veias dele.',
      ],
      [
        'Arquiteto do Fluxo',
        'Massa enorme de órgãos à mostra, com vários corações. Faz chicotes e lâminas com o sangue em volta.',
      ],
    ],
  },
  {
    n: 'Talasso',
    c: '#1f8fb8',
    s: TAL,
    f: 'Quando você olha para o abismo, o abismo olha de volta para você.',
    h: 'A submersão',
    x: 'A profundidade que esmaga. A natureza que não acolhe, afoga, e puxa cada um para uma consciência só.',
    si: [
      ['A compressão', 'Fica difícil respirar, como se o ar virasse água.'],
      ['O olhar de volta', 'Algo que não pisca observa das poças e dos espelhos.'],
      ['Adaptação grotesca', 'A pele fica fria e úmida, e nascem membranas entre os dedos.'],
    ],
    cr: [
      [
        'Devoto da Maré',
        'Híbrido de gente e peixe, de escamas pálidas. Canta, e quem ouve aceita se afogar sorrindo.',
      ],
      [
        'Colosso Glacial',
        'Massa de carne e gelo, lenta e inevitável. Não bate: esmaga. Onde passa, tudo congela.',
      ],
    ],
  },
  {
    n: 'Entropia',
    c: '#8a1fd6',
    s: ENT,
    f: 'Tudo está se repetindo… ou se desfazendo.',
    h: 'A inutilidade',
    x: 'O tempo gasto, que gagueja. O que é sólido apodrece, e o que já aconteceu insiste em voltar.',
    si: [
      ['Déjà vu', 'A certeza de que cada palavra já foi dita mil vezes.'],
      ['Degradação', 'O metal enferruja em segundos, e o papel vira pó.'],
      ['O reset', 'A ferida tratada volta a abrir. O morto levanta e repete o último grito.'],
    ],
    cr: [
      [
        'Repetidor',
        'Vulto negro que imita você com alguns segundos de atraso, e faz o dano que você levou acontecer de novo.',
      ],
      [
        'Senhor do Desgaste',
        'Anda aos trancos, como filme sem quadros, numa aura de cinza. Perto dele, a arma falha e a memória some.',
      ],
    ],
  },
  {
    n: 'Abscôndito',
    c: '#f0c21c',
    s: ABS,
    f: 'Isso nunca esteve aqui.',
    h: 'A inexistência',
    x: 'O que foi tirado da realidade e continua olhando. A mente prefere não ver.',
    si: [
      ['Lapso', 'Você entra na sala e esquece o motivo. Por um segundo, não reconhece um amigo.'],
      ['Invisível à vista de todos', 'A pista está ali, e o cérebro se recusa a enxergar.'],
      ['Cidade fantasma', 'Ruas que só existem quando ninguém olha direto para elas.'],
    ],
    cr: [
      [
        'Omisso',
        'Um borrão no canto do olho. Some quando você vira, e ataca apagando a memória de como lutar.',
      ],
      [
        'Guardião dos Segredos',
        'Imenso, feito de documento ilegível. Não mata o corpo: apaga a pessoa, e ninguém lembra que ela existiu.',
      ],
    ],
  },
  {
    n: 'Catáclise',
    c: '#e6489a',
    s: CAT,
    f: 'Você não deveria estar vendo isso.',
    h: 'A reconfiguração',
    x: 'A cor que caiu do espaço. Desfaz a matéria e refaz em um padrão que não é daqui.',
    si: [
      ['Vertigem cromática', 'Cores que não existem dão enjoo e fazem o olho sangrar.'],
      ['Pulso mutagênico', 'A parede amolece feito carne, e a planta endurece feito vidro.'],
      ['Petrificação viva', 'O que era vivo seca e vira cristal, brilhando no escuro.'],
    ],
    cr: [
      [
        'Espectro Cromático',
        'Luz líquida e torta, muito lenta. Chegar perto funde a pele com a roupa e muda os ossos.',
      ],
      [
        'Colosso de Vidro',
        'Já foi gente ou bicho. Agora é uma casca de cristal, dura e perfeita, que só quer espalhar a mutação.',
      ],
    ],
  },
  {
    n: 'Vetor',
    c: '#17b890',
    s: VET,
    f: 'A existência é puro dado. O erro humano não é permitido.',
    h: 'A mecanização',
    x: 'A realidade como conta. Direção, força e circuito, sem espaço para acaso nem sentimento.',
    si: [
      ['Cinética absoluta', 'Coisas mudam de direção na hora, sem inércia.'],
      ['Linhas de propagação', 'Trilhas de luz correm pela parede, pelo chão e pela pele.'],
      ['Frio metálico', 'Cheiro de ozônio, e um zumbido que frita os nervos.'],
    ],
    cr: [
      [
        'Processador de Linha',
        'Humanoide de vidro e cobre. Salta de um ponto a outro, aparece no seu ponto cego e não erra.',
      ],
      [
        'Sentinela de Código',
        'Poliedro que flutua e varre tudo com luz fria. Quando acha alguém, a rede inteira fica sabendo.',
      ],
    ],
  },
  {
    n: 'Parallax',
    c: '#4c9a2a',
    s: PAR,
    f: 'Um erro que trava a geometria e troca a matéria por um verde que não deveria existir.',
    h: 'A inconsistência',
    x: 'A falha do universo. Quebra a relação entre onde algo está e onde deveria estar.',
    si: [
      ['Deslocamento', 'O objeto está em dois lugares. A parede perto fica a quilômetros.'],
      ['Matéria pixelada', 'Superfícies travam em blocos verde musgo, sem calor nem sombra.'],
      [
        'Bala que não acerta',
        'O tiro à queima-roupa atravessa, e o golpe vem de onde não há ninguém.',
      ],
    ],
    cr: [],
  },
];
/** Os cinco de Ordem Paranormal, resumidos com outras palavras. */
export const ORD: Umb[] = [
  {
    n: 'Sangue',
    c: '#b3201c',
    s: SAN,
    f: '',
    h: 'Sentir',
    x: 'A entidade dos sentimentos no limite: fome, dor, amor, ódio, paixão e obsessão. Quanto mais intenso, mais ela gosta.',
    si: [
      [
        'Aparece como',
        'Carne, órgãos, lâminas, metal enferrujado, corpo que cresce, violência e descontrole.',
      ],
      ['Vence', 'Conhecimento. A emoção extrema passa por cima da razão.'],
      ['Perde para', 'Morte. O tempo estraga o que é de carne.'],
    ],
    cr: [],
  },
  {
    n: 'Morte',
    c: '#a8a59c',
    s: MOR,
    f: 'Tudo tem um começo e um fim.',
    h: 'O tempo',
    x: 'Cuida para que toda história termine. Vive em volta de si mesma e se alimenta do tempo que as pessoas ainda iam viver.',
    si: [
      [
        'Aparece como',
        'Preto, espiral, lodo, cinza, osso, poeira, coisa antiga, envelhecer, repetir, ficar só.',
      ],
      ['Vence', 'Sangue. A distorção do tempo desfaz a carne.'],
      ['Perde para', 'Energia. A mudança sem parar sobrecarrega o tempo.'],
    ],
    cr: [],
  },
  {
    n: 'Conhecimento',
    c: '#cf9a26',
    s: CON,
    f: 'Saber tudo é perder tudo.',
    h: 'A consciência',
    x: 'Quer descobrir, lembrar e registrar. O medo escrito em texto, palavra ou sigilo deixa essa entidade mais forte.',
    si: [
      [
        'Aparece como',
        'Dourado, sigilo, pergaminho, máscara, corda, sussurro, sombra, sonho, memória, regra e silêncio.',
      ],
      ['Vence', 'Energia. A razão põe o caos em ordem.'],
      ['Perde para', 'Sangue. A calma não aguenta um sentimento extremo.'],
    ],
    cr: [],
  },
  {
    n: 'Energia',
    c: '#8a4fe0',
    s: ENE,
    f: 'O Caos é inevitável.',
    h: 'O caos',
    x: 'Tudo o que não dá para controlar nem prever. Não segue padrão, e parece só querer se divertir, custe o que custar.',
    si: [
      [
        'Aparece como',
        'Eletricidade, fogo, frio, vento, neon, aparelho, internet, fantasma, risada, sorte e azar.',
      ],
      ['Vence', 'Morte. A transformação não deixa nada acabar em paz.'],
      ['Perde para', 'Conhecimento. A lógica segura o caos.'],
    ],
    cr: [],
  },
  {
    n: 'Medo',
    c: '#e9e6df',
    s: MED,
    f: 'O Medo é infinito.',
    h: 'O desconhecido',
    x: 'A entidade do próprio Outro Lado, e a mais misteriosa. Toda manifestação paranormal nasce dele, e ele dá propósito às outras.',
    si: [
      ['Aparece como', 'O impossível, o infinito e o que ninguém consegue classificar.'],
      ['Vence e perde', 'Ninguém. Não oprime nenhum elemento, e nenhum oprime ele.'],
    ],
    cr: [],
  },
];
export const umb = (n: string) => ORD.find((q) => q.n === n) ?? UMB.find((q) => q.n === n);
/** Escala de Perigo. Os nomes e a ideia são do Fernando. m: o que costuma funcionar em jogo, só como régua. */
export const ESC: { n: string; r: string; x: string; q: string; m: string }[] = [
  {
    n: 'Incidente',
    r: 'I',
    x: 'Surge em fissuras e lugares contaminados. Ainda tem limite físico claro, e dá para enfrentar de frente.',
    q: 'Um grupo iniciante vence, com ferimento.',
    m: 'Uma cena. Um truque só, que a mesa entende rápido.',
  },
  {
    n: 'Ameaça',
    r: 'II',
    x: 'Caça, manipula, contamina e marca território. Muda o ambiente em volta.',
    q: 'Um grupo despreparado não sobrevive. Quem investigou antes, sim.',
    m: 'A missão inteira gira em volta dela. Tem uma fraqueza para achar.',
  },
  {
    n: 'Colapso',
    r: 'III',
    x: 'Deforma espaço, percepção, matéria, sanidade e tempo. Pode acabar com uma cidade pequena.',
    q: 'Um grupo de elite, com plano. Bater não basta.',
    m: 'Vale ter fases, e uma regra do lugar que muda enquanto ela estiver lá.',
  },
  {
    n: 'Ruína',
    r: 'IV',
    x: 'Deixa de ser criatura e vira fenômeno. Quebra lei natural e espalha o Umbral.',
    q: 'Sobreviver já é vitória. Eliminar pede ritual, artefato ou sacrifício.',
    m: 'O PV só importa depois que a condição for cumprida.',
  },
  {
    n: 'Cataclismo',
    r: 'V',
    x: 'A manifestação absoluta de um elemento. Causa eventos no mundo todo.',
    q: 'Ninguém vence. Dá para adiar, fechar ou expulsar.',
    m: 'Final de campanha. Lute contra os sinais dela, não contra ela.',
  },
  {
    n: 'Apocalipse',
    r: 'VI',
    x: 'Não destrói: substitui. O mundo é reescrito.',
    q: 'A humanidade perde. A história é sobre o que dá para salvar.',
    m: 'Não precisa de ficha. Use como cenário, com um relógio.',
  },
];
