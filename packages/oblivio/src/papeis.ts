/* Os Papéis, as Habilidades e as Motivações. */
import type { Habilidade, Papel } from './tipos';

export const PAPEIS: readonly Papel[] = [
  {
    k: 'quem_age',
    n: 'Quem Age',
    lim: 15,
    img: 'pap_age',
    cor: '#d4342a',
    x: 'A principal arma do grupo, enfrentando as ameaças de frente. É o Papel dos combatentes.',
    at: 'Força e Prontidão',
    esp: ['Duelo', 'Engenhosidade', 'Esforço', 'Mundo', 'Rastro', 'Reflexos'],
    ini: ['Voracidade (Passivo)', 'na 1ª vez que causar dano na cena de Combate, dobre sua Dor.'],
    un: [
      [
        'Ataque em Dupla (5PA)',
        'escolha uma Persona adjacente; ambas atacam o mesmo alvo juntas (ela não gasta PA). Se a Proteção do alvo já for 0, o PE é automático.',
      ],
      [
        'Estocada (2PA)',
        'mova ao menos 1 Casa e Ataque sem gastar PA. Se zerar a Proteção do alvo, cause PE extra igual às Casas avançadas.',
      ],
      [
        'Sede de Sangue (Passivo)',
        'ao eliminar um alvo, recupere PE igual ao dano que ele sofreu no golpe final.',
      ],
    ],
  },
  {
    k: 'quem_comanda',
    n: 'Quem Comanda',
    lim: 10,
    img: 'pap_comanda2',
    cor: '#d6a32e',
    x: 'O principal vínculo do grupo, liderando criaturas para combater as adversidades. É o Papel dos mentores.',
    at: 'Carne e Determinação',
    esp: ['Duelo', 'Emocional', 'Esforço', 'Místico', 'Mundo', 'Social'],
    ini: [
      'Companhia (Passivo)',
      'adquire uma Companhia — região extra (até 5 PE) que volta na próxima Cena e concede Conhecimento, Habilidade, bônus de Aspecto e espaços de inventário.',
    ],
    nota: 'Tipos de Companhia: Devota (+1 Velocidade · 2 espaços · Devoção), Guardiã (+1 Proteção · 3 espaços · Salvaguarda), Hábil (+1 Coragem · 1 espaço · Habilidosa).',
    un: [
      [
        'Lamber Feridas (2PA)',
        'recupera PE da Companhia = ½ Determinação; usos entre Descansos = Fôlego +1.',
      ],
      ['Passeio (Passivo)', 'ao fim da Cena, teste de Social; com sucesso, +1 Coragem.'],
      [
        'Pega! (2PA)',
        'alvo até distância 3; teste de Duelo; com sucesso reduz a Proteção dele em 1d4 e a Companhia recebe esse PE.',
      ],
    ],
  },
  {
    k: 'quem_cuida',
    n: 'Quem Cuida',
    lim: 10,
    img: 'pap_cuida',
    cor: '#4caf6a',
    x: 'O principal suporte do grupo, mantendo todos de pé. É o Papel daqueles que curam.',
    at: 'Determinação e Mente',
    esp: ['Emocional', 'Esforço', 'Místico', 'Mundo', 'Saber', 'Social'],
    ini: [
      'Ajudar os Necessitados (2PA)',
      'recupera PE = ½ Mente de um alvo adjacente (ou divide entre dois); usos entre Descansos = Fôlego +1.',
    ],
    un: [
      [
        'Abrir Feridas (Passivo)',
        'após causar dano, gaste 2PA p/ dano extra = total que curou de outras Personas nessa Cena. 1×/Cena.',
      ],
      ['Bálsamo (1PA)', 'remove uma Mazela de si ou de adjacente, exceto "No Escuro".'],
      [
        'Última Esperança (4PA)',
        'você e os aliados curam PE = sua Mente; repete nos próximos 2 turnos sem PA. 1× entre Descansos.',
      ],
    ],
  },
  {
    k: 'quem_produz',
    n: 'Quem Produz',
    lim: 15,
    img: 'pap_produz3',
    cor: '#d9812f',
    x: 'O principal recurso do grupo, produzindo itens diversos. É o Papel dos inventores.',
    at: 'Força e Mente',
    esp: ['Engenhosidade', 'Esforço', 'Místico', 'Mundo', 'Rastro', 'Saber'],
    ini: [
      'Gambiarra (3PA)',
      'aplica uma Modificação (custo ≤2, sem consumir) num Equipamento em distância 1; ao fim da Cena ela encerra e o equip. acumula 2 PE. 3×/partida.',
    ],
    un: [
      [
        'Economia de Materiais (Passivo)',
        'reduz em 1 o custo de fabricação de um tipo de equipamento/Modificação (mín 1). Pode obter +1×.',
      ],
      ['Forja de Guerra (Passivo)', 'pode Fabricar mesmo em alta tensão (combate, perseguição).'],
      ['Forja Viva (Passivo)', 'não precisa mais de Kit de Ferramentas para Fabricar.'],
    ],
  },
  {
    k: 'quem_protege',
    n: 'Quem Protege',
    lim: 20,
    img: 'pap_protege5',
    cor: '#4a74d7',
    x: 'A principal defesa do grupo, protegendo todos do mal. É o Papel dos guardiões.',
    at: 'Carne e Prontidão',
    esp: ['Duelo', 'Esforço', 'Mundo', 'Rastro', 'Reflexos', 'Saber'],
    ini: [
      'Escudo Humano (Passivo)',
      'quando uma Persona atrás de você na fila sofrer PE de Combate, reduza em ½ Carne. Para enquanto você estiver "No Chão".',
    ],
    un: [
      [
        'Aríete (5PA)',
        'reduza sua Proteção a 0 e faça Teste de Combate contra alvo até distância 2; se reduzir a Proteção dele à metade ou menos, zere-a.',
      ],
      [
        'Armadura de Espinhos (Passivo)',
        'ao sofrer dano corpo a corpo, cause dano no adversário = ½ Carne.',
      ],
      [
        'Repartir a Dor (Passivo)',
        'após um aliado atrás de você sofrer dano, pode reduzi-lo pela metade e receber esse PE.',
      ],
    ],
  },
  {
    k: 'quem_resolve',
    n: 'Quem Resolve',
    lim: 15,
    img: 'pap_resolve3',
    cor: '#9a5ccc',
    x: 'A carta na manga do grupo, auxiliando em diversas situações. É o Papel dos estrategistas.',
    at: 'Carne e Determinação',
    esp: ['Duelo', 'Emocional', 'Esforço', 'Reflexos', 'Saber', 'Social'],
    ini: [
      'Dar uma Mãozinha (Passivo)',
      'após uma Persona falhar, sofra 2 PE e gaste 1PA p/ rolar 1d6; com 5-6 a falha vira sucesso. Usos = Fôlego.',
    ],
    un: [
      [
        'Instrução Decisiva (3PA)',
        'um aliado realiza na hora uma Ação/Habilidade de custo ≤4PA sem gastar os PA dela.',
      ],
      [
        'Pegar Emprestado (Passivo)',
        'no começo da Partida, escolha uma Habilidade de aliado e use como sua até o fim.',
      ],
      [
        'Recuperar os Ânimos (Passivo)',
        'quando aliado até distância 3 atingir o limite numa região, gaste 1PA p/ recuperar PE = ½ Determinação. 1×/Cena por aliado.',
      ],
    ],
  },
  {
    k: 'quem_sabe',
    n: 'Quem Sabe',
    lim: 10,
    img: 'pap_sabe4',
    cor: '#35b5c0',
    x: 'A principal fonte de conhecimento do grupo, sabendo de tudo um pouco. É o Papel dos estudiosos.',
    at: 'Determinação e Mente',
    esp: ['Duelo', 'Engenhosidade', 'Místico', 'Mundo', 'Rastro', 'Saber'],
    ini: [
      'Repertório de Conhecimento (Passivo)',
      'após você ou aliado testar, gaste 1PA p/ somar ½ Mente a um dado rolado. Usos entre Descansos = Fôlego +1.',
    ],
    un: [
      [
        'Feedback Defensivo (2PA)',
        'teste de Duelo; com sucesso aumenta a Proteção máx do aliado em ½ Mente até o fim da Cena. 1 Persona/Cena.',
      ],
      [
        'Plano de Contingência (Passivo)',
        'antes de um teste, reduza a dificuldade; receba PE = dificuldade original (Regular 2, Aumentada 4).',
      ],
      [
        'Ponto Fraco (4PA)',
        'disputa de Duelo com alvo até distância 4; vencendo, inflige Carne Fraca, Lentidão, Náusea ou No Chão.',
      ],
    ],
  },
];

/** As que qualquer Papel pode ter. */
export const GERAIS: readonly Habilidade[] = [
  [
    'Aprender com a Prática (Passivo)',
    'obtenha uma Habilidade de uma Persona que esteve no seu grupo na última Missão.',
  ],
  ['Aprimoramento de Estresse (Passivo)', '+4 no limite máximo de Estresse. Até 5× por Persona.'],
  [
    'Aumento de Atributo (Passivo)',
    'ganhe 3 pontos p/ distribuir nos Atributos (sem passar de 10). Pode obter +1×.',
  ],
  [
    'Cão Velho (Passivo)',
    'imunidade a uma Mazela: Carne Fraca, Lentidão, Náusea ou Sem Fôlego. Pode obter +1×.',
  ],
  [
    'Peso Pesado (Passivo)',
    'ao causar PE com ataque corpo a corpo, some ½ Carne à rolagem de dano.',
  ],
  [
    'Sabe-tudo (Passivo)',
    'escolha um Conhecimento e ganhe especialidade; se já tiver, +1 nos testes dele. Até 3× no mesmo.',
  ],
];

export const MOTIVACOES: readonly (readonly [nome: string, texto: string])[] = [
  ['Alcançar o Ideal', 'tornar seus sonhos reais, seja um bem ou uma utopia.'],
  ['Encontrar Aquilo', 'buscar algo ou alguém fora do seu alcance.'],
  ['Retribuir', 'devolver ao mundo o bem ou o mal que sofreu.'],
  ['Salvar Aquilo', 'manter em segurança algo que vale a sua vida.'],
  ['Seguir as Regras', 'sua âncora: um código, fé, lei ou moral.'],
  ['Se Redimir', 'reparar ou apagar um arrependimento do passado.'],
];
