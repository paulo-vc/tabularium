/** As partes do painel do Mestre, como aparecem no endereço (`/campanhas/:id/historia`). */
export const CAMPAIGN_SECTIONS = [
  'mesa',
  'combate',
  'rolagens',
  'historia',
  'mural',
  'navio',
  'monstros',
  'duelo',
  'bando',
  'acervo',
  'consulta',
  'ajustes',
  // Fora do menu: abre pela data do mundo, na Mesa.
  'calendario',
] as const;
export type CampaignSectionId = (typeof CAMPAIGN_SECTIONS)[number];

/** As partes da campanha para o jogador. */
export const PLAYER_SECTIONS = ['mesa', 'mural', 'documentos', 'imagens', 'calendario'] as const;
export type PlayerSectionId = (typeof PLAYER_SECTIONS)[number];

/** O que está aberto numa campanha, lido do endereço. */
// Um `type`: as rotas do wouter não aceitam `interface`.
export type CampaignPlace = {
  section?: string | undefined;
  /** Dentro da parte: "canvas", "musica", "codice"… */
  part?: string | undefined;
  /** O que está aberto nela: a nota ou o capítulo. */
  item?: string | undefined;
};

/** O endereço de uma parte da campanha. A mesa é a própria campanha. */
export const campaignPath = (
  campaignId: string,
  section: CampaignSectionId | PlayerSectionId = 'mesa',
  ...inside: readonly (string | undefined)[]
): string =>
  [`/campanhas/${campaignId}`, section === 'mesa' ? undefined : section, ...inside]
    .filter(Boolean)
    .join('/');

/** O valor, se for um dos esperados: o endereço pode ter sido escrito à mão. */
export const oneOf = <T extends string>(
  options: readonly T[],
  value: string | undefined,
): T | undefined => options.find((option) => option === value);
