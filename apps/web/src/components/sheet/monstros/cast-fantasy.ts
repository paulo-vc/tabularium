import type { Cast, Trade } from './person';

/** Quem mora na vila não some na sombra nem chama reforços. Quem conjura continua conjurando. */
export const ordinary = <T extends { name: string }>(abilities: readonly T[], level: number): T[] =>
  abilities.filter(({ name }) => name === 'Conjuração' || (level >= 1 && name !== 'Passo Sombrio'));

/** Os nomes das perícias mudam de um jogo para o outro; a gente é a mesma. */
export interface FantasySkills {
  /** Convencer. */
  charm: string;
  /** Mexer em bolso e fechadura. */
  thief: string;
  /** Fazer coisas com a mão. */
  craft: string;
  /** Saber da cidade e do passado. */
  lore: string;
  perform: string;
}

/** Gente de um mundo de fantasia, para D&D e Pathfinder. */
export const fantasyCast = (skill: FantasySkills): Cast => {
  const trades: Trade[] = [
    {
      id: 'taverneiro',
      name: 'Taverna',
      role: 'equilibrado',
      strength: 0,
      names: ['Marta', 'Berto', 'Nalda', 'Ubaldo'],
      gives: [skill.charm, 'Intimidação'],
      stories: [
        'Comprou a taverna com o pagamento de um único serviço, e nunca contou qual.',
        'Todo mundo deve para a casa. A lista fica num livro que ninguém pode ver.',
      ],
    },
    {
      id: 'curandeiro',
      name: 'Cura',
      role: 'conjurador',
      strength: 0,
      names: ['Irmã Oda', 'Teobaldo', 'Mãe Zilá', 'Frei Anselmo'],
      gives: ['Medicina', 'Religião'],
      stories: [
        'Cuidou dos dois lados na mesma guerra, e os dois lhe fecharam a porta.',
        'Cobra só de quem pode pagar. Os outros pagam com favores, e os favores se acumulam.',
      ],
    },
    {
      id: 'ferreiro',
      name: 'Forja',
      role: 'bruto',
      strength: 0,
      names: ['Grumilda', 'Osvar', 'Tulha', 'Baldo'],
      gives: [skill.craft, 'Atletismo'],
      stories: [
        'Forjou a espada do tirano. Passou a vida forjando a que vai quebrá-la.',
        'Reconhece toda lâmina que fez, e sabe de quem ela saiu.',
      ],
    },
    {
      id: 'mateiro',
      name: 'Guia da mata',
      glyph: 'besta',
      role: 'atirador',
      strength: 1,
      names: ['Iara', 'Corvo', 'Salvia', 'Tomé'],
      gives: ['Sobrevivência', 'Natureza', 'Percepção'],
      stories: [
        'Já atravessou o pântano sete vezes. Em duas, voltou sem a companhia.',
        'Conversa com um corvo velho e às vezes muda de rota por causa dele.',
      ],
    },
    {
      id: 'ladino',
      name: 'Mão leve',
      role: 'furtivo',
      strength: 1,
      names: ['Pio', 'Miúda', 'Gato', 'Seda'],
      gives: [skill.thief, 'Furtividade', 'Enganação'],
      stories: [
        'Roubou o selo do duque e não consegue vender: vale demais.',
        'Tem um irmão gêmeo na guarda. Os dois juram que não.',
      ],
    },
    {
      id: 'escriba',
      name: 'Escriba',
      glyph: 'bruxa',
      role: 'conjurador',
      strength: 0,
      names: ['Mestre Ilídio', 'Prudência', 'Celso', 'Doutora Vena'],
      gives: ['Arcanismo', skill.lore],
      stories: [
        'Copia livros proibidos com um erro por página, sempre de propósito.',
        'Achou o próprio nome num registro de trezentos anos atrás.',
      ],
    },
    {
      id: 'bardo',
      name: 'Artista de estrada',
      role: 'equilibrado',
      strength: 0,
      names: ['Lira', 'Fausto', 'Bela', 'Zéfiro'],
      gives: [skill.perform, 'Enganação'],
      stories: [
        'Canta uma balada sobre o grupo. Metade é mentira, e é a metade que o povo decora.',
        'A trupe se desfez numa noite só. Só um deles fala disso.',
      ],
    },
    {
      id: 'guarda',
      name: 'Guarda',
      role: 'tanque',
      strength: 1,
      names: ['Sargento Dora', 'Cabo Nuno', 'Ulda', 'Rogério'],
      gives: ['Percepção', 'Intimidação', 'Atletismo'],
      stories: [
        'Falta um mês para a aposentadoria. Falta um mês há quatro anos.',
        'Deixou alguém fugir uma vez, e a pessoa manda uma carta todo inverno.',
      ],
    },
    {
      id: 'nobre',
      name: 'Nobreza falida',
      glyph: 'cartola',
      role: 'equilibrado',
      strength: 0,
      names: ['Dom Altair', 'Lady Virna', 'Barão Quim', 'Condessa Ofélia'],
      gives: [skill.charm, skill.lore],
      stories: [
        'Vendeu os quadros e pendurou as molduras. Ninguém comentou ainda.',
        'Prometeu a mesma mina a três pessoas, e as três chegam na semana que vem.',
      ],
    },
    {
      id: 'mercenario',
      name: 'Companhia mercenária',
      glyph: 'espadas',
      role: 'chefe',
      strength: 2,
      names: ['Brida', 'Capitão Horta', 'Vasca', 'Anselma'],
      gives: ['Intimidação', 'Atletismo', 'Percepção'],
      stories: [
        'Nunca quebrou um contrato. Já leu alguns com muita criatividade.',
        'A companhia tinha quarenta espadas. Os doze que sobraram não discutem ordem.',
      ],
    },
  ];
  return {
    trades,
    endings: [
      'do Vau',
      'Três Dedos',
      'da Ponte Velha',
      'Pé de Vento',
      'Sem Sombra',
      'da Colina',
      'Casca-Grossa',
      'do Sino',
      'Meia-Lua',
      'Cinza',
    ],
    manners: [
      'Fala baixo e espera você chegar mais perto.',
      'Responde tudo com um ditado, e nem sempre o ditado cabe.',
      'Ri antes de contar a piada.',
      'Nunca se senta de costas para a porta.',
      'Oferece comida antes de qualquer assunto sério.',
      'Mexe numa moeda furada enquanto pensa.',
      'Chama todo mundo de "criança", até os mais velhos.',
      'Corrige a pronúncia dos outros e pede desculpa em seguida.',
      'Olha para a boca de quem fala: ouve mal de um lado.',
      'Fecha negócio com um aperto de mão demorado demais.',
    ],
    wants: [
      'Notícias de alguém que foi para o norte e não escreveu mais.',
      'Pagar uma dívida antes da lua cheia.',
      'Que a guarda pare de fazer perguntas sobre o porão.',
      'Ver o mar uma vez antes de morrer.',
      'Um aprendiz que não fuja na primeira semana.',
      'O anel que perdeu nas ruínas. Só o anel, nada de perguntas.',
      'Sair da cidade sem que ninguém perceba.',
      'Que alguém escute a história inteira, sem interromper.',
      'Provar que o irmão é inocente.',
      'Dormir uma noite sem sonhar com a mesma porta.',
    ],
    secrets: [
      'Passa bilhetes para os inimigos do grupo. É o preço para rever um filho.',
      'Já morreu uma vez. Alguém pagou pela volta, sem deixar o nome.',
      'Tem a cabeça a prêmio noutra cidade, com outro nome.',
      'Sabe onde está o que o grupo procura e tem medo de dizer.',
      'Guarda uma carta lacrada que era para eles.',
      'Fez um pacto pequeno. O prazo acaba logo.',
      'Não sabe ler, e disfarça muito bem.',
      'Viu o rosto de quem manda no culto. Era conhecido.',
      'O dinheiro que oferece é do dono da cidade.',
      'Vai trair o grupo se tiver escolha entre eles e a família.',
    ],
    stars: [
      {
        id: 'mirna',
        name: 'Mirna do Caldeirão',
        trade: 'taverneiro',
        manner: 'Enxuga o mesmo caneco e só olha para você na última frase.',
        wants: 'Que o grupo descubra quem anda envenenando os barris.',
        secret: 'O veneno era para um cobrador. Errou de barril.',
        story: 'A taverna dela é o único lugar onde os dois bandos da cidade não brigam.',
      },
      {
        id: 'anselmo',
        name: 'Frei Anselmo',
        trade: 'curandeiro',
        manner: 'Reza baixinho enquanto costura, e xinga quando erra o ponto.',
        wants: 'Um remédio que só cresce no covil errado.',
        secret: 'Perdeu a fé faz dois anos. As curas continuam funcionando.',
        story: 'Atende de portas abertas, e já tirou flechas de quem depois veio queimar a capela.',
      },
      {
        id: 'grumilda',
        name: 'Grumilda Cinza',
        trade: 'ferreiro',
        manner: 'Bate na bigorna para encerrar o assunto.',
        wants: 'Um metal que caiu do céu, do outro lado do lago.',
        secret: 'As espadas da guarda quebram porque ela quer.',
        story: 'Perdeu a audição de tanto martelar e lê lábios melhor do que muito espião.',
      },
      {
        id: 'corvo',
        name: 'Corvo da Ponte Velha',
        trade: 'mateiro',
        manner: 'Para de andar no meio da frase e escuta.',
        wants: 'Achar a clareira onde deixou o irmão.',
        secret: 'O irmão está vivo e não quer ser achado.',
        story: 'Guia caravanas de graça, desde que passem pelo mesmo desvio.',
      },
      {
        id: 'miuda',
        name: 'Miúda Pé de Vento',
        trade: 'ladino',
        manner: 'Devolve a sua bolsa antes de você notar que sumiu.',
        wants: 'Entrar uma última vez na casa do duque.',
        secret: 'É filha do duque.',
        story: 'As crianças da rua obedecem a ela, e a cidade inteira fala na frente de crianças.',
      },
      {
        id: 'ilidio',
        name: 'Mestre Ilídio',
        trade: 'escriba',
        manner: 'Cita livros que ainda não foram escritos.',
        wants: 'Uma página arrancada, a 77.',
        secret: 'Foi ele quem arrancou a página. Não lembra por quê.',
        story: 'Vive na biblioteca há tanto tempo que está no inventário.',
      },
      {
        id: 'lira',
        name: 'Lira Sem Sombra',
        trade: 'bardo',
        manner: 'Conta tudo como se tivesse plateia, até o que pede segredo.',
        wants: 'Uma história nova. Paga bem, e testa se é verdade.',
        secret: 'Não tem sombra mesmo. Vendeu.',
        story: 'Cada cidade conhece uma versão diferente de como ela perdeu o dedo.',
      },
      {
        id: 'dora',
        name: 'Sargento Dora',
        trade: 'guarda',
        manner: 'Trata prisioneiro por "senhor" e nobre por "você".',
        wants: 'Prender a pessoa certa pelo menos uma vez.',
        secret: 'Sabe que o capitão está comprado e guarda as provas em casa.',
        story: 'Conhece todos os becos porque nasceu num deles.',
      },
      {
        id: 'ofelia',
        name: 'Condessa Ofélia',
        trade: 'nobre',
        manner: 'Agradece antes de você aceitar.',
        wants: 'Chegar viva ao próprio casamento, e que ele não aconteça.',
        secret: 'O noivo morreu há um mês. Alguém responde às cartas dele.',
        story: 'Assina tratados com a mão esquerda. A direita assina outras coisas.',
      },
      {
        id: 'brida',
        name: 'Brida Casca-Grossa',
        trade: 'mercenario',
        manner: 'Conta as saídas da sala antes de dizer bom dia.',
        wants: 'Um serviço limpo, o primeiro em anos.',
        secret: 'Já foi paga para matar alguém do grupo. Ainda está pensando.',
        story: 'Enterra os seus com o próprio dinheiro e lembra o nome de todos.',
      },
    ],
  };
};
