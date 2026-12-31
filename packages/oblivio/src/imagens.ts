/* Os desenhos, pelo nome. */
const FIGURAS = import.meta.glob<string>('./figuras/*.webp', {
  eager: true,
  import: 'default',
  query: '?url',
});

export const figura = (nome: string) => FIGURAS[`./figuras/${nome}.webp`] ?? '';
/** A figura de corpo inteiro de um Papel, ou de uma Ameaça pronta. */
export const arteDe = (nome: string) => figura(`arte_${nome}`);
/** A mesma, de pé no palco, e a de quem caiu. */
export const arteNoPalco = (nome: string) => figura(`palco_${nome}`) || arteDe(nome);
export const arteCaida = (nome: string) => figura(`caido_${nome}`);
/** As que olham para a esquerda. As outras olham para a direita. */
const PARA_A_ESQUERDA = [
  'boneca_de_osso',
  'cacador_de_lanterna',
  'cao_magro',
  'cobra_de_cordas',
  'enforcado',
  'juiz_sem_rosto',
  'mae_de_cera',
  'moscaria',
  'o_banquete',
  'rato_cego',
];
export const olhaParaAEsquerda = (nome: string) => PARA_A_ESQUERDA.includes(nome);
/** O desenho de um item: do catálogo, ou a foto que a pessoa pôs. */
export const figuraDoItem = (img: string) => (img.startsWith('data:') ? img : figura(img));
