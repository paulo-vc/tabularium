/* Criaturas do Mysterium, do Fernando, adaptadas das fichas de bestiário dele. */
import { arte } from './arte';
import { K } from './prontos';
import type { C } from './tipos';
const ENTROPICO = arte('entropico');
const XHALVRAK = arte('xhalvrak');
const VAMPIRO = arte('vampiro');
const ANDARILHO = arte('andarilho');
const NOTURNO = arte('noturno');
const VASO = arte('vaso');
const KARAKAL = arte('karakal');
export const CRY: C[] = [
  K({
    nome: 'Entrópico',
    img: [ENTROPICO, 432, 900],
    cat: 'Criatura',
    ele: 'Entropia',
    gr: 1,
    nv: 1,
    resumo: 'Você já fez isso antes. E falhou do mesmo jeito.',
    desc: 'Um corpo escuro e seco, de boca sempre aberta. Aparece mais de uma vez no mesmo lugar, repetindo o mesmo passo.',
    at: [8, 4, 6],
    per: { luta: 6, vig: 8, perc: 6 },
    pv: 20,
    est: ['Vai em quem *falhou* em um teste por último. Se ninguém falhou, vai no mais perto.'],
    ac: [['Garra Sombria', 'luta', 'Dano *RA+2*, corte.', 'c']],
    hab: [
      [
        'Repetição Forçada',
        'Quando acerta, a pessoa testa *Disciplina* (DT 7). Se falhar, no próximo turno ela *repete a mesma ação*, mesmo que seja ruim.',
      ],
      [
        'Desgaste',
        'Quem repete a ação da rodada anterior, forçado ou não, leva *+2* de dano dele até o próximo turno.',
        'Passiva',
      ],
      [
        'De Novo',
        '*Uma vez por cena*, quando sofre dano, ele volta um instante no tempo: o ataque é *rolado outra vez*, e vale o segundo resultado.',
        'Reação',
      ],
    ],
    enn: 'Ponto fraco',
    en: '*Despertador, alarme ou celular tocando*. O barulho quebra o ciclo, e ele perde a próxima ação.',
    hist: '',
    sec: ['', ''],
  }),
  K({
    nome: "Xhal'Vrak",
    img: [XHALVRAK, 383, 900],
    cat: 'Criatura',
    ele: 'Parallax',
    gr: 1,
    nv: 1,
    resumo: 'Ele não está no lugar errado. O lugar é que não suporta ele.',
    desc: 'Alto, cinza, com a cabeça mole como um chapéu sobre os dentes. Ele não anda: some e já está em outro ponto, com pedaços fora do lugar.',
    at: [8, 6, 8],
    per: { acro: 8, luta: 6, furt: 6 },
    pv: 20,
    est: ['Rola o *Deslocamento* e ataca quem estiver ao lado de onde ele apareceu.'],
    ac: [
      [
        'Garra Desalinhada',
        'luta',
        'Dano *RA+1*. A pessoa faz o próximo teste com um passo a menos.',
        'c',
      ],
    ],
    hab: [
      [
        'Deslocamento Instável',
        'No começo do turno, role [4]:\n- *1.* Some e aparece atrás de alguém.\n- *2.* Troca de lugar com a pessoa mais perto.\n- *3.* Anda normalmente.\n- *4.* Trava no lugar. Quem ataca ele faz o teste com um passo a menos.',
      ],
      [
        'Erro de Colisão',
        'Quando um ataque *erra* ele, role [4]:\n- *1.* Acerta outra pessoa perto dele.\n- *2.* Quem atacou leva metade do dano.\n- *3.* O golpe some, e a arma aparece em outro canto da sala.\n- *4.* Nada acontece.',
        'Passiva',
      ],
      [
        'Lugar Errado',
        '*Uma vez por cena*, troca dois pontos do cenário. A porta agora leva para a janela, e a escada que sobe desce. Dura até o fim da cena.',
        'Ação',
      ],
    ],
    enn: 'Ponto fraco',
    en: '*Corda, fita ou algema*. Preso a algo fixo, ele não se desloca, e o Erro de Colisão não acontece.',
    hist: '',
    sec: ['', ''],
  }),
  K({
    nome: 'Vampiro de Fogo',
    img: [VAMPIRO, 523, 900],
    cat: 'Criatura',
    ele: 'Catáclise',
    el2: 'Hemogeia',
    gr: 1,
    nv: 2,
    resumo: 'O fogo dele não aquece. Ele reorganiza.',
    desc: 'De longe, parece um vaga-lume forte demais. De perto, é carne aberta em volta de uma brasa, com chamas de cor que não existe.',
    at: [6, 6, 8],
    per: { acro: 10, luta: 6, disc: 6 },
    pv: 14,
    est: ['Anda em *enxame*, de três ou mais. Procura quem está com o coração acelerado.'],
    ac: [
      [
        'Toque Incendiário',
        'luta',
        'Dano *RA+1*, fogo. A queimadura *não deixa recuperar PV* até ser tratada.',
        'c',
      ],
      [
        'Ignição de Pensamento',
        'disc',
        'Em alcance curto, contra a *Disciplina* da pessoa. Se vencer, o jogador tem *cinco segundos reais* para dizer a próxima ação. Se não disser, perde o turno.',
        'g',
      ],
    ],
    hab: [
      [
        'Combustão Cromática',
        'No começo de cada rodada, cada pessoa perto escolhe: *olhar* e perder 1 PD, ou *desviar* e atacar com um passo a menos.',
        'Passiva',
      ],
      [
        'Propagação Ígnea',
        'Com 0 PV, estoura em brasa. Quem está perto perde [4] PV, e o que queima *pega fogo*.',
        'Passiva',
      ],
    ],
    enn: 'Ponto fraco',
    en: '*Falta de ar*. Fechado em algo com tampa, como panela, cofre ou geladeira, ele se apaga de vez no fim da rodada. Prender pede *Luta* ou *Acrobacia* (DT 9). Extintor só tira a próxima ação, e água não faz nada.',
    hist: '',
    sec: ['', ''],
  }),
  K({
    nome: 'Andarilho de Ithaqua',
    img: [ANDARILHO, 455, 1000],
    cat: 'Criatura',
    ele: 'Talasso',
    el2: 'Hemogeia',
    gr: 1,
    nv: 2,
    resumo: 'O frio não mata na hora. Primeiro ele desacelera tudo dentro de você.',
    desc: 'Era gente, e o vento branco entrou nela. A pele virou gelo sujo, e dá para ver o sangue parado por baixo.',
    at: [8, 4, 6],
    per: { luta: 6, vig: 8, perc: 8 },
    pv: 25,
    est: [
      'Anda devagar até a maior *fonte de calor*. Pode ser uma fogueira, um motor ou alguém com medo.',
    ],
    ac: [
      [
        'Toque da Geada',
        'luta',
        'Dano *RA+1*, frio. A pessoa testa *Vigor* (DT 7) ou fica *lenta* por uma rodada.',
        'c',
      ],
    ],
    hab: [
      [
        'Ancoragem Gélida',
        '*Uma vez por rodada*, o gelo sobe e prende os pés de alguém perto. Sair gasta uma ação e pede *Atletismo* (DT 9).',
        'Ação livre',
      ],
      [
        'Sifão de Calor',
        'Contra quem está *preso ou lento*, ele recupera metade do dano que causar.',
        'Passiva',
      ],
      [
        'Vento Cortante',
        'Quando alguém *corre* perto dele, ele avança junto, sem gastar ação.',
        'Reação',
      ],
      [
        'Coração Alheio',
        'Ouve o sangue dos vivos. Escuro e esconderijo não funcionam contra ele.',
        'Passiva',
      ],
    ],
    enn: 'Ponto fraco',
    en: '*Calor*. Fogo causa mais [6] de dano e solta quem está preso no gelo.',
    hist: '',
    sec: ['', ''],
  }),
  K({
    nome: 'Noturno',
    img: [NOTURNO, 674, 900],
    cat: 'Criatura',
    ele: 'Entropia',
    gr: 2,
    nv: 4,
    resumo: 'Você não ouviu ele chegar. Só percebeu quando já estava no ar.',
    desc: 'Preto, liso, com chifres, asas e cauda. No lugar do rosto não tem nada. Ele não faz som nenhum, nem quando ataca.',
    at: [10, 6, 8],
    per: { acro: 8, furt: 10, luta: 8, perc: 6 },
    pv: 40,
    est: [
      'Escolhe quem está *mais longe* do grupo',
      'Agarra e começa a *subir*',
      'Sobe mais a cada rodada, até *sumir com a pessoa*',
    ],
    ac: [
      ['Investida Aérea', 'luta', 'Dano *RA+2*. Se acertar, *agarra* sem gastar ação.', 'c'],
      [
        'Rapto',
        '',
        'Com alguém agarrado, sobe *uma altura por rodada*, sem gastar a ação:\n- *1ª rodada, Baixo.* A queda causa [6].\n- *2ª, Médio.* A queda causa [6][6]. De perto, ninguém mais alcança.\n- *3ª, Alto.* A queda causa [6][6][6].\n- *4ª, Sumiu.* Os dois desaparecem. A pessoa vira a próxima cena.',
        'g',
      ],
    ],
    hab: [
      [
        'Puxar para Baixo',
        'Cada ataque que *acerta* faz ele descer uma altura. No chão, ele larga a pessoa. Quem está preso pode gastar a ação para se soltar, com *Luta* ou *Acrobacia* contra a Luta dele, mas *cai de onde estiver*.',
        'Passiva',
      ],
      [
        'Desaparecimento',
        'Se *ninguém está olhando* para ele no fim da rodada, fica invisível até atacar.',
        'Passiva',
      ],
      [
        'Silêncio Absoluto',
        'Perto dele, nada faz som. Grito, tiro e pedido de ajuda *não são ouvidos*.',
        'Passiva',
      ],
      [
        'Erosão de Presença',
        '*Uma vez por cena*, quem acerta ele testa *Disciplina* (DT 9). Se falhar, não consegue enxergar o Noturno por uma rodada.',
        'Reação',
      ],
    ],
    enn: 'Ponto fraco',
    en: '*Luz forte na cara*. Lanterna, farol ou flash: ele desce *duas alturas*, e não sobe na próxima rodada.',
    hist: 'Quem ele leva quase nunca volta. Quando volta, está *longe demais* de onde sumiu, e não sabe dizer quanto tempo passou.',
    sec: ['', ''],
  }),
  K({
    nome: 'Tcho-Tcho',
    img: [VASO, 580, 1000],
    cat: 'Criatura',
    ele: 'Hemogeia',
    gr: 2,
    nv: 4,
    resumo: 'A carne para. O sangue continua.',
    desc: 'Quase gente, mas largo demais, sem pele, com a testa baixa e as veias pulando fora do corpo. O peito não respira. Quem bate ali dentro é outra coisa.',
    at: [10, 6, 8],
    per: { atle: 8, luta: 8, vig: 10, perc: 6 },
    pv: 45,
    est: [
      'Vai em quem está *sangrando*, e se fere por vontade própria para bater mais forte. Com dois ou mais inimigos perto, usa o *Pulso Violento*.',
    ],
    ac: [
      [
        'Transfusão Violenta',
        'luta',
        'Dano *RA+3*, *ignora armadura*. Ele recupera metade do que causar, ou passa essa cura para outro Tcho-Tcho perto.',
        'c',
      ],
      [
        'Vínculo Isquêmico',
        'vig',
        '*4 PV.* Contra o *Vigor* de alguém em alcance curto. Se vencer, os batimentos se juntam por duas rodadas: a pessoa sofre *metade* de todo dano que ele sofrer.',
        'g',
      ],
      [
        'Hemorragia Forçada',
        'vig',
        '*3 PV.* Contra o *Vigor* de alguém em alcance curto. Se vencer, a pessoa perde [6] PV e leva *+2* de todo dano por duas rodadas.',
        'g',
      ],
      [
        'Pulso Violento',
        '',
        '*4 PV.* O sangue explode em volta. Todos perto perdem [6] PV, ou metade com *Acrobacia* (DT 9). Ele recupera *2 PV* por pessoa atingida.',
        'g',
      ],
    ],
    hab: [
      [
        'Sangue Ácido',
        'Quem fere ele *de perto* perde [4] PV, ou nada com *Acrobacia* (DT 7). Fica uma *poça* no chão, e quem pisa nela perde 2 PV.',
        'Reação',
      ],
      [
        'Rituais de Sangue',
        'Paga os rituais com o *próprio PV*, sem testar Ocultismo. Nunca gasta o último.',
        'Passiva',
      ],
      [
        'Sacrifício',
        'Antes de atacar, perde *2, 4 ou 8 PV* para causar mais [4], [6] ou [8] de dano.',
        'Ação livre',
      ],
      [
        'Mesmo Sangue',
        'Todos os Tcho-Tcho são *um corpo só*. O que um vê, os outros sabem.',
        'Passiva',
      ],
      ['O Sangue Não Para', 'Com 0 PV, ele cai. Em [4] rodadas, levanta com *15 PV*.', 'Passiva'],
    ],
    enn: 'Exorcismo',
    en: '*Parar o sangue*. Caído, com o corpo *dentro da água* por uma rodada inteira, ele não levanta mais. Vivo e encharcado, não se cura nem faz ritual por uma rodada.',
    hist: 'Eram *hominídeos*, uma espécie que acabou muito antes de existir gente como a gente. Um bando ficou preso numa caverna, morrendo de fome, e bebeu de uma *veia que pulsava na pedra*. Todos deviam ter morrido. O sangue continuou andando.\nNão têm fala, nome nem vontade. *Tcho-Tcho* é o barulho que se ouve antes de eles chegarem: o sangue batendo, alto o bastante para atravessar a parede.',
    sec: [
      'Pistas',
      '*Medicina 8.* O osso é de uma espécie extinta. O sangue é de hoje.\n*Percepção 8.* Dois deles, longe um do outro, batem no mesmo ritmo.\n*Pesquisa 8.* Na pintura da caverna, eles caçam em todo lugar, menos *perto do rio*.',
    ],
  }),
  K({
    nome: 'Minion of Karakal',
    img: [KARAKAL, 868, 900],
    cat: 'Criatura',
    ele: 'Vetor',
    el2: 'Catáclise',
    gr: 2,
    nv: 4,
    resumo: 'Ele não atravessa o espaço. Ele percorre circuitos invisíveis.',
    desc: 'Uma esfera de nuvem e rocha, com relâmpago vermelho correndo por dentro. As pernas são raios que somem e voltam. Perto dele, o ar cheira a ozônio.',
    at: [8, 6, 8],
    per: { acro: 10, luta: 8, tec: 8, perc: 8 },
    pv: 30,
    pd: 20,
    est: [
      'Guarda um lugar ou um ritual. Vai em quem estiver com *mais aparelho ligado* e salta para longe de quem chega perto.',
    ],
    ac: [
      [
        'Chicote de Descarga',
        'luta',
        'Alcance curto, dano *RA+3*. A pessoa testa *Vigor* (DT 9) ou larga *tudo que tem de metal* nas mãos.',
        'c',
      ],
      [
        'Pulso de Sobrecarga',
        '',
        '*4 PD.* Todos perto perdem [6] PV, ou metade com *Acrobacia* (DT 9). Quem está *molhado* perde o *dobro*. Lanterna, rádio e celular *apagam* até o fim da cena.',
        'g',
      ],
      [
        'Ruptura Cromática',
        '',
        '*5 PD.* Ele muda de cor sem parar. Quem está perto testa *Disciplina* (DT 9). Se falhar, tem um passo a menos em ataque e *Percepção* por 2 rodadas.',
        'g',
      ],
    ],
    hab: [
      [
        'Salto Vetorial',
        '*Uma vez por rodada*, some em um clarão e aparece em qualquer ponto que veja. Passa por grade e fresta, e ninguém reage a isso.',
        'Ação livre',
      ],
      [
        'Corpo de Raio',
        'Arma comum causa *metade* do dano. Se for de *metal* e de perto, quem bateu perde 2 PV.',
        'Passiva',
      ],
      [
        'Circuito Predatório',
        'Sente aparelho ligado, fio e ritual em qualquer parte do prédio. Do lado de uma tomada ou máquina, recupera 2 PD por rodada.',
        'Passiva',
      ],
    ],
    enn: 'Ponto fraco',
    en: '*Aterramento*. Finquem no chão uma barra ou um cabo de metal (Máquinas ou Ofício, DT 8, uma ação) e chamem ele com um *aparelho ligado*. Se passar por ali, descarrega: perde [8][8] PV, não salta e leva o dano inteiro por 2 rodadas. Depois o metal *derrete*.',
    hist: 'Não tem carne, osso nem vontade. Funciona como *cão de guarda*: alguém invoca, diz o que vigiar, e ele detecta, calcula e elimina.',
    sec: [
      'Pistas',
      '*Percepção 7.* Gosto de metal na boca e cabelo arrepiado.\n*Tecnologia 8.* Os fios derreteram de dentro para fora.\n*Máquinas 8.* Tem marca de raio na sala toda, menos perto do *cano de ferro*. Ali ela desce para o chão.\n*Medicina 7.* A vítima mais queimada estava *molhada*.',
    ],
  }),
];
