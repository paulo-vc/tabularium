import type { Arma, ModeloDeArma, ModeloDeItem } from './tipos';
import { ARMAS_BRANCAS, ARMAS_DE_FOGO, ARMAS_PESADAS, LUTA } from './pericias';
import { novoId } from './regras';

const arma = (
  n: string,
  sk: string,
  d: string,
  le: number,
  al: string,
  mu: number,
  pe = 0,
  e = '*',
): ModeloDeArma => ({ n, sk, d, le, al, mu, pe, e });

const HOJE_EM_DIA = 'hoje br n90 fora';

export const ARMAS: ModeloDeArma[] = [
  arma('Faca', ARMAS_BRANCAS, '1d6+DX', 0, 'Toque', 0, 3),
  arma('Canivete', ARMAS_BRANCAS, '1d4+DX', 0, 'Toque', 0),
  arma('Bastão ou cano', ARMAS_BRANCAS, '1d8+DX', 0, 'Toque', 0),
  arma('Machado', ARMAS_BRANCAS, '1d8+1+DX', 0, 'Toque', 0),
  arma('Facão', ARMAS_BRANCAS, '1d8+DX', 0, 'Toque', 0),
  arma('Cassetete', ARMAS_BRANCAS, '1d6+DX', 0, 'Toque', 0),
  arma('Garrote', LUTA, '1d6+DX', 0, 'Toque', 0),
  arma('Pistola pequena', ARMAS_DE_FOGO, '1d8', 0, '10 m', 7),
  arma('Pistola média', ARMAS_DE_FOGO, '1d10', 0, '15 m', 15),
  arma('Pistola pesada', ARMAS_DE_FOGO, '1d12', 0, '15 m', 7),
  arma('Revólver .38', ARMAS_DE_FOGO, '1d10', 0, '15 m', 6),
  arma('Espingarda, chumbo', ARMAS_DE_FOGO, '2d10', 0, '50 m', 5),
  arma('Espingarda, balote', ARMAS_DE_FOGO, '2d8', 0, '75 m', 5),
  arma('Carabina ou fuzil leve', ARMAS_DE_FOGO, '1d12', 10, '100 m', 30, 3),
  arma('Fuzil de combate', ARMAS_DE_FOGO, '1d12+2', 10, '150 m', 20, 5),
  arma('Rifle de precisão', ARMAS_DE_FOGO, '1d12+2', 20, '250 m', 5, 5),
  arma('Submetralhadora', ARMAS_DE_FOGO, '1d10', 10, '50 m', 30),
  arma('Metralhadora leve', ARMAS_PESADAS, '', 15, '200 m', 100, 5),
  arma('Lança-granadas', ARMAS_PESADAS, '', 15, '150 m', 1, 3, 'hoje br n90 fria fora'),
  arma('Lança-foguetes', ARMAS_PESADAS, '', 30, '100 m', 1, 20),
  arma('Granada de mão', 'Atletismo', '', 15, '20 m', 1, 3),
  arma('Dinamite', 'Demolições', '', 15, 'colocada', 1),
  arma('Coquetel molotov', 'Atletismo', '2d6', 0, '15 m', 1),
  arma('Taser', ARMAS_DE_FOGO, 'Atordoa', 0, '5 m', 1, 0, HOJE_EM_DIA),
  arma('Spray de pimenta', LUTA, 'Atordoa', 0, '3 m', 5, 0, HOJE_EM_DIA),
  arma('Granada de luz e som', 'Atletismo', 'Atordoa', 0, '20 m', 1, 0, 'hoje br n90'),
  arma('Lança-chamas', ARMAS_PESADAS, '', 10, '10 m', 6, 0, 'gue fria fora'),
];

export const ITENS: ModeloDeItem[] = [
  ['Colete leve', 3, 'Disfarça embaixo da roupa', HOJE_EM_DIA],
  ['Colete tático', 5, 'Aparece', HOJE_EM_DIA],
  ['Capacete e colete militar', 6, 'Só em operação', '*'],
  ['Lanterna', 0, '', '*'],
  ['Rádio comunicador', 0, '', '*'],
  ['Celular sem registro', 0, 'Joga fora depois', 'hoje br fora'],
  ['Pager', 0, '', 'n90'],
  ['Câmera', 0, '', '*'],
  ['Drone pequeno', 0, 'Com câmera térmica', 'hoje br fora'],
  ['Kit de primeiros socorros', 0, '+20 em Primeiros Socorros', '*'],
  ['Kit de perícia', 0, 'Luva, envelope, pó, luz', '*'],
  ['Gazuas', 0, '', '*'],
  ['Documento falso', 0, 'Aguenta uma olhada', '*'],
  ['Pá, cal e lona', 0, 'Ninguém pergunta', '*'],
  ['Galão de gasolina', 0, '', '*'],
  ['Traje de proteção química', 0, 'Quente e barulhento', HOJE_EM_DIA],
  ['Máscara de gás', 0, '', '*'],
  ['Visão noturna', 0, 'Tira a penalidade do escuro', HOJE_EM_DIA],
  ['Gravador', 0, '', '*'],
  ['Maço de dinheiro', 0, 'Sem recibo', '*'],
  ['Contador Geiger', 0, '', 'hoje br n90 fria fora'],
  ['Binóculo', 0, '', '*'],
  ['Localizador GPS', 0, '', HOJE_EM_DIA],
  ['Mapa e bússola', 0, '', '*'],
  ['Garrafa de uísque', 0, 'Para depois', '*'],
];

export const armaNova = (modelo: ModeloDeArma): Arma => ({
  id: novoId(),
  n: modelo.n,
  sk: modelo.sk,
  d: modelo.d,
  le: modelo.le,
  al: modelo.al,
  mu: modelo.mu,
  mm: modelo.mu,
  pe: modelo.pe,
});

export const danoEmTexto = (dano: string, extra: string) =>
  dano.replace(
    '+DX',
    extra === '0' ? '' : extra[0] === '-' ? ` − ${extra.slice(1)}` : ` + ${extra}`,
  );
