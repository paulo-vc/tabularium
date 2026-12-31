import type { Ponto } from './tipos';

const curto = (n: number) => n.toFixed(1);

function tentaculo(curva: Ponto[], espessura: number, volta: number, lado: number) {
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
      [107, 104],
      [111, 124],
      [105, 138],
      [111, 148],
    ],
    4.7,
    5,
    -1,
  ],
  [
    [
      [113, 104],
      [124, 122],
      [119, 134],
      [130, 141],
    ],
    5.4,
    6.5,
    -1,
  ],
  [
    [
      [120, 100],
      [137, 112],
      [137, 122],
      [147, 124],
    ],
    5,
    6.5,
    -1,
  ],
];

const dosDoisLados = (d: string) => (
  <>
    <path d={d} />
    <path d={d} transform="matrix(-1 0 0 1 200 0)" />
  </>
);

export const Sigilo = ({ s = 130 }: { s?: number }) => (
  <svg viewBox="0 0 200 200" width={s} height={s} aria-hidden="true">
    <defs>
      <path id="arc" d="M100 100m-79 0a79 79 0 1 1 158 0" />
      <path id="arb" d="M100 100m-88 0a88 88 0 0 0 176 0" />
      <filter id="gas">
        <feTurbulence type="fractalNoise" baseFrequency=".55" numOctaves="2" seed="4" />
        <feColorMatrix values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 -9 6.3" />
        <feComposite in="SourceGraphic" operator="in" />
      </filter>
    </defs>
    <g filter="url(#gas)" transform="rotate(-7 100 100)">
      <g fill="none" stroke="currentColor">
        <circle cx="100" cy="100" r="96" strokeWidth="5" />
        <circle cx="100" cy="100" r="68" strokeWidth="2" />
      </g>
      <g
        fill="currentColor"
        fontFamily="'Special Elite',monospace"
        fontSize="17"
        textAnchor="middle"
      >
        <text letterSpacing="2.500">
          <textPath href="#arc" startOffset="50%">
            NÃO ABRIR SOZINHO
          </textPath>
        </text>
        <text letterSpacing="3">
          <textPath href="#arb" startOffset="50%">
            ARQUIVO MORTO
          </textPath>
        </text>
      </g>
      <g fill="currentColor">
        <path d="M100 42C124 42 135 60 132 79C131 89 126 94 125 100C123 108 115 114 108 116L100 119L92 116C85 114 77 108 75 100C74 94 69 89 68 79C65 60 76 42 100 42Z" />
        {TENTACULOS.map(([chave, nome, extra, outro], i) => (
          <g key={i}>{dosDoisLados(tentaculo(chave, nome, extra, outro))}</g>
        ))}
        <path d="M97 104L99 138L100 143L101 138L103 104Z" />
      </g>
    </g>
    <g transform="rotate(-7 100 100)">
      <rect
        x="44"
        y="76"
        width="112"
        height="17"
        fill="#050a08"
        stroke="currentColor"
        strokeWidth="2"
      />
    </g>
  </svg>
);
