/* Como cada item é, o que ele faz na prática, e o que querem dizer as palavras das armas. */
import type { It } from './tipos';
const D = (t: string) =>
  Object.fromEntries(
    t
      .trim()
      .split('\n')
      .map((q) => {
        const i = q.indexOf('|');
        return [q.slice(0, i), q.slice(i + 1)];
      }),
  );
export const DESC: Record<string, string> =
  D(`Faca|Lâmina curta, de cozinha ou de caça. Some na manga ou na bota, e ainda serve para cortar corda, abrir lata e forçar uma janela.
Bastão|Um pedaço de madeira firme, do tamanho do braço. Ninguém estranha quem anda com um, e ele não perde o fio.
Machadinha|Cabo curto e cabeça pesada. Racha lenha, abre porta de madeira fina e voa bem quando arremessada.
Lança|Haste de dois metros com ponta de metal. Mantém o inimigo longe: quem vem para cima encontra a ponta primeiro.
Espada|Lâmina reta de um metro, para uma mão. Pede treino. Na mão de quem não sabe usar, atrapalha mais do que ajuda.
Soco inglês|Quatro anéis de metal que encaixam nos dedos. Cabe no bolso do paletó e deixa marca.
Pé de cabra|Barra de aço com a ponta curva e achatada. Feito para arrancar prego, abre porta, caixote e tampa de caixão.
Canivete|Lâmina dobrável com abridor, saca-rolha e chave de fenda. É ferramenta antes de ser arma.
Facão|Lâmina larga, de roça. Abre caminho no mato e corta galho grosso com dois golpes.
Taco com pregos|Um taco de madeira com pregos atravessados na ponta. Pesado, torto e assustador.
Machado de bombeiro|Cabo comprido, lâmina de um lado e ponta do outro. Atravessa porta, vidro e drywall.
Motosserra|Precisa de combustível, das duas mãos e de coragem. O barulho se escuta a quarteirões.
Bastão retrátil|Fechado, é um cilindro do tamanho de uma lanterna. Um movimento do pulso, e ele abre com um estalo.
Katana|Lâmina curva de um fio só, com bainha. Muita gente tem uma de enfeite. Esta corta.
Adaga|Lâmina fina de dois gumes, feita para furar. Anda na cintura ou escondida debaixo do manto.
Porrete|Galho grosso, com a ponta mais pesada. Qualquer aldeão tem um atrás da porta.
Foice|Ferramenta de colheita. A lâmina curva puxa em vez de empurrar, e quase ninguém sabe se defender disso.
Martelo de guerra|Cabeça de ferro num cabo de um metro. Amassa armadura que a espada só arranha.
Machado de batalha|Lâmina larga em meia lua, para as duas mãos. Racha escudo.
Espada longa|Lâmina comprida, de cavaleiro. Cara, bonita, e motivo para perguntarem de quem você roubou.
Mangual|Bola de ferro presa ao cabo por uma corrente. Passa por cima do escudo e se enrola na arma do outro.
Arco|Madeira flexível e corda encerada. Silencioso. Precisa de espaço e de uma flecha por tiro.
Besta|Arco montado numa coronha. Fica armada até você puxar o gatilho, mas demora para recarregar.
Funda|Uma tira de couro. Parece brinquedo de pastor, até a pedra acertar.
Revólver|Tambor de seis tiros. Simples, confiável e barulhento. Quase nunca engasga.
Pistola|Carregador de dez tiros. É a arma mais comum na mão de polícia e de bandido.
Pistola compacta|Menor do que a palma da mão. Passa numa revista malfeita.
Espingarda|Dois canos e um coice que machuca o ombro. De perto, não tem conversa.
Rifle de caça|Longo, preciso e com luneta. Feito para derrubar bicho grande de muito longe.
Fuzil de assalto|Arma de guerra. Andar com um na rua é crime e chama atenção de todo mundo.
Submetralhadora|Curta e rápida. Gasta um carregador num piscar de olhos.
Sinalizador|Tubo laranja com um só disparo. A luz vermelha clareia tudo por alguns minutos, e queima.
Spray de pimenta|Latinha do tamanho de um batom. Não machuca de verdade, só parece que sim.
Taser|Dois ganchos e um fio. A descarga trava os músculos de quem leva.
Flechas|Aljava com dez. As que não quebram dá para recolher depois da luta.
Virotes|Dez virotes curtos, com ponta de ferro.
Balas curtas|Caixa com dez. Serve em revólver e em pistola.
Balas longas|Caixa com dez, para rifle e fuzil. Difícil de comprar sem registro.
Cartuchos|Caixa com dez cartuchos de chumbo grosso.
Jaqueta de couro|Grossa, de motoqueiro. Segura raspão, mordida pequena e vento.
Colete leve|Placa fina de tecido balístico. Fica por baixo da camisa e quase não aparece.
Colete tático|Placas rígidas e bolsos por todo lado. Protege muito, pesa muito, e ninguém acha que você é civil.
Capacete|De moto, de obra ou de ciclista. Qualquer um é melhor do que nenhum.
Luvas anticorte|Fibra trançada com fio de aço, dessas de açougue.
Escudo policial|Acrílico transparente, da altura do peito. Protege quem está atrás de você também.
Máscara de gás|Filtro na frente e visor largo. Abafa a voz e embaça quando você corre.
Óculos escuros|Lente bem escura. Dificulta encontrar o seu olhar, e isso importa mais do que parece.
Gibão de couro|Couro cozido e costurado em camadas. Leve o bastante para dormir com ele.
Cota de malha|Milhares de anéis de ferro. Segura corte muito bem, e tilinta a cada passo.
Armadura de placas|Aço dos pés ao pescoço. Precisa de ajuda para vestir, e nadar com ela é impossível.
Escudo|Tábuas redondas com borda de ferro. Serve de mesa, de maca e de teto na chuva.
Elmo|Cobre a cabeça e deixa uma fresta para os olhos. Escuta-se pouco lá dentro.
Manto encerado|Lã grossa com cera. A água escorre, e à noite vira cobertor.
Bandagens|Tiras limpas de pano. Uma troca bem feita evita febre no dia seguinte.
Ervas calmantes|Folhas secas para mascar ou fazer chá. Amargas. Em poucos minutos, a mão para de tremer.
Kit de primeiros socorros|Caixa com gaze, agulha, linha, antisséptico e tesoura. Dá para três atendimentos.
Analgésico|Cartela pela metade. A lesão continua lá, você só para de sentir por um tempo.
Calmante|Tarja preta, com receita no nome de outra pessoa.
Betabloqueador|Remédio de coração. Segura a tremedeira e o disparo no peito, e por isso ajuda contra o medo.
Adrenalina|Injeção pronta, de aplicar na coxa por cima da roupa. Traz de volta quem apagou.
Antídoto|Ampola de uso geral. Funciona nos venenos conhecidos.
Energético|Lata gelada, com gosto de remédio e açúcar.
Emplastro|Pasta de ervas e gordura num pano. Cheira mal e funciona.
Poção amarga|Frasco de barro com um líquido escuro. A receita muda de curandeira para curandeira, o gosto não.
Vinho forte|Odre de vinho escuro. Esquenta, dá coragem e atrapalha o raciocínio.
Corda|Rolo de quinze metros, aguenta o peso de duas pessoas.
Mochila|Alças largas e bolsos laterais. Bem arrumada, leva o dobro.
Fósforos|Caixinha com quarenta. Molhou, perdeu.
Cadeado|Vem com duas chaves. Guarde uma longe da outra.
Giz|Branco. Marca o caminho de volta, e risca círculo no chão.
Pá|Cabo de madeira e lâmina de ferro. Enterra, desenterra e bate.
Lanterna|Facho estreito de quinze metros. Também mostra para todo mundo onde você está.
Celular|Lanterna fraca, câmera, mapa e mensagens. A bateria acaba na pior hora.
Rádio comunicador|Vem em par. Funciona sem sinal de telefone, e qualquer um na mesma faixa escuta.
Gazuas|Jogo de ganchos finos num estojo. Abre fechadura comum em silêncio.
Kit de ferramentas|Alicate, chaves, fita isolante, multímetro. Conserta e desmonta quase tudo.
Notebook|Bateria para umas quatro horas. Com internet, vale uma biblioteca.
Algemas|De aço, com uma chave pequena que some fácil.
Fita adesiva|Rolo largo, prateado. Segura vazamento, prende pulso e tapa boca.
Binóculo|Vê o rosto de alguém a trezentos metros. O sol na lente pode entregar você.
Carro usado|Pega na segunda tentativa. Cabe o grupo e pouca bagagem.
Carro novo|Silencioso, confortável e com rastreador de fábrica.
Tocha|Pano com resina numa vara. Queima por uma cena, e espanta bicho.
Lampião a óleo|Chama protegida por vidro. Dá para baixar até quase apagar.
Odre|Bexiga de couro costurada. Água para um dia de caminhada.
Ração de viagem|Pão duro, queijo e carne salgada. Três dias, se ninguém repetir.
Ferramentas de ofício|O estojo da sua profissão: do ferreiro, do escriba ou do carpinteiro.
Barraca|Lona encerada e quatro estacas. Dormem quatro, bem apertados.
Mula|Teimosa e forte. Percebe perigo antes das pessoas e empaca.
Cavalo|Manso e com sela. Precisa de pasto, água e de alguém que saiba montar.
Câmera|Boa lente e flash. A foto às vezes mostra o que o olho não viu.
Gravador|Do tamanho de um isqueiro. Escute de novo com fone e com calma.
Lanterna ultravioleta|Luz roxa. O que foi lavado volta a aparecer.
Pó revelador|Pincel macio e um pote de pó escuro. Só presta em superfície lisa.
Luvas e sacos de prova|Pares de luva e sacos com lacre e etiqueta. Sua digital não fica na cena.
Kit de disfarce|Peruca, maquiagem, crachás em branco. De longe engana sempre, de perto depende de você.
Lupa|Vidro grosso com cabo de osso. Mostra costura, tinta e fibra.
Caderno e lápis|Anote nomes, horas e desenhos. Quando alguém esquece uma pista, está ali.
Amuleto|Pequeno, gasto de tanto passar de mão em mão. Fica morno quando alguma coisa está errada.
Vela negra|A chama fica parada até no vento. Quando apaga sozinha, é hora de sair.
Sal grosso|Um saco de um quilo. O círculo precisa estar fechado: um pé arrastado já abre.
Diário de um ocultista|Letra apertada, páginas arrancadas e desenhos que doem de olhar. O dono não aparece há anos.
Lâmina de prata|Mole demais para uma luta comum. Fere o que o aço atravessa sem machucar.
Medidor de campo|Caixinha com ponteiro e um bipe. Não aponta a direção, só avisa que tem.
Máscara espelhada|Cobre o rosto todo. Quem olha para você vê a si mesmo.
Fio espiralado|Metal trançado com desenhos no comprimento todo. Esquenta quando segura alguma coisa.
Suborno|Um envelope. Funciona melhor com quem ganha pouco e tem medo do chefe.
Noite de descanso|Cama limpa, banho e porta com tranca. Ninguém vigia, a não ser que você combine.
Passagem de ônibus|Só ida. Ninguém pede documento com muita atenção.
Passagem de avião|Mesmo dia, outro estado. Arma não passa.
Consulta com um especialista|Uma hora com alguém que estudou aquilo a vida inteira. Vai fazer perguntas também.
Porrete de Cavan|Bastão de andar, liso de tanto uso.
Arco curto de teixo|Curto o bastante para atirar no meio das árvores. A madeira escura veio da floresta de Ballynyr.
Lança de javali|Tem uma travessa abaixo da ponta, para o bicho não subir pela haste.
Faca ritual|Cabo de osso, lâmina curta e escura. Corta ervas, cordões e a própria palma, quando o rito pede.
Maleta de medicina|Potes de barro, linho, agulhas de osso e feixes de ervas, cada um amarrado com um nó diferente.
Machado de batalha nórdico|Lâmina longa e fina num cabo comprido, com entalhes gastos. Uma arma viking na mão de quem diz que nunca lutou.
Espada forjada em castelo|Aço bom, guarda e pomo de bronze trabalhado, bainha de couro com placas em nó. O selo da família foi raspado do metal.
Adaga de Cormac|Lâmina curta em bainha de couro escuro, costurada à mão. Fica na cintura, meio escondida pelo manto.
Martelo de forja|Pesado, de cabo curto. Já deu forma a quase todo ferro de Ballynyr.
Tenaz|Cabos longos, para segurar ferro em brasa. Também arranca prego e segura o que não se deve tocar.
Elmo aberto|Protege o alto da cabeça e o nariz. O rosto fica livre, o ouvido nem tanto.
Arco composto de Al-Andalus|Camadas de madeira, chifre e tendão, curvado ao contrário. Pequeno, elástico e mais forte do que parece.
Diário de viagem|Capa de couro inchada de tanto papel. Tem mapas, palavras novas, desenhos de bichos e a data de cada chegada.`);
/** Palavras que aparecem na regra dos itens. */
const TM: [RegExp, string, string][] = [
  [
    /dano (R[AB])/,
    'Dano RA',
    'RA é o dado mais alto do ataque. Some o número da arma. Tirou 7 e 5 com dano RA+3: são 10 de dano.',
  ],
  [/\bRB\b/, 'RB', 'O dado mais baixo do teste.'],
  [/corpo a corpo/i, 'Corpo a corpo', 'Ataca quem está perto, com o teste de Luta.'],
  [/à distância|de fogo/i, 'À distância', 'Ataca de longe, com o teste de Pontaria.'],
  [/histórica/i, 'Histórica', 'Arma antiga. Quem não sabe usar ataca com dois passos a menos.'],
  [
    /tática|tático/i,
    'Tática',
    'Equipamento de treino militar ou policial. Quem não sabe usar tem dois passos a menos.',
  ],
  [/pequena/i, 'Pequena', 'Soma +d6 para esconder, e dá para usar mesmo agarrado.'],
  [
    /alongada|primeiro ataque/i,
    'Alongada',
    'Um passo a mais no primeiro ataque contra quem ainda não atacou você de perto nesta cena.',
  ],
  [/certeira|iguais de 5/i, 'Certeira', 'O crítico sai com dois valores de 5 ou mais.'],
  [/desbalanceada/i, 'Desbalanceada', 'Um passo a menos no ataque.'],
  [/arremessar/i, 'Arremessável', 'Pode ser jogada, com um ataque à distância.'],
  [
    /rajada/i,
    'Rajada',
    'Gaste 10 munições. Se acertar, role quantos d4 quiser: 2 ou mais soma no dano, e qualquer 1 faz errar.',
  ],
  [/\bcorte\b/i, 'Corte', 'Tipo do dano: lâminas e garras.'],
  [/impacto/i, 'Impacto', 'Tipo do dano: pancadas e quedas.'],
  [/perfuração/i, 'Perfuração', 'Tipo do dano: pontas, presas e balas.'],
  [
    /de armadura/i,
    'Armadura',
    'Gaste 1 ponto, sem gastar ação, para tirar 10 de um dano. Só um por vez, e não volta.',
  ],
  [/redução de dano/i, 'Redução de dano', 'Tanto que a criatura ignora de cada golpe.'],
  [/passo/i, 'Passo', 'Subir ou descer um tamanho de dado: d4, d6, d8, d10, d12.'],
  [/uma ação/i, 'Uma ação', 'Em combate, gasta a sua ação da rodada.'],
  [/\bDT \d/i, 'DT', 'A dificuldade: quanto o teste precisa somar.'],
];
export const termos = (x: string) =>
  TM.filter(([r]) => r.test(x)).map(([, n, t]) => [n, t] as const);
export const descDe = (q: Pick<It, 'n' | 'd'>) => q.d || DESC[q.n] || '';
