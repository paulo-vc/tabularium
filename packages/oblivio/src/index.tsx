/* A ficha "Oblívio", para o app usar. */
import './letras';
import './estilo.css';
import './mesa.css';
import './palco.css';
import './mochila.css';

export { FolhaDeOblivio, MesaDeOblivio } from './App';
export { doTexto, emTexto, juntaCriado, leArquivo, leCriado, leMesa, NADA_CRIADO } from './guarda';
export { comecaVez, jogaNoPalco, nasFichas, noPalco, ordemDaMesa } from './cena';
export { acabaTurnoSozinho, comecaTurno } from './automacao';
export { contas, fichaNova } from './regras';
export type { CenaNoPalco, Criado, DaMesa, Ficha, Figurante, Jogada, Mesa, Rolagem } from './tipos';
export type { PalcoDaFicha } from './ponte';
