import type { Chave } from './tipos';

export const FONTES = { v: 'Violência', d: 'Desamparo', a: 'Antinatural' };

export const GATILHOS = {
  v: [
    ['0', '1', 'Emboscada ou tiro perto'],
    ['0', '1d3', 'Achar o corpo de um amigo'],
    ['0', '1d4', 'Ferir alguém de propósito'],
    ['0', '1d6', 'Ver um amigo morrer mal'],
    ['1', '1d6', 'Matar a sangue frio'],
    ['1', '1d8', 'Perder alguém dos seus laços'],
  ],
  d: [
    ['0', '1', 'Demissão ou processo'],
    ['0', '1d3', 'Um laço rompe'],
    ['0', '1d4', 'Preso sem saída'],
    ['0', '1d6', 'Enterrado vivo'],
    ['1', '1d6', 'Ser torturado'],
    ['1', '1d8', 'Assistir sem poder ajudar'],
  ],
  a: [
    ['0', '1', 'Algo impossível, de longe'],
    ['0', '1d4', 'Usar o antinatural'],
    ['0', '1d6', 'Ver uma criatura'],
    ['1', '1d8', 'Ela olha de volta'],
    ['1d4', '1d10', 'O mundo se dobra'],
    ['1d6', '1d20', 'Encarar uma entidade'],
  ],
};

export const TRANSTORNOS = {
  v: ['Estresse pós-traumático', 'Vício', 'Depressão', 'Explosões de raiva'],
  d: ['Ansiedade', 'Vício', 'Depressão', 'Fuga dissociativa', 'Compulsão', 'Síndrome do pânico'],
  a: [
    'Amnésia',
    'Despersonalização',
    'Vício',
    'Insônia',
    'Obsessão',
    'Paranoia',
    'Transtorno alimentar',
    'Fobia',
  ],
};

export const CRISES = [
  ['Fugir', 'Corre para longe, sem pensar em ninguém, até cansar ou achar abrigo.'],
  ['Lutar', 'Ataca o que causou aquilo até um dos dois cair.'],
  ['Ceder', 'Desliga: fica parado, mudo ou desmaia.'],
];

export const MOTIVACOES = [
  'Descobrir o que aconteceu com meu irmão',
  'Pagar a faculdade da filha',
  'Terminar a reforma do barco',
  'Ser melhor que meu pai',
  'Domingo com o cachorro',
  'Provar que eu não estava louco',
  'Ficar um ano sem beber',
  'Ver o mar de novo',
];

export const LACOS = [
  'Cônjuge',
  'Filha ou filho',
  'Irmã ou irmão',
  'Mãe',
  'Melhor amigo',
  'Ex-parceiro de serviço',
  'Vizinho do lado',
  'Grupo de apoio',
  'O time de futebol',
  'Os colegas de célula',
];

export const PASSADOS = [
  [
    'violencia',
    'Violência extrema',
    'Ocultismo +10, Sanidade −5, CAR −3, e os laços caem junto. Já começa adaptado à violência.',
  ],
  [
    'cativeiro',
    'Cativeiro',
    'Ocultismo +10, Sanidade −5 e POD −3, sem mexer mais na Sanidade. Já começa adaptado ao desamparo.',
  ],
  [
    'dureza',
    'Vida dura',
    'Ocultismo +10, mais 10 nas quatro melhores perícias da profissão, Sanidade −5 e um laço a menos.',
  ],
  [
    'coisas',
    'Viu o que não devia',
    'Antinatural +10, Ocultismo +20, Sanidade menos o seu POD e um transtorno.',
  ],
];

export const CENAS_EM_CASA = [
  [
    'laco',
    'Dar atenção a quem importa',
    'Teste de CAR. Passando, o laço ganha 1d6 e você 1 de Sanidade.',
  ],
  ['natureza', 'Sumir uns dias', 'Pescaria, trilha, estrada. Teste de Sanidade: recupera 1d4.'],
  ['novo', 'Começar um laço', 'Teste de CAR. Passando, surge um laço com metade do seu CAR.'],
  ['terapia', 'Ir à terapia', 'Teste de sorte, 50%. Recupera 1d6 de Sanidade.'],
  ['motiv', 'Cuidar de uma motivação', 'Teste de Sanidade: recupera 1.'],
  ['pericia', 'Estudar uma perícia', 'Role a perícia. Se falhar, ela sobe 1d10.'],
  ['atrib', 'Treinar um atributo', 'Role o atributo. Se falhar, ele sobe 1.'],
  [
    'caso',
    'Continuar no caso',
    'Role INT. Passando, uma pista nova. A Sanidade não perdoa: perde 1 se falhar.',
  ],
];

export const REGRAS: readonly (readonly [string, string])[] = [
  [
    'Teste',
    'Role 1d100. Igual ou menor que a perícia, passou. Com atributo, use o valor vezes 5. Quem tem perícia alta e tempo não precisa rolar.',
  ],
  [
    'Cinco níveis',
    'De 96 a 100 é falha crítica. Até a metade do valor é sucesso bom, e de 01 a 05 é extremo, que dobra o dano. Quem preferir o crítico do livro, com dados iguais, liga logo acima.',
  ],
  ['Situação', 'Ajuda ou atrapalha em passos de 20, até 40.'],
  ['Falhou? Marca', 'Perícia que falhou ganha uma marca. No fim da sessão, cada marca vale +1.'],
  [
    'Letalidade',
    'Arma com letalidade rola 1d100: igual ou menor, o alvo morre. Se não, soma os dois dados e isso é o dano. 0 vale 10.',
  ],
  ['Vida', 'Com 2 ou menos você desmaia. Com 0, morre.'],
  ['Vontade', 'Com 2 ou menos, −20 em tudo. Com 0, você desaba. Uma noite boa devolve 1d6.'],
  [
    'Sanidade',
    'Perder 5 ou mais de uma vez traz uma crise: fugir, lutar ou ceder. Chegar ao ponto de ruptura traz um transtorno, e o ponto desce.',
  ],
  [
    'Descontar em alguém',
    'Gaste 1d4 de Vontade: a perda de Sanidade cai esse tanto, e um laço seu cai o mesmo.',
  ],
  [
    'Adaptação',
    'Três sustos do mesmo tipo sem crise e você se acostuma. Na violência, o CAR e os laços caem 1d6. No desamparo, o POD cai 1d6. Dali em diante, esse tipo passa sozinho.',
  ],
  ['Mirar e cobrir', 'Gaste o turno mirando: +20. Cobertura absorve parte do dano.'],
];

/** O gatilho e o efeito de cada transtorno. */
export const SOBRE_TRANSTORNO: Partial<Record<string, readonly [string, string]>> = {
  'Estresse pós-traumático': [
    'Um som, cheiro ou lugar parecido',
    'Revive a cena como se fosse agora.',
  ],
  Vício: ['Tensão, tédio ou a substância por perto', 'Precisa dela para funcionar.'],
  Depressão: ['Fracasso, silêncio, volta para casa', 'Nada vale o esforço, nem fugir.'],
  'Explosões de raiva': ['Ser contrariado ou encurralado', 'Bate primeiro e entende depois.'],
  Ansiedade: ['Esperar sem poder agir', 'Mão treme, ar falta, decisão trava.'],
  'Fuga dissociativa': ['Não ter saída', 'Vai embora e acorda em outro lugar.'],
  Compulsão: ['Sair da rotina', 'Repete o ritual antes de seguir.'],
  'Síndrome do pânico': ['Lugar fechado ou multidão', 'O corpo acha que vai morrer.'],
  Amnésia: ['Alguém citar a operação', 'Falta um pedaço. O mestre sabe qual.'],
  Despersonalização: ['Espelho, foto, o próprio nome', 'Assiste a si mesmo de fora.'],
  Insônia: ['Noite', 'Descansar não devolve Vontade.'],
  Obsessão: ['Uma pista solta', 'Larga tudo para seguir aquilo.'],
  Paranoia: ['Segredo, ordem estranha, carro repetido', 'Desconfia da própria célula.'],
  Fobia: ['A causa do medo por perto', 'Foge ou trava.'],
};

export const SOBRE_CARACTERISTICAS: Record<Chave, readonly [string, string, string]> = {
  for: [
    'Força bruta.',
    'Arrombar, arrastar um corpo, segurar alguém.',
    'Junto com CON, dá a Vida. Também define o dano extra corpo a corpo.',
  ],
  con: [
    'Saúde e fôlego.',
    'Resistir a veneno, doença, frio e noites sem dormir.',
    'Junto com FOR, dá a Vida.',
  ],
  des: [
    'Agilidade e coordenação.',
    'Equilibrar, pegar no ar, mexer em algo delicado.',
    'Define a ordem do combate.',
  ],
  int: [
    'Raciocínio, memória e percepção de padrão.',
    'Ligar as pistas, notar o que falta, continuar no caso em casa.',
    'Não gera número, mas é o teste de quem está perdido.',
  ],
  pod: [
    'Vontade e firmeza por dentro.',
    'Resistir a pressão, controle e ao que não é natural.',
    'É a sua Vontade. Vezes 5 é a Sanidade, e a ruptura fica um POD abaixo dela.',
  ],
  car: [
    'Presença e jeito com gente.',
    'Causar boa impressão, ser escutado, manter quem você ama por perto.',
    'É a força inicial de cada laço.',
  ],
};

export const ASSUNTOS = [
  ['ap', 'Aparência'],
  ['rec', 'Como foi recrutado'],
  ['cob', 'História de cobertura'],
  ['seg', 'O que ele não conta'],
  ['fer', 'Ferimentos e sequelas'],
  ['ops', 'Operações passadas'],
];
