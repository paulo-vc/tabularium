/* O catálogo de equipamentos e as modificações. */
import type { Equipamento, Modificacao } from './tipos';

export const EQUIPAMENTOS: readonly (readonly [grupo: string, itens: readonly Equipamento[]])[] = [
  [
    'Consumíveis · Bombas',
    [
      {
        n: 'Bomba Atordoante',
        esp: 1,
        st: '1 uso (1PA) · Alc 3',
        ef: 'Alvo no alcance disputa Reflexos; o perdedor fica "Sem Reação".',
        img: 'eq_bomba_atordoante',
      },
      {
        n: 'Bomba de Estalo',
        esp: 1,
        st: '1 uso (1PA) · 2d4 PE · Alc 3',
        ef: 'Reflexos; perdedor sofre 2d4 PE e fica "No Chão".',
        img: 'eq_bomba_estalo',
      },
      {
        n: 'Bomba de Fumaça',
        esp: 1,
        st: '1 uso (1PA) · Alc 3',
        ef: 'Reduz dificuldade p/ se esconder na área; aumenta p/ achar alvos nela. Dura 1d4 rodadas.',
        img: 'eq_bomba_fumaca',
      },
      {
        n: 'Bomba Incendiária',
        esp: 1,
        st: '1 uso (1PA) · 1d8 PE · Alc 3',
        ef: 'Reflexos; perdedor sofre 1d8 PE e fica "Pegando Fogo".',
        img: 'eq_bomba_incendiaria',
      },
    ],
  ],
  [
    'Consumíveis · Luz',
    [
      {
        n: 'Combustível',
        esp: 1,
        st: '1 uso (2PA)',
        ef: 'Alimenta uma Fonte de Luz p/ continuar acesa.',
        img: 'eq_combustivel',
      },
      {
        n: 'Fogueira',
        esp: 3,
        st: '1 uso',
        ef: 'Necessária p/ Cenas de Descanso (locais escuros ou seguros).',
        img: 'eq_fogueira',
      },
      {
        n: 'Fonte de Luz',
        esp: 1,
        st: '—',
        ef: 'Ilumina 1 Cena / 6 rodadas. Começa apagada; precisa de Combustível.',
        img: 'eq_fonte_luz',
      },
    ],
  ],
  [
    'Consumíveis · Utilidades',
    [
      {
        n: 'Estimulante',
        esp: 1,
        st: '1 uso (1PA)',
        ef: 'Confere 1 ponto de Coragem a uma Persona.',
        img: 'eq_estimulante',
      },
      {
        n: 'Kit de Ferramentas',
        esp: 4,
        st: '5 usos (2PA)',
        ef: '+5 PE a um Durável (1 uso) · −1 Falha Extrema de Prótese (2 usos). Necessário p/ Fabricar.',
        img: 'eq_kit_ferramentas',
      },
      {
        n: 'Kit de Primeiros Socorros',
        esp: 2,
        st: '5 usos (2PA)',
        ef: 'Remove Ferida ou Náusea (1 uso) · +10 PE (3 usos).',
        img: 'eq_kit_socorros',
      },
      {
        n: 'Munição',
        esp: 2,
        st: '5 usos (2PA)',
        ef: 'Recarrega uma Arma de Projétil.',
        img: 'eq_municao',
      },
      {
        n: 'Ração',
        esp: 2,
        st: '1 uso (2PA)',
        ef: 'Recupera 5 PE de uma Persona.',
        img: 'eq_racao',
      },
      {
        n: 'Recurso',
        esp: 1,
        st: '—',
        ef: 'Matéria-prima p/ fabricar equipamentos.',
        img: 'eq_recurso',
      },
      {
        n: 'Utensílio',
        esp: 2,
        st: '5 usos (1PA)',
        ef: 'Tipo definido por Quem Narra (Binóculo, Corda, Mapa...). Reduz dificuldade de Testes de Conhecimento.',
        img: 'eq_utensilio',
      },
    ],
  ],
  [
    'Armas Leves',
    [
      {
        n: 'Arremessável',
        esp: 1,
        st: 'Estr 2 · 1d4 PE · Alc 1/3',
        ef: 'Estocar (1) ou Arremessar (3; fica indisponível, recupera com "Pegar"; dobra Bônus de Dano ao arremessar).',
        img: 'eq_arremessavel',
      },
      {
        n: 'Arma Pequena de Projétil',
        esp: 1,
        st: 'Estr 3 · 1d6 PE · Alc 3',
        ef: 'Recarga 2PA a cada 3 ataques · Tiro Certeiro (Mirar dobra dados) · Saque Rápido (+½ Prontidão).',
        img: 'eq_arma_peq_proj',
      },
      {
        n: 'Arma de Taco',
        esp: 2,
        st: 'Estr 4 · 1d4 PE · Alc 1',
        ef: 'Apagar as Luzes: após Sucesso Extremo, alvo testa Reflexos ou fica "Sem Reação".',
        img: 'eq_arma_taco',
      },
      {
        n: 'Lâmina Curta',
        esp: 2,
        st: 'Estr 3 · 1d4 PE · Alc 1',
        ef: 'Corte Relâmpago: sofra até ½ Prontidão de PE na região p/ rolar dados adicionais iguais.',
        img: 'eq_lamina_curta',
      },
      {
        n: 'Lâmina de Guerra',
        esp: 3,
        st: 'Estr 4 · 2d4 PE · Alc 2',
        ef: 'Ataque Carregado (4PA): próximo golpe causa 2d4+8 PE.',
        img: 'eq_lamina_guerra',
      },
    ],
  ],
  [
    'Armas Médias (Força ≥6 · arriscar ≥2 regiões)',
    [
      {
        n: 'Arma de Corda',
        esp: 3,
        st: 'Estr 5 · 1d6 PE · Alc 3',
        ef: 'Fisgar: disputa Esforço; vencendo puxa o alvo 1 Casa + "Sem Fôlego"; perdendo, perde a arma.',
        img: 'eq_arma_corda',
      },
      {
        n: 'Arma Média de Projétil',
        esp: 2,
        st: 'Estr 6 · 1d10 PE · Alc 4',
        ef: 'Recarga 2PA a cada 2 ataques · Tiro Certeiro · Dedo no Gatilho (1 Teste contra 2 alvos).',
        img: 'eq_arma_media_proj',
      },
      {
        n: 'Lâmina Longa',
        esp: 4,
        st: 'Estr 7 · 1d10 PE · Alc 3',
        ef: 'Destruir Barreiras: −1 Proteção máx do alvo por Sucesso Extremo.',
        img: 'eq_lamina_longa',
      },
    ],
  ],
  [
    'Armas Pesadas (Força e Carne ≥7 · arriscar ≥3 regiões)',
    [
      {
        n: 'Arma Grande de Projétil',
        esp: 5,
        st: 'Estr 8 · 2d10 PE · Alc 5',
        ef: 'Recarga 2PA a cada ataque · Tiro Certeiro · Calibre Pesado: alvo testa ou fica "Ferida".',
        img: 'eq_arma_grande_proj',
      },
      {
        n: 'Arma Grande de Haste',
        esp: 4,
        st: 'Estr 8 · 1d12 PE · Alc 4',
        ef: 'Tudo que Vai, Volta: após o dano, gaste 1PA p/ +1d6 PE.',
        img: 'eq_arma_grande_haste',
      },
    ],
  ],
  [
    'Proteções Leves',
    [
      {
        n: 'Escudo Leve',
        esp: 2,
        st: 'Estr 4 · Prot +1',
        ef: 'Manter a Guarda (cai ao atingir o limite) · Prontidão (2PA dobra o bônus; Estresse vai pro escudo).',
        img: 'eq_escudo_leve',
      },
      {
        n: 'Vestimenta Leve',
        esp: 1,
        st: 'Estr 6 · Prot +1',
        ef: 'Só 1 Vestimenta carregada por vez.',
        img: 'eq_vestimenta_leve',
      },
    ],
  ],
  [
    'Proteções Médias (Carne ≥6)',
    [
      {
        n: 'Escudo Médio',
        esp: 3,
        st: 'Estr 6 · Prot +2',
        ef: 'Manter a Guarda · Prontidão (2PA dobra o bônus).',
        img: 'eq_escudo_medio',
      },
      {
        n: 'Vestimenta Média',
        esp: 2,
        st: 'Estr 8 · Prot +2',
        ef: 'Só 1 Vestimenta carregada por vez.',
        img: 'eq_vestimenta_media',
      },
    ],
  ],
  [
    'Proteções Pesadas (Carne e Força ≥7)',
    [
      {
        n: 'Escudo Pesado',
        esp: 4,
        st: 'Estr 8 · Prot +3',
        ef: 'Manter a Guarda · Prontidão (2PA dobra o bônus).',
        img: 'eq_escudo_pesado',
      },
      {
        n: 'Vestimenta Pesada',
        esp: 3,
        st: 'Estr 10 · Prot +3',
        ef: 'Só 1 Vestimenta carregada por vez.',
        img: 'eq_vestimenta_pesada',
      },
    ],
  ],
  [
    'Utilidades (Durável)',
    [
      {
        n: 'Prótese',
        esp: 3,
        st: 'Estr 5',
        ef: 'Ocupa o lugar de uma Região; pode ser arriscada normalmente.',
        img: 'eq_protese',
      },
    ],
  ],
];

export const MODIFICACOES: readonly Modificacao[] = [
  {
    n: 'Bandoleira',
    em: 'Todos exc. Vestimentas · 2 Rec',
    ef: 'Conta como Carregado mesmo sem região livre.',
    img: 'eq_bandoleira',
  },
  {
    n: 'Empunhadura',
    em: 'Armas · 3 Rec',
    ef: 'Após um Teste de Combate, re-rola 1 dado à escolha e mantém o melhor.',
    img: 'eq_empunhadura',
  },
  {
    n: 'Mortal',
    em: 'Armas · 3 Rec',
    ef: '+1d6 ao Bônus de Dano da arma.',
    img: 'eq_mortal',
  },
  {
    n: 'Vida Longa',
    em: 'Consumíveis exc. Bombas · 2 Rec',
    ef: '+1 no Número de Usos.',
    img: 'eq_vida_longa',
  },
  {
    n: 'Contrapeso',
    em: 'Duráveis Médios/Pesados · 3 Rec',
    ef: '−1 (mín 1) nas regiões mínimas do Manuseio.',
    img: 'eq_contrapeso',
  },
  {
    n: 'Radiante',
    em: 'Duráveis · 2 Rec',
    ef: 'Ganha também os efeitos de Fonte de Luz.',
    img: 'eq_radiante',
  },
  {
    n: 'Amarra',
    em: 'Escudos · 3 Rec',
    ef: 'Amarra o escudo numa região (que carrega +1 equip.; não cai).',
    img: 'eq_amarra',
  },
  {
    n: 'Bélica',
    em: 'Escudos · 2 Rec',
    ef: 'O escudo também vira Arma (Bônus de Dano 1d6).',
    img: 'eq_belica',
  },
  {
    n: 'Espaçosa',
    em: 'Vestimentas · 3 Rec',
    ef: '+2 Espaços de Inventário enquanto carregada.',
    img: 'eq_espacosa',
  },
  {
    n: 'Versátil',
    em: 'Vestimentas · 2 Rec',
    ef: 'Escolha 1 Conhecimento; reduz a dificuldade dos testes dele.',
    img: 'eq_versatil',
  },
];
