import type { Ponto } from './tipos';

export const curto = (n: number) => n.toFixed(1);

function tentaculo(curva: Ponto[], espessura: number, raio: number, lado: number) {
  const ponto = (quanto: number) => {
    let restam = curva;
    while (restam.length > 1) {
      restam = restam
        .slice(1)
        .map((item, i) => [
          restam[i][0] + (item[0] - restam[i][0]) * quanto,
          restam[i][1] + (item[1] - restam[i][1]) * quanto,
        ]);
    }
    return restam[0];
  };
  const pontos = Array.from({ length: 23 }, (_, i) => ponto(i / 22));
  const [penultimo, ultimo] = [pontos[21], pontos[22]];
  const angulo = Math.atan2(ultimo[1] - penultimo[1], ultimo[0] - penultimo[0]);
  const volta = raio;
  const cx = ultimo[0] - Math.sin(angulo) * volta * lado;
  const cy = ultimo[1] + Math.cos(angulo) * volta * lado;
  const inicio = Math.atan2(ultimo[1] - cy, ultimo[0] - cx);
  for (let i = 1; i <= 22; i++) {
    const parte = i / 22;
    const distancia = volta * (1 - parte * 0.78);
    const giro = inicio + lado * parte * 4.9;
    pontos.push([cx + Math.cos(giro) * distancia, cy + Math.sin(giro) * distancia]);
  }
  const fim = pontos.length - 1;
  const ida: string[] = [];
  const regresso: string[] = [];
  pontos.forEach(([chave, nome], i) => {
    const [antesX, antesY] = pontos[Math.max(0, i - 1)];
    const [depoisX, depoisY] = pontos[Math.min(fim, i + 1)];
    const tamanho = Math.hypot(depoisX - antesX, depoisY - antesY) || 1;
    const grossura = espessura * (1 - i / fim) ** 0.7 + 0.7;
    const nx = -(depoisY - antesY) / tamanho;
    const ny = (depoisX - antesX) / tamanho;
    ida.push(`${curto(chave + nx * grossura)} ${curto(nome + ny * grossura)}`);
    regresso.unshift(`${curto(chave - nx * grossura)} ${curto(nome - ny * grossura)}`);
  });
  return `M${[...ida, ...regresso].join('L')}Z`;
}

const TENTACULOS: [Ponto[], number, number, number][] = [
  [
    [
      [107, 110],
      [111, 134],
      [104, 150],
      [112, 163],
    ],
    4.7,
    5.5,
    -1,
  ],
  [
    [
      [113, 110],
      [124, 132],
      [118, 146],
      [130, 154],
    ],
    5.6,
    7.5,
    -1,
  ],
  [
    [
      [120, 106],
      [139, 122],
      [137, 134],
      [149, 138],
    ],
    5.4,
    8,
    -1,
  ],
  [
    [
      [126, 99],
      [147, 108],
      [152, 114],
      [161, 112],
    ],
    4.8,
    7,
    -1,
  ],
];

const dosDoisLados = (d: string) => (
  <>
    <path d={d} />
    <path d={d} transform="matrix(-1 0 0 1 200 0)" />
  </>
);

export const Sigilo = ({ s = 120 }: { s?: number }) => (
  <svg viewBox="0 0 200 200" width={s} height={s} aria-hidden="true">
    <defs>
      <mask id="mk">
        <rect width="200" height="200" fill="#fff" />
        <g fill="#000">
          {dosDoisLados('M104 86C112 74 124 72 131 78C126 90 113 95 104 90Z')}
          <path d="M98.500 34H101.500V62L100 68L98.500 62Z" />
          {dosDoisLados('M112 40C119 46 122 54 121 62L118 61C119 54 116 47 110 42Z')}
          {dosDoisLados('M107 98L118 95L116 98L108 101Z')}
        </g>
      </mask>
    </defs>
    <g fill="none" stroke="currentColor">
      <circle cx="100" cy="100" r="94" strokeWidth="4.500" />
      <circle cx="100" cy="100" r="85.500" strokeWidth="1.500" />
    </g>
    {Array.from({ length: 36 }, (_, i) => {
      const giro = (i / 36) * Math.PI * 2;
      const dentro = i % 3 ? 88 : 86.5;
      return (
        <path
          key={i}
          d={`M${curto(100 + Math.cos(giro) * dentro)} ${curto(100 + Math.sin(giro) * dentro)}L${curto(100 + Math.cos(giro) * 91)} ${curto(100 + Math.sin(giro) * 91)}`}
          stroke="currentColor"
          strokeWidth={i % 3 ? 1 : 2.4}
        />
      );
    })}
    <g fill="currentColor">
      <g opacity=".5">
        {dosDoisLados(
          'M133 72C150 50 160 44 172 60C165 62 162 68 163 77C155 74 149 78 147 87C142 82 137 82 132 86Z',
        )}
      </g>
      <path
        mask="url(#mk)"
        d="M100 22C130 22 143 44 140 68C139 80 132 86 131 95C129 105 118 114 111 116L100 120L89 116C82 114 71 105 69 95C68 86 61 80 60 68C57 44 70 22 100 22Z"
      />
      {TENTACULOS.map(([chave, nome, extra, outro], i) => (
        <g key={i}>{dosDoisLados(tentaculo(chave, nome, extra, outro))}</g>
      ))}
      <path d="M96.500 108L98.800 146L100 152L101.200 146L103.500 108Z" />
      {dosDoisLados('M112 85L125 79L121 87L115 89Z')}
    </g>
  </svg>
);
