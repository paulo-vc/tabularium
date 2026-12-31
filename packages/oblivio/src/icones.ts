/* Desenhos de game-icons.net, por Lorc, Delapouite e outros (CC BY 3.0). */
import desenhos from './icones.json';

const ICONES: Partial<Record<string, string>> & { bicho: string } = desenhos;
export default ICONES;
