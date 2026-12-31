/* As regras que a folha mostra: conhecimentos, ações, fardos e mazelas. */
import type { Conhecimento, Habilidade, Marca } from './tipos';

export const CONHECIMENTOS: readonly Conhecimento[] = [
  {
    k: 'duelo',
    n: 'Duelo',
    cor: '#d75aa0',
    x: 'Situações de confronto: analisar adversários, procurar fraquezas ou terrenos vantajosos.',
  },
  {
    k: 'emocional',
    n: 'Emocional',
    cor: '#d7418f',
    x: 'Situações emocionais: controlar suas emoções, manipulá-las ou manter a calma.',
  },
  {
    k: 'bandidagem',
    n: 'Engenhosidade',
    cor: '#8a6ad7',
    x: 'Situações cuidadosas: ações furtivas, desarmar uma bomba ou fazer trabalhos manuais.',
  },
  {
    k: 'esforco',
    n: 'Esforço',
    cor: '#d7463e',
    x: 'Situações exaustivas: exercícios físicos, resistir a efeitos nocivos ou levantar pesos.',
  },
  {
    k: 'mistico',
    n: 'Místico',
    cor: '#5a9fd7',
    x: 'Situações sobrenaturais: analisar fenômenos misteriosos, estudar temas paranormais ou interagir com o que está além da compreensão.',
  },
  {
    k: 'mundo',
    n: 'Mundo',
    cor: '#4caf6a',
    x: 'Situações de sobrevivência: domar animais, lidar com o ambiente ou identificar plantas venenosas.',
  },
  {
    k: 'rastro',
    n: 'Rastro',
    cor: '#3fc2a0',
    x: 'Situações atenciosas: captar diferentes sentidos, encontrar o que procura ou perceber detalhes ocultos ao redor.',
  },
  {
    k: 'reflexos',
    n: 'Reflexos',
    cor: '#6ab0d7',
    x: 'Situações ágeis: acrobacias, se esquivar de algo ou testar sua velocidade de reação.',
  },
  {
    k: 'saber',
    n: 'Saber',
    cor: '#45c255',
    x: 'Situações de aprendizado: lembrar de algo, aprender um novo tema ou realizar estudos.',
  },
  {
    k: 'social',
    n: 'Social',
    cor: '#e0c24a',
    x: 'Situações sociais: convencer alguém, influenciar emoções alheias ou manipular como lhe enxergam.',
  },
];

export const ACOES: readonly (readonly [nome: string, texto: string])[] = [
  [
    'Acalmar (4PA)',
    'sob "Pavor", teste de Emocional pra se acalmar; sem a mazela, teste de Social pra acalmar aliados.',
  ],
  ['Acelerar (4PA)', 'dobra sua Velocidade até o fim do próximo turno.'],
  ['Ajudar (1PA)', '+1 num dado de um aliado (fora do turno, após a rolagem; acumulável).'],
  [
    'Analisar (2PA)',
    'teste de Duelo (dif. pelo Nível de Ameaça); sucesso deixa o alvo "Analisado" (depois vira 1 Falha Reg. em Sucesso Reg. contra ele).',
  ],
  ['Atacar (2PA)', 'realiza um Teste de Combate pra ferir um alvo.'],
  [
    'Ataque Conjunto (2PA+4PA)',
    'cada um gasta 2PA pra preparar; na rodada seguinte, 4PA pra executar. +1 nos dados por preparador; somam a Dor ao zerar a Proteção.',
  ],
  ['Comandar (1PA)', 'manda sua Companhia fazer um Teste ou Ação de até 2PA.'],
  [
    'Distrair (2PA)',
    'disputa de Social (dif. pelo Nível de Ameaça); vencendo, testes do alvo contra você ficam Reduzidos e contra outros Aumentados.',
  ],
  [
    'Encurtar Distância (3PA)',
    'disputa de Esforço; vencendo, empurra o alvo pra Casa vazia mais à frente da fileira dele.',
  ],
  [
    'Escapar (2 ou 5PA)',
    'Teste Complexo pra fugir, com sucessos iguais ao maior Nível de Ameaça, mais o número delas se for mais de uma; com 5PA pode dobrar os sucessos.',
  ],
  [
    'Esconder (2PA)',
    'teste de Engenhosidade; escondido não pode ser alvo. Agir revela; achar exige Rastro.',
  ],
  [
    'Esquivar (2PA)',
    'teste de Reflexos (dif. pelo Nível da Ameaça); sucesso evita o dano. Fora do turno.',
  ],
  [
    'Fabricar (5PA)',
    'teste de Engenhosidade (momento tranquilo); gasta Recursos pra criar item/Modificação: consumível custa os usos dele; durável Leve 4, Médio 6, Pesado 10. Exige Kit de Ferramentas.',
  ],
  ['Mirar (5PA)', 'Teste de Combate dobrando os sucessos, mas com Dificuldade Aumentada.'],
  ['Mover (2PA)', 'move Casas = Velocidade. Deitar/levantar conta; remove "No Chão" (sem mover).'],
  ['Pegar (2PA)', 'guarda/saca um Equipamento (Carregado↔Guardado) ou troca com adjacente.'],
  [
    'Preparar (3PA)',
    'deixa uma ação pronta por um gatilho; ao disparar, gasta 1PA. Perde-se se não ocorrer até o próximo turno.',
  ],
  ['Vasculhar (3PA)', 'teste de Rastro; sucesso acha 1d4 Recursos. 1×/Cena por Jogador.'],
];

/** Os Fardos são permanentes: 1d6. */
export const FARDOS: readonly Marca[] = [
  {
    k: 'colapso',
    n: 'Colapso',
    x: 'Teste de Esforço. Se falhar, a Persona morre imediatamente.',
  },
  {
    k: 'deterioracao',
    n: 'Deterioração',
    x: 'Quem Narra escolhe um Atributo: ele perde 1d4 para sempre, e o máximo dele cai o mesmo tanto.',
  },
  {
    k: 'fraqueza',
    n: 'Fraqueza',
    x: 'Ataques bem-sucedidos causam um dado adicional de dano na Persona.',
  },
  {
    k: 'guilhotina',
    n: 'Guilhotina',
    x: 'Perde um braço ou perna (inclusive Próteses). Role 1d4: 1 Braço Esq., 2 Braço Dir., 3 Perna Esq., 4 Perna Dir. (role de novo se não tiver a região).',
  },
  {
    k: 'reducao',
    n: 'Redução',
    x: 'Limite máximo de Estresse reduzido em 1 ponto.',
  },
  {
    k: 'temor',
    n: 'Temor',
    x: 'Toda perda de Coragem é em dobro.',
  },
];

export const MAZELAS: readonly Marca[] = [
  {
    k: 'carnefraca',
    n: 'Carne Fraca',
    x: 'Na próxima vez que sofrer dano, dobra o valor. Remove: automático após sofrer dano.',
  },
  {
    k: 'ferida',
    n: 'Ferida',
    x: 'Ao fim de cada turno/Cena, sofre 3 PE por Ferida acumulada (empilha). Remove: Kit de Primeiros Socorros (2PA).',
  },
  {
    k: 'fome',
    n: 'Fome',
    x: 'Recupera só metade do Estresse, exceto por alimentos. Remove: comer um alimento.',
  },
  {
    k: 'juramorte',
    n: 'Jura de Morte',
    x: 'Combate contra você fica mais fácil; inimigos são obrigados a te atacar. Remove: Escapar/Esconder com sucesso, ou derrotar o responsável.',
  },
  {
    k: 'lentidao',
    n: 'Lentidão',
    x: 'Velocidade pela metade (mín 1); Escapar/Esquivar mais difíceis. Remove: após Cena de Descanso.',
  },
  {
    k: 'nausea',
    n: 'Náusea',
    x: 'Testes físicos e de Combate mais difíceis; não gasta PA fora do turno. Remove: Esforço (2PA) ou Kit de Primeiros Socorros.',
  },
  {
    k: 'nochao',
    n: 'No Chão',
    x: 'Combate contra você mais fácil; seus Testes de Combate mais difíceis. Remove: Mover (2PA).',
  },
  {
    k: 'noescuro',
    n: 'No Escuro',
    x: 'Todos os testes mais difíceis e ganha "Pavor". Remove: acender uma Fonte de Luz.',
  },
  {
    k: 'pavor',
    n: 'Pavor',
    x: '−3 PA; testes contra a origem do Pavor mais difíceis. Remove: Acalmar com sucesso.',
  },
  {
    k: 'pegandofogo',
    n: 'Pegando Fogo',
    x: '2 PE ao adquirir + ganha "Ferida"; mais 2 PE ao fim de cada turno. Remove: 2PA pra apagar as chamas.',
  },
  {
    k: 'semfolego',
    n: 'Sem Fôlego',
    x: 'Custo de todas as ações +1 PA; não pode se mover. Remove: Esforço (2PA) com sucesso.',
  },
  {
    k: 'semreacao',
    n: 'Sem Reação',
    x: 'Proteção zerada; não gasta PA no próximo turno e falha testes que faria. Remove: ao fim do próximo turno.',
  },
];

/** A Persona que não tem o corpo todo escolhe uma destas. */
export const MENOS_REGIOES: readonly Habilidade[] = [
  [
    'Adaptação (1PA)',
    'reduz a dificuldade de um Teste de Combate ou Conhecimento que use seu corpo (Coesão Narrativa).',
  ],
  [
    'Cálculo Defensivo (Passivo)',
    '+1 de Proteção máxima para cada região abaixo de 5 que você não possua.',
  ],
  [
    'Outra Vez (Passivo)',
    'pode arriscar a mesma região várias vezes em Testes de Combate (máx. 5 arriscadas no total).',
  ],
  [
    'Amparo (Passivo)',
    'um dos seus equipamentos vira uma região do corpo: não ocupa espaço, pode ser arriscado e sofre Estresse até o limite dele, quando é destruído.',
  ],
];
export const PROTESE =
  'Aguenta 5 de Estresse, e ele só sai com Kit de Ferramentas ou habilidade. É destruída após 3 Falhas Extremas (o Kit reduz as falhas). Aceita 1 Modificação.';
