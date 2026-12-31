/* A ficha "Chamado de Cthulhu", para o app usar. */
import './letras';
import './index.css';

export { FolhaDeCthulhu, GuardiaoDeCthulhu } from './App';
export { doTexto, emTexto, juntaCriado, leArquivo, leCriado, leMesa, NADA_CRIADO } from './guarda';
export type { Guardada } from './guarda';
export { nivelNaCena, ordemDaMesa } from './cena';
export { NOMES_DO_NIVEL } from './dados';
export { deriva, fichaNova } from './regras';
export type { Criado, DaMesa, Ficha, Mesa, Rolagem } from './tipos';
