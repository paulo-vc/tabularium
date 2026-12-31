import type { Chave } from './tipos';

export const SURTOS: readonly (readonly [string, string])[] = [
  ['Branco', 'Não lembra de nada desde a última vez em que esteve em segurança.'],
  ['Corpo que falha', 'Cegueira, surdez ou um membro que não responde, sem causa física.'],
  ['Violência', 'Ataca quem estiver perto, amigo ou não.'],
  ['Paranoia', 'Tem certeza de que estão todos contra você.'],
  ['Pessoa trocada', 'Confunde alguém presente com uma pessoa importante da sua história.'],
  ['Desmaio', 'Cai no lugar.'],
  ['Fuga', 'Corre para longe por qualquer meio, mesmo deixando gente para trás.'],
  ['Choro ou riso', 'Não consegue parar, nem fazer outra coisa.'],
  ['Fobia', 'Ganha um medo novo e vê a causa dele por perto.'],
  ['Mania', 'Ganha uma compulsão nova e tenta cumpri-la agora.'],
];

export const FOBIAS = [
  'Acrofobia (altura)',
  'Agorafobia (lugares abertos)',
  'Aicmofobia (objetos afiados)',
  'Aquafobia (água)',
  'Aracnofobia (aranhas)',
  'Autofobia (ficar só)',
  'Bibliofobia (livros)',
  'Catoptrofobia (espelhos)',
  'Claustrofobia (lugares fechados)',
  'Coulrofobia (palhaços)',
  'Entomofobia (insetos)',
  'Escopofobia (ser observado)',
  'Gefirofobia (pontes)',
  'Hematofobia (sangue)',
  'Iatrofobia (médicos)',
  'Ictiofobia (peixes)',
  'Necrofobia (mortos)',
  'Nictofobia (noite)',
  'Ofidiofobia (cobras)',
  'Pirofobia (fogo)',
  'Submecanofobia (coisas submersas)',
  'Talassofobia (mar)',
  'Tafofobia (ser enterrado vivo)',
  'Xilofobia (florestas)',
];

export const MANIAS = [
  'Ablutomania (lavar-se)',
  'Aritmomania (contar tudo)',
  'Bibliomania (juntar livros)',
  'Cleptomania (furtar)',
  'Dipsomania (beber)',
  'Dromomania (ir embora)',
  'Grafomania (escrever sem parar)',
  'Hipnomania (dormir)',
  'Mitomania (mentir)',
  'Monomania (uma ideia só)',
  'Nictomania (ficar no escuro)',
  'Onomatomania (repetir uma palavra)',
  'Piromania (pôr fogo)',
  'Taxomania (arrumar as coisas)',
  'Teomania (achar-se divino)',
  'Trilofilia (guardar pares de três)',
].slice(0, 15);

export const TALENTOS: readonly (readonly [string, string])[] = [
  ['Olho vivo', 'Dado de bônus para notar perigo e coisas escondidas.'],
  ['Mira firme', 'Atirar em alvo no meio da briga não dá penalidade.'],
  ['Mão ligeira', 'Saca e atira antes: +50 na DES para a ordem do turno, com arma na mão.'],
  ['Casca grossa', 'Pode gastar 10 de Sorte para ignorar até 5 de dano em uma rodada.'],
  ['Fôlego', 'Recupera o dobro de Vida com descanso.'],
  [
    'Queixo de ferro',
    'Precisa de mais dano para ficar com lesão grave: acima da metade da Vida, não a metade.',
  ],
  ['Sangue frio', 'Ignora a perda de Sanidade de cadáver, ferida e violência.'],
  ['Língua afiada', 'Dado de bônus em uma perícia social à sua escolha.'],
  ['Memória de elefante', 'Dado de bônus para lembrar de algo que já viu ou leu.'],
  ['Gambiarra', 'Constrói ou conserta em um turno algo que dure uma cena.'],
  ['Mestre dos disfarces', 'Dado de bônus em Disfarce, e imita vozes.'],
  ['Sortudo', 'Recupera mais 1d10 de Sorte no fim da sessão.'],
  ['Leitura rápida', 'Lê um tomo em um quarto do tempo.'],
  ['Sexto sentido', 'Gasta 10 de Sorte para ganhar uma pista do Guardião.'],
  ['Acrobata', 'Dado de bônus para saltar, escalar e se equilibrar.'],
  ['Lutador sujo', 'Soma +1d6 no dano desarmado.'],
];

export const ANTECEDENTES: readonly (readonly [string, string, string[]])[] = [
  [
    'desc',
    'Descrição',
    [
      'Roupa boa, sapato gasto.',
      'Cicatriz que muda de história a cada vez.',
      'Óculos sempre limpos demais.',
      'Ri baixo, como quem pede desculpa.',
    ],
  ],
  [
    'ide',
    'Ideologia e crenças',
    [
      'Todo mistério tem uma causa. Falta procurar.',
      'Deus existe e anda ocupado.',
      'Dívida se paga, até com os mortos.',
      'A ciência só não chegou lá ainda.',
    ],
  ],
  [
    'pes',
    'Pessoas importantes',
    [
      'Uma irmã que parou de escrever em março.',
      'O professor que emprestou o livro.',
      'Um filho que não sabe disso.',
      'A amiga que morreu no meu lugar.',
    ],
  ],
  [
    'loc',
    'Locais importantes',
    [
      'A varanda onde tudo parecia possível.',
      'Uma estação de trem fechada.',
      'O quarto que nunca reabri.',
      'A biblioteca do bairro, terceira mesa.',
    ],
  ],
  [
    'per',
    'Pertences queridos',
    [
      'Um relógio parado na hora certa.',
      'Uma fotografia cortada ao meio.',
      'A chave de uma casa demolida.',
      'Uma carta nunca aberta.',
    ],
  ],
  [
    'tra',
    'Traços',
    [
      'Não deixa pergunta sem resposta.',
      'Conta as saídas ao entrar.',
      'Empresta dinheiro que não tem.',
      'Fala com os cães antes de falar com os donos.',
    ],
  ],
  ['fer', 'Ferimentos e cicatrizes', []],
  ['enc', 'Encontros com o estranho', []],
];

/** O nome da faixa, o dinheiro na mão, os bens e o gasto por dia. */
export const faixaDeCredito = (credito: number): [string, number, number, number] =>
  credito <= 0
    ? ['Sem um tostão', 0.5, 0, 0.5]
    : credito < 10
      ? ['Pobre', credito, credito * 10, 2]
      : credito < 50
        ? ['Mediano', credito * 2, credito * 50, 10]
        : credito < 90
          ? ['Rico', credito * 5, credito * 500, 50]
          : credito < 99
            ? ['Muito rico', credito * 20, credito * 2000, 250]
            : ['Super-rico', 50000, 5000000, 5000];

export const REGRAS: readonly (readonly [string, string])[] = [
  [
    'Teste',
    'Role 1d100 e tente tirar igual ou menos que a perícia. Até metade do valor é sucesso bom (o livro chama de difícil), e até um quinto é extremo. 01 é crítico. 100 é desastre, e 96 ou mais também é se a perícia for menor que 50.',
  ],
  [
    'Dado de bônus e de penalidade',
    'Role uma dezena a mais. Com bônus fica a melhor, com penalidade a pior.',
  ],
  [
    'Forçar',
    'Falhou? Explique o que faz de diferente e tente de novo. Se falhar outra vez, o Guardião cobra caro. Não vale em combate nem em Sanidade.',
  ],
  [
    'Sorte',
    'Regra opcional: gaste pontos de Sorte para baixar o resultado, um por um. Não vale para Sorte, dano, Sanidade nem teste forçado, e a perícia não ganha marca.',
  ],
  [
    'Marca de evolução',
    'Teve sucesso na perícia? Ela ganha uma marca. No fim da sessão, role 1d100: tirando mais que a perícia, ou acima de 95, ela sobe 1d10.',
  ],
  [
    'Sanidade',
    'Falhar no teste custa mais que passar. Perder 5 ou mais de uma vez pede um teste de INT: passar quer dizer que você entendeu, e vem a insanidade temporária. Perder um quinto da Sanidade no mesmo dia traz a indefinida.',
  ],
  ['Mythos', 'Cada ponto de Mythos de Cthulhu tira um do máximo de Sanidade, que é 99.'],
  [
    'Lesão grave',
    'Um golpe que tire metade da Vida máxima ou mais. Você cai e testa CON para não desmaiar. Chegar a 0 com lesão grave é estar morrendo.',
  ],
  [
    'Cura',
    'Primeiros Socorros devolve 1 PV e estabiliza por um tempo. Medicina devolve 1d3. Sem lesão grave, volta 1 PV por dia.',
  ],
  [
    'Combate',
    'Age quem tem mais DES. Atacado, você esquiva ou revida, e vence o maior nível de sucesso. No empate, a esquiva se salva, mas o revide perde para quem atacou.',
  ],
  ['Dano extremo', 'Extremo de perto causa o dano máximo. Arma que perfura soma mais uma rolagem.'],
  ['Defeito', 'Tirou o número de defeito da arma ou mais? Ela trava.'],
];

export const SOBRE_CARACTERISTICAS: Record<Chave, readonly [string, string, string]> = {
  for: [
    'Quanto você levanta, empurra e segura.',
    'Arrombar, agarrar, carregar alguém, segurar a porta.',
    'Junto com TAM, dá o dano extra e o corpo.',
  ],
  con: [
    'Saúde, fôlego e resistência.',
    'Aguentar veneno, doença, frio e ficar de pé depois de um golpe feio.',
    'Junto com TAM, dá a Vida.',
  ],
  tam: [
    'Altura e peso juntos.',
    'Alcançar, bloquear a passagem, caber (ou não) no buraco.',
    'Entra na Vida, no dano extra, no corpo e no movimento.',
  ],
  des: [
    'Agilidade, reflexo e mão firme.',
    'Equilibrar, pegar no ar, agir antes.',
    'Define a ordem do combate, e metade dela é a sua Esquiva inicial.',
  ],
  apa: [
    'Presença e simpatia. No livro o nome é Aparência.',
    'A primeira impressão, ser escutado, ser lembrado.',
    'Entra nos pontos de algumas ocupações.',
  ],
  edu: [
    'O que você estudou e o que a vida ensinou.',
    'Lembrar um fato, reconhecer uma língua, saber como algo funciona.',
    'Dá os pontos de ocupação e a base da sua língua.',
  ],
  int: [
    'Raciocínio, memória e ligação entre pistas.',
    'Ter a ideia que falta. Também diz se você entendeu o horror que viu.',
    'Dá os pontos de interesse pessoal.',
  ],
  pod: [
    'Força de vontade e sensibilidade ao estranho.',
    'Resistir a feitiço, controle e medo.',
    'Dá a Sanidade inicial, a Magia e entra na Sorte.',
  ],
};
