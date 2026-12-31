/** Atributo de uma perícia: Físico, Mente ou Emoção. */
export type AttributeId = 'fisico' | 'mente' | 'emocao';

export interface Skill {
  /** Chave no arquivo da ficha original. */
  key: string;
  /** Campo do sistema; o dado fica em `<id>_dado`. */
  id: string;
  name: string;
  attribute: AttributeId;
}

const skill = (key: string, id: string, name: string, attribute: AttributeId): Skill => ({
  key,
  id,
  name,
  attribute,
});

/** As perícias, com os dois nomes das que mudaram entre os playtests. */
export const SKILLS: readonly Skill[] = [
  skill('acro', 'acrobacia', 'Acrobacia', 'fisico'),
  skill('apt', 'aptidao', 'Aptidão', 'mente'),
  skill('atle', 'atletismo', 'Atletismo', 'fisico'),
  skill('crime', 'crime', 'Crime', 'fisico'),
  skill('disc', 'disciplina', 'Disciplina', 'emocao'),
  skill('enga', 'enganacao', 'Enganação', 'emocao'),
  skill('furt', 'furtividade', 'Furtividade', 'fisico'),
  skill('inti', 'intimidar', 'Intimidar', 'emocao'),
  skill('intu', 'intuicao', 'Intuição', 'emocao'),
  skill('luta', 'luta', 'Luta', 'fisico'),
  skill('maq', 'maquinas', 'Máquinas', 'mente'),
  skill('med', 'medicina', 'Medicina', 'mente'),
  skill('ocul', 'ocultismo', 'Ocultismo', 'mente'),
  skill('perc', 'percepcao', 'Percepção', 'mente'),
  skill('pers', 'persuasao', 'Persuasão ou Carisma', 'emocao'),
  skill('pesq', 'pesquisar', 'Pesquisar ou Inspecionar', 'mente'),
  skill('pont', 'pontaria', 'Pontaria', 'fisico'),
  skill('sobr', 'sobrevivencia', 'Sobrevivência', 'mente'),
  skill('tec', 'tecnologia', 'Tecnologia', 'mente'),
  skill('vig', 'vigor', 'Vigor', 'fisico'),
  skill('anim', 'animais', 'Animais', 'emocao'),
  skill('ofic', 'oficio', 'Ofício', 'mente'),
  skill('brux', 'bruxaria', 'Bruxaria', 'mente'),
];
