/* O que se faz com cada item da mochila. */
import { comCoragem, comecaOutra, feridasDe, semMazela } from './automacao';
import {
  acende,
  achaItem,
  carrega,
  comPeNoItem,
  danoDoItem,
  ehLuz,
  faltaPara,
  gastaUso,
  mudaItem,
  nomeNoCatalogo,
  presoNoCorpo,
  protecaoDoItem,
  quebrado,
  recarrega,
  semGuarda,
  tipoDe,
  tirosDoItem,
  usosDoItem,
} from './itens';
import {
  comDanoFeito,
  comPe,
  FALHAS_DA_PROTESE,
  NOME_DA_REGIAO,
  soltaArma,
  somaDoDano,
} from './regras';
import { useRolagem } from './Rolagem';
import type { Ficha, Item } from './tipos';
import { Janela, useFicha, usePalco } from './ui';
import { useAcao, useCura } from './Vida';

/** O Estresse de um item: o da região, se está no corpo; senão, o que ele já sofreu. */
export const estresseDo = (s: Ficha, item: Item) =>
  item.em
    ? { c: s.estresse[item.em].c, m: s.estresse[item.em].m }
    : { c: item.dm - item.dc, m: item.dm };
export const mudaEstresse = (s: Ficha, i: number, quanto: number): Ficha => {
  const em = s.inv.at(i)?.em;
  return em ? comPe(s, em, quanto) : comPeNoItem(s, i, quanto);
};

/** Escolhe em qual item da mochila. */
function QualItem({
  t,
  vazio,
  serve,
  detalhe,
  aplica,
}: {
  t: string;
  vazio: string;
  serve: (item: Item) => boolean;
  detalhe: (item: Item) => string;
  aplica: (i: number) => void;
}) {
  const { s } = useFicha();
  const { close } = usePalco();
  const quais = s.inv.map((item, i) => ({ item, i })).filter(({ item }) => serve(item));
  return (
    <Janela t={t}>
      <p className="texto">{quais.length ? 'Em qual?' : vazio}</p>
      <div className="alvos">
        {quais.map(({ item, i }) => (
          <button
            key={i}
            className="alvo"
            onClick={() => {
              close();
              aplica(i);
            }}
          >
            <b>{item.n || 'item'}</b>
            <span>{detalhe(item)}</span>
          </button>
        ))}
      </div>
    </Janela>
  );
}

const CONSERTO = 5;

interface Acao {
  n: string;
  faz: () => void;
  /** Por que não dá agora. */
  nao?: string | false;
  forte?: boolean;
}

/** Os botões de um item. */
export function useUsosDo(i: number): Acao[] {
  const { s } = useFicha();
  const { open, toast } = usePalco();
  const { solta } = useRolagem();
  const acao = useAcao();
  const curar = useCura();
  const item = i < 0 ? undefined : s.inv.at(i);
  if (!item) return [];
  const nome = item.n || 'item';
  const cat = nomeNoCatalogo(item);
  const tipo = tipoDe(item);
  const resta = usosDoItem(item)?.resta ?? 0;
  const pa = Number(/\((\d)PA\)/.exec(item.ef)?.[1] ?? 0);
  const semUso = (quantos: number) => resta < quantos && `Pede ${quantos} usos`;
  const gasta =
    (quantos = 1) =>
    (antes: Ficha) =>
      gastaUso(antes, i, quantos);
  const usa = (recado: string) => acao('uso', pa, gasta(), recado);
  const temMunicao = achaItem(s, 'Munição') >= 0;
  const estresse = (cada: Item) => {
    const { c, m } = estresseDo(s, cada);
    return `Estresse ${c}/${m}`;
  };

  const doCatalogo: Record<string, Acao[]> = {
    Estimulante: [
      {
        n: 'Usar em mim: +1 Coragem',
        faz: () => acao('uso', pa, (antes) => comCoragem(gasta()(antes), 1), '+1 Coragem'),
      },
      { n: 'Dar a outra Persona', faz: () => usa('Diga à mesa: +1 Coragem') },
    ],
    Ração: [
      {
        n: 'Comer: recupera 5 PE',
        faz: () => curar({ t: nome, pe: 5, pa, gasta: gasta(), alimento: true }),
      },
    ],
    'Kit de Primeiros Socorros': [
      {
        n: 'Curar 10 PE (3 usos)',
        faz: () => curar({ t: nome, pe: 10, pa, gasta: gasta(3) }),
        nao: semUso(3),
      },
      {
        n: `Tirar 1 Ferida (1 uso)`,
        faz: () =>
          acao('uso', pa, (antes) => semMazela(gasta()(antes), 'ferida'), 'Ferida tratada'),
        nao: !feridasDe(s) && 'Você não tem Ferida',
      },
      {
        n: 'Tirar Náusea (1 uso)',
        faz: () => acao('uso', pa, (antes) => semMazela(gasta()(antes), 'nausea'), 'Náusea passou'),
        nao: !s.maz.nausea && 'Você não tem Náusea',
      },
      { n: 'Tratar outra Persona (1 uso)', faz: () => usa('Diga à mesa: tira Ferida ou Náusea') },
    ],
    'Kit de Ferramentas': [
      {
        n: `Consertar ${CONSERTO} PE (1 uso)`,
        faz: () =>
          open(
            <QualItem
              t="Consertar"
              vazio="Nenhum equipamento está com Estresse."
              serve={(cada) => estresseDo(s, cada).c > 0}
              detalhe={estresse}
              aplica={(qual) =>
                acao(
                  'conserto',
                  pa,
                  // Primeiro conserta: gastar o último uso tira o Kit e muda os lugares.
                  (antes) => gasta()(mudaEstresse(antes, qual, -CONSERTO)),
                  `${s.inv[qual].n}: consertou`,
                )
              }
            />,
          ),
      },
      {
        n: 'Tirar 1 falha da prótese (2 usos)',
        faz: () =>
          open(
            <QualItem
              t="Prótese"
              vazio="Nenhuma prótese tem Falha Extrema."
              serve={(cada) => !!cada.fe}
              detalhe={({ fe = 0 }) => `${fe} de ${FALHAS_DA_PROTESE} falhas`}
              aplica={(qual) =>
                acao(
                  'conserto',
                  pa,
                  (antes) =>
                    gasta(2)(
                      mudaItem(antes, qual, (cada) => ({
                        ...cada,
                        fe: Math.max(0, (cada.fe ?? 0) - 1),
                      })),
                    ),
                  'Uma falha a menos',
                )
              }
            />,
          ),
        nao: semUso(2),
      },
    ],
    Munição: [
      {
        n: 'Recarregar uma arma',
        faz: () =>
          open(
            <QualItem
              t="Recarregar"
              vazio="Nenhuma arma de projétil precisa de recarga."
              serve={(cada) => {
                const tiros = tirosDoItem(cada);
                return !!tiros && tiros.resta < tiros.total;
              }}
              detalhe={(cada) => `${tirosDoItem(cada)?.resta} de ${tirosDoItem(cada)?.total}`}
              aplica={(qual) =>
                acao(
                  'recarga',
                  2,
                  (antes) => recarrega(antes, qual),
                  `${s.inv[qual].n}: recarga feita`,
                )
              }
            />,
          ),
      },
    ],
    Combustível: [
      {
        n: 'Acender uma luz',
        faz: () =>
          open(
            <QualItem
              t="Acender"
              vazio="Você não tem Fonte de Luz."
              serve={ehLuz}
              detalhe={({ ac = 0 }) => (ac ? `acesa, ${ac} rodadas` : 'apagada')}
              aplica={(qual) =>
                acao('luz', 2, (antes) => acende(antes, qual), `${s.inv[qual].n}: luz acesa`)
              }
            />,
          ),
      },
    ],
    Fogueira: [
      {
        n: 'Acender e descansar',
        faz: () =>
          acao(
            'uso',
            0,
            (antes) => comecaOutra(gasta()(antes), 'Descanso'),
            'Descanso: os usos voltaram',
          ),
      },
    ],
  };

  const tiros = tirosDoItem(item);
  const dano = danoDoItem(item);
  const lista: Acao[] = [...(doCatalogo[cat] ?? [])];
  if (tipo === 'bomba') {
    lista.push({
      n: dano ? `Jogar: ${dano} PE` : 'Jogar',
      faz: () => {
        if (usa(`${nome}: um uso`) && dano) solta(`Dano, ${nome}`, dano);
      },
      forte: true,
    });
  } else if (!doCatalogo[cat] && usosDoItem(item)) {
    lista.push({ n: 'Usar', faz: () => usa(`${nome}: um uso`) });
  }
  if (dano && tipo !== 'bomba' && !quebrado(item)) {
    const soma = somaDoDano(s, item);
    lista.push({
      n: `Rolar dano: ${dano}+${soma}`,
      faz: () => {
        solta(`Dano, ${nome}`, `${dano}+${soma}`);
        if (comDanoFeito(s) !== s) acao('dano', 0, comDanoFeito);
      },
    });
  }
  if (tiros) {
    lista.push({
      n: `Recarregar (${tiros.resta}/${tiros.total})`,
      faz: () => acao('recarga', 2, (antes) => recarrega(antes, i), `${nome}: recarga feita`),
      nao:
        tiros.resta === tiros.total
          ? 'Já está carregada'
          : !temMunicao && 'Falta Munição na mochila',
    });
  }
  if (ehLuz(item)) {
    lista.push(
      item.ac
        ? {
            n: 'Apagar',
            faz: () =>
              acao('luz', 0, (antes) => mudaItem(antes, i, ({ ac: _, ...resto }) => resto)),
          }
        : {
            n: 'Acender (1 Combustível)',
            faz: () => acao('luz', 2, (antes) => acende(antes, i), `${nome}: luz acesa`),
            nao: achaItem(s, 'Combustível') < 0 && 'Falta Combustível na mochila',
          },
    );
  }
  if (tipo === 'escudo' && item.eq && !quebrado(item)) {
    lista.push(
      item.gu
        ? {
            n: 'Baixar o escudo',
            faz: () => acao('guarda', 0, (antes) => mudaItem(antes, i, semGuarda)),
          }
        : {
            n: `Prontidão: +${protecaoDoItem(item) * 2} Proteção`,
            faz: () =>
              acao(
                'guarda',
                2,
                (antes) => mudaItem(antes, i, (cada) => ({ ...cada, gu: true })),
                'O PE vai para o escudo até o próximo turno',
              ),
          },
    );
  }
  if (item.na) {
    const { na } = item;
    lista.push({
      n: 'Tirar da prótese',
      faz: () => acao('pegar', 0, (antes) => soltaArma(antes, na), `${nome}: na mochila`),
    });
  }
  if (!presoNoCorpo(item)) {
    lista.push({
      n: item.eq ? 'Guardar na mochila' : tipo === 'veste' ? 'Vestir' : 'Carregar à mão',
      faz: () => {
        const falta = !item.eq && faltaPara(s, item);
        acao(
          'pegar',
          2,
          (antes) => carrega(antes, i, !item.eq),
          `${nome}: ${item.eq ? 'na mochila' : 'à mão'}`,
        );
        if (falta) toast(`${falta} para usar ${nome}`);
      },
      forte: !item.eq && item.dm > 0,
    });
  }
  return lista;
}

/** Onde o item está, em palavras. */
export const lugarDo = (item: Item) =>
  item.em
    ? `No lugar: ${NOME_DA_REGIAO[item.em]}`
    : item.na
      ? `Embutida na prótese: ${NOME_DA_REGIAO[item.na]}`
      : item.amparo
        ? 'Amparo: uma região do corpo'
        : item.eq
          ? 'Carregado, não ocupa espaço'
          : 'Guardado na mochila';
