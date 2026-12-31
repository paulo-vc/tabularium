export const desenho = (largura: number, altura: number, tracos: string) =>
  `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='${largura}' height='${altura}' viewBox='0 0 ${largura} ${altura}' fill='none' stroke='#fff' stroke-width='1.5'>${tracos}</svg>`)}")`;

export const repete = (vezes: number, faz: (i: number) => string) =>
  Array.from({ length: vezes }, (_, i) => faz(i)).join('');

const ruido = (semente: number) => {
  const onda = Math.sin(semente * 91.7 + 2.3) * 43758.5;
  return onda - Math.floor(onda);
};

const arcos = (x: number, cy: number, raio: number, quantos: number) =>
  repete(quantos, (i) => `<circle cx='${x}' cy='${cy}' r='${(raio * (i + 1)) / quantos}'/>`);

export const FUNDOS: Record<string, string> = {
  a20: desenho(
    120,
    60,
    `<defs><clipPath id='a'><path d='M0 0h120v60H0z'/></clipPath></defs><g clip-path='url(#a)'>${[
      [0, 60],
      [120, 60],
      [60, 30],
      [0, 0],
      [120, 0],
      [60, 90],
    ]
      .map(
        ([chave, nome]) =>
          `<circle cx='${chave}' cy='${nome}' r='60' fill='#000' stroke='none' opacity='0'/>${repete(5, (i) => `<path d='M${chave - (i + 1) * 12} ${nome}a${(i + 1) * 12} ${(i + 1) * 6} 0 0 1 ${(i + 1) * 24} 0'/>`)}`,
      )
      .join('')}</g>`,
  ),
  vit: desenho(
    120,
    160,
    "<path d='M60 8C88 34 88 58 60 80C32 58 32 34 60 8ZM60 24C74 40 74 54 60 66C46 54 46 40 60 24ZM60 80C52 98 34 100 24 90C14 80 20 66 32 70M60 80C68 98 86 100 96 90C106 80 100 66 88 70M60 88V152M60 120C46 118 40 108 42 100M60 120C74 118 80 108 78 100M0 88C28 114 28 138 0 160M120 88C92 114 92 138 120 160'/>",
  ),
  pulp: desenho(
    600,
    600,
    repete(24, (i) => {
      const y = (i * Math.PI) / 12;
      const i2 = y + 0.11;
      return `<path d='M300 300L${(300 + Math.cos(y) * 430).toFixed(0)} ${(300 + Math.sin(y) * 430).toFixed(0)}L${(300 + Math.cos(i2) * 430).toFixed(0)} ${(300 + Math.sin(i2) * 430).toFixed(0)}Z' fill='#fff' stroke='none' opacity='.55'/>`;
    }),
  ),
  br: desenho(
    120,
    80,
    "<path d='M0 20C20 0 40 0 60 20S100 40 120 20V44C100 64 80 64 60 44S20 24 0 44Z' fill='#fff' stroke='none' opacity='.55'/>",
  ),
  jap: desenho(80, 40, `${arcos(40, 40, 38, 4)}${arcos(0, 20, 38, 4)}${arcos(80, 20, 38, 4)}`),
  oes: desenho(
    420,
    240,
    repete(
      17,
      (i) =>
        `<path d='M0 ${i * 15 + 4}C90 ${i * 15 + 4 + ruido(i) * 12 - 6} 160 ${i * 15 + 4 - ruido(i + 9) * 12} 240 ${i * 15 + 4}S360 ${i * 15 + 10} 420 ${i * 15 + 4}'/>`,
    ) +
      "<ellipse cx='130' cy='92' rx='24' ry='9'/><ellipse cx='130' cy='92' rx='11' ry='4'/><ellipse cx='310' cy='182' rx='19' ry='7'/>",
  ),
  gue: desenho(
    400,
    400,
    repete(
      7,
      (i) =>
        `<path d='M${60 + i * 14} 200C${50 + i * 12} ${90 + i * 13} ${190 - i * 4} ${40 + i * 18} ${280 - i * 14} ${90 + i * 11}S${390 - i * 22} ${290 - i * 11} ${270 - i * 12} ${330 - i * 18}S${70 + i * 13} ${310 - i * 14} ${60 + i * 14} 200Z' stroke-opacity='.8'/>`,
    ) + repete(4, (i) => `<path d='M${i * 100} 0V400M0 ${i * 100}H400' stroke-dasharray='2 8'/>`),
  ),
  fria: desenho(
    260,
    260,
    repete(
      5,
      (i) =>
        `<circle cx='130' cy='130' r='${24 + i * 25}' ${i % 2 ? "stroke-dasharray='3 7'" : ''}/>`,
    ) + "<path d='M130 0V260M0 130H260M130 130L232 52'/>",
  ),
  mod: desenho(
    48,
    48,
    "<path d='M0 .7H48M.7 0V48' stroke-opacity='.6'/><path d='M0 0h4M0 0v4' stroke-width='3'/>",
  ),
  fut: desenho(
    112,
    97,
    "<path d='M28 0L56 16.200V48.500L28 64.700L0 48.500V16.200ZM84 0L112 16.200V48.500L84 64.700L56 48.500V16.200ZM56 48.500L84 64.700V97M56 48.500L28 64.700V97'/><circle cx='56' cy='48' r='4' fill='#fff'/><circle cx='84' cy='65' r='3'/>",
  ),
  med: desenho(
    80,
    80,
    "<path d='M0 20H28C40 20 40 60 52 60H80M0 60H28C34 60 37 50 40 40M40 40C43 30 46 20 52 20H80M20 0V28C20 40 60 40 60 52V80M60 0V28C60 34 50 37 40 40M40 40C30 43 20 46 20 52V80'/>",
  ),
  dig: desenho(
    400,
    300,
    repete(
      9,
      (i) =>
        `<path d='M${200 - (i + 1) * 22} ${150 + i * 4}C${190 - i * 24} ${110 - i * 16} ${240 + i * 12} ${120 - i * 18} ${222 + (i + 1) * 21} ${148 - i * 5}C${226 + i * 24} ${190 + i * 14} ${180 - i * 6} ${186 + i * 18} ${200 - (i + 1) * 22} ${150 + i * 4}Z'/>`,
    ) +
      repete(
        5,
        (i) =>
          `<path d='M${20 + i * 9} ${300 - i * 3}C${60 + i * 8} ${240 - i * 6} ${10 + i * 6} ${200 - i * 7} 0 ${190 - i * 11}M400 ${190 - i * 11}C${360 - i * 5} ${170 - i * 9} ${330 - i * 4} ${60 - i * 6} ${348 - i * 9} 0'/>`,
      ),
  ),
  crt: desenho(
    60,
    12,
    "<path stroke-width='2.500' d='M0 2H60'/><path stroke-width='1' d='M0 7H60M0 10H60' opacity='.5'/>",
  ),
  tar: desenho(
    420,
    180,
    repete(9, (i) => {
      let o = -10;
      return repete(6, (i2) => {
        const r = 26 + ruido(i * 7 + i2) * 70;
        const f = o;
        o += r + 12;
        if (ruido(i * 13 + i2 * 5) > 0.62) {
          return `<rect x='${f.toFixed(0)}' y='${i * 20 + 4}' width='${r.toFixed(0)}' height='11' fill='#fff' stroke='none'/>`;
        } else {
          return `<path d='M${f.toFixed(0)} ${i * 20 + 10}h${r.toFixed(0)}' stroke-width='1' opacity='.6'/>`;
        }
      });
    }),
  ),
  estr: desenho(
    420,
    420,
    repete(
      70,
      (i) =>
        `<circle cx='${(ruido(i * 3 + 1) * 420).toFixed(0)}' cy='${(ruido(i * 5 + 2) * 420).toFixed(0)}' r='${(0.6 + ruido(i * 7) * 1.7).toFixed(1)}' fill='#fff' stroke='none'/>`,
    ),
  ),
};
