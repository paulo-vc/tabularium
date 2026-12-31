/* As Habilidades usadas no palco: os botões, o que acontece no alvo e o preparo das outras. */
import { useState, type ReactNode } from 'react';
import {
  comMazelas,
  cura,
  curaIgual,
  custoEmPa,
  dificuldade,
  quantoCura,
  semMazela,
} from './automacao';
import { distancia } from './cena';
import { temDado } from './dados';
import type { Golpe } from './Golpes';
import {
  habilidadesDe,
  noPalcoDe,
  temBotaoNoPalco,
  temNoPalco,
  type HabilidadeNoPalco,
} from './habilidades';
import { bonusDe, comPe, contas, metade } from './regras';
import { useRolagem } from './Rolagem';
import { MAZELAS } from './textos';
import type { CenaNoPalco, Ficha, Figurante, HabilidadePreparada, Jogada } from './tipos';
import { ContextoDaFicha, ContextoDoPalco, Janela, Numero, Texto, usePalco } from './ui';
import { comUsos, usosDe } from './usos';
import { UsarHabilidade } from './Vida';

/** Quem está agindo: a figura dela, a ficha e como ela joga. */
export interface QuemUsa {
  meu: Figurante;
  cena: CenaNoPalco;
  s: Ficha;
  up: (motivo: string, muda: (antes: Ficha) => Ficha) => void;
  joga: (jogada: Jogada) => void;
}

/** Os PA e o uso da Habilidade. */
const semPaEUso = (antes: Ficha, n: string, pa: number): Ficha => {
  const uso = usosDe(antes, contas(antes), n);
  const com = uso ? comUsos(antes, uso.chave, (antes.usos?.[uso.chave] ?? 0) + 1) : antes;
  return { ...com, pa: { ...com.pa, c: Math.max(0, com.pa.c - custoEmPa(antes, pa)) } };
};

/** Usa a Habilidade em alguém. Quem está na outra ficha muda pela jogada; a de quem usa, aqui. */
export function useNoPalco() {
  const { solta, testa } = useRolagem();
  const { open, close, toast } = usePalco();
  return ({ meu, cena, s, up, joga }: QuemUsa, hab: HabilidadeNoPalco, um?: Figurante) => {
    const { n: g, efeito } = hab;
    const paga = (mais: (antes: Ficha) => Ficha = (antes) => antes) =>
      up('usos', (antes) => mais(semPaEUso(antes, g, hab.pa)));
    const emMim = um?.id === meu.id;

    if (efeito.t === 'cura') {
      const curaEm = (quais: readonly Figurante[], pe: number, repete?: number) => {
        const outros = quais.filter(({ id }) => id !== meu.id).map(({ id }) => id);
        paga((antes) => {
          const minha = quais.length > outros.length;
          const f = minha ? cura(antes, curaIgual(antes, quantoCura(antes, pe), true)) : antes;
          const { esperanca: _, ...resto } = f;
          return {
            ...resto,
            ...(repete ? { esperanca: repete } : {}),
            ...(outros.length ? { curado: (antes.curado ?? 0) + pe * outros.length } : {}),
          };
        });
        if (outros.length) joga({ t: 'curar', para: outros, pe, g });
        toast(`${g}: ${pe} PE`);
      };
      const pe = solta(g, efeito.d, !temDado(efeito.d));
      if (hab.todos) {
        const nossos = cena.quem.filter(({ lado, lugar }) => lado === meu.lado && lugar > 0);
        return curaEm(nossos, pe, REPETE[g]);
      }
      if (!um) return;
      const outro =
        g === 'Ajudar os Necessitados' && pe > 1
          ? cena.quem.filter(
              (cada) =>
                cada.id !== um.id &&
                cada.id !== meu.id &&
                cada.lado === meu.lado &&
                cada.lugar > 0 &&
                distancia(meu, cada) <= 1,
            )
          : [];
      if (!outro.length) return curaEm([um], pe);
      return open(
        <Janela t={g}>
          <p className="texto">Recupera {pe} PE. Em quem?</p>
          <div className="linha">
            <button
              className="tbtn forte"
              onClick={() => {
                curaEm([um], pe);
                close();
              }}
            >
              Só em {um.n}
            </button>
            {outro.map((cada) => (
              <button
                key={cada.id}
                className="tbtn"
                onClick={() => {
                  curaEm([um, cada], metade(pe));
                  close();
                }}
              >
                Dividir com {cada.n}: {metade(pe)} em cada
              </button>
            ))}
          </div>
        </Janela>,
      );
    }
    if (!um) return;

    /** Escolhe a Mazela que entra ou sai. */
    const marca = (quais: readonly string[], poe: boolean, jaPagou: boolean) => {
      const aplica = (k: string) => {
        const muda = (antes: Ficha) =>
          !emMim ? antes : poe ? comMazelas(antes, [k]) : semMazela(antes, k);
        if (jaPagou) {
          if (emMim) up('mazela', muda);
        } else paga(muda);
        if (!emMim) joga({ t: 'marcar', para: um.id, k, poe, g });
      };
      if (poe && quais.length === 1) return aplica(quais[0]!);
      open(
        <Janela t={g}>
          <p className="texto">
            {quais.length
              ? poe
                ? `Qual Mazela ${um.n} recebe?`
                : `Qual Mazela sai de ${um.n}?`
              : `${um.n} não tem Mazela que isso tire.`}
          </p>
          <div className="linha">
            {MAZELAS.filter(({ k }) => quais.includes(k)).map(({ k, n }) => (
              <button
                key={k}
                className="tbtn"
                onClick={() => {
                  aplica(k);
                  close();
                }}
              >
                {n}
              </button>
            ))}
          </div>
        </Janela>,
      );
    };
    const faz = () => {
      if (efeito.t === 'poe') marca(efeito.quais, true, !!hab.teste);
      if (efeito.t === 'protege') {
        joga({ t: 'proteger', para: um.id, prot: efeito.quanto, g });
      }
      if (efeito.t === 'pega') {
        const prot = solta(g, '1d4');
        joga({ t: 'ferir', para: um.id, prot, pe: 0, g });
        up('usos', (antes) => comPe(antes, 'companhia', prot));
      }
    };
    if (hab.teste) {
      paga();
      const { especializado, valor } = bonusDe(s, 'duelo');
      return testa({
        n: `Duelo, ${g}`,
        zona: dificuldade(s, 'outro').zona,
        esp: especializado,
        mais: valor - (especializado ? 2 : 0),
        dona: { s, up },
        fim: { disputa: hab.teste === 'disputa', faz },
      });
    }
    if (efeito.t === 'tira') {
      const quais = MAZELAS.filter(({ k, n }) => um.maz.includes(n) && k !== 'noescuro');
      return marca(
        quais.map(({ k }) => k),
        false,
        false,
      );
    }
    if (efeito.t === 'apoio') {
      paga();
      return joga({ t: 'apoiar', para: um.id, x: efeito.x, g });
    }
    if (efeito.t === 'dano' || efeito.t === 'protecao') {
      const dano = efeito.t === 'dano';
      if (dano && !efeito.direto && !um.aberto) {
        return toast(`${um.n} ainda tem Proteção: tire ela antes.`);
      }
      const quanto = solta(`${g} em ${um.n}`, efeito.d, !temDado(efeito.d));
      paga();
      return joga({
        t: 'ferir',
        para: um.id,
        prot: dano ? 0 : quanto,
        pe: dano ? quanto : 0,
        g,
        ...(dano && efeito.direto ? { direto: true } : {}),
      });
    }
    faz();
  };
}
/** A cura volta nos próximos turnos, sem PA. */
const REPETE: Record<string, number> = { 'Última Esperança': 2 };

const resumo = ({ efeito, al, todos }: HabilidadeNoPalco) =>
  [
    efeito.t === 'dano'
      ? `${efeito.d} PE`
      : efeito.t === 'protecao'
        ? `−${efeito.d} Proteção`
        : efeito.t === 'cura'
          ? `cura ${efeito.d} PE`
          : efeito.t === 'tira'
            ? 'tira uma Mazela'
            : efeito.t === 'poe'
              ? 'põe uma Mazela'
              : efeito.t === 'protege'
                ? `+${efeito.quanto} Proteção`
                : efeito.t === 'pega'
                  ? '−1d4 Proteção'
                  : 'age sem PA',
    todos ? 'em todos' : al ? `alcance ${al}` : 'sem limite de alcance',
  ].join(', ');

/** Os botões das Habilidades, ao lado das armas. */
export function HabilidadesDaPersona({
  quem,
  golpe,
  arma,
  naVez,
}: {
  quem: QuemUsa;
  golpe: Golpe | null;
  arma: (golpe: Golpe | null) => void;
  /** É a vez dela: a Última Esperança pode repetir. */
  naVez: boolean;
}) {
  const { meu, s, up } = quem;
  const { open } = usePalco();
  const usa = useNoPalco();
  const c = contas(s);
  const todas = noPalcoDe(s);
  const outras = habilidadesDe(s).filter(({ n }) => !temBotaoNoPalco(s, n));
  const repete = todas.find(({ n }) => REPETE[n]);
  return (
    <div className="habilidades">
      <div className="sub">Habilidades</div>
      <div className="linha">
        {naVez && !!s.esperanca && repete && (
          <button
            className="golpe on"
            onClick={() => {
              const resta = (s.esperanca ?? 1) - 1;
              usa(
                {
                  ...quem,
                  // De graça: devolve o que a Habilidade gasta.
                  up: (motivo, muda) =>
                    up(motivo, (antes) => {
                      const { esperanca: _, ...depois } = muda(antes);
                      return {
                        ...depois,
                        pa: antes.pa,
                        ...(antes.usos ? { usos: antes.usos } : {}),
                        ...(resta > 0 ? { esperanca: resta } : {}),
                      };
                    }),
                },
                repete,
              );
            }}
          >
            <b>{repete.n}, de novo</b>
            <span>Sem PA. Repete mais {s.esperanca}×</span>
          </button>
        )}
        {todas.map(({ preparada, ...hab }) => {
          const uso = usosDe(s, c, hab.n);
          const custo = custoEmPa(s, hab.pa);
          const armada = golpe?.de === meu.id && golpe.hab?.n === hab.n;
          const trava = !meu.lugar
            ? 'Está na reserva.'
            : s.pa.c < custo
              ? `Precisa de ${custo} PA.`
              : uso && uso.gastos >= uso.total
                ? `Sem usos: volta por ${uso.volta}.`
                : undefined;
          return (
            <span key={hab.n} className="comAjuste">
              <button
                className={`golpe${armada ? ' on' : ''}`}
                aria-pressed={armada}
                disabled={!!trava}
                title={trava}
                onClick={() => {
                  if (hab.todos) return usa(quem, hab);
                  arma(
                    armada
                      ? null
                      : {
                          de: meu.id,
                          n: hab.n,
                          d: '',
                          al: hab.al,
                          hab,
                          ...(hab.emMim ? { emMim: true } : {}),
                        },
                  );
                }}
              >
                <b>
                  {hab.n} ({custo} PA)
                </b>
                <span>
                  {resumo(hab)}
                  {uso && ` · ${uso.total - uso.gastos} de ${uso.total} usos`}
                </span>
              </button>
              {preparada && (
                <button
                  className="x"
                  aria-label={`Mudar ${hab.n}`}
                  onClick={() => open(<Prepara s={s} up={up} qual={hab.n} />)}
                >
                  ✎
                </button>
              )}
            </span>
          );
        })}
        {outras.map(({ n }) => (
          <NaFolha key={n} n={n} />
        ))}
        <button className="espb largo" onClick={() => open(<Prepara s={s} up={up} />)}>
          + Preparar uma Habilidade
        </button>
      </div>
    </div>
  );
}

/** As que se usam como na folha. As passivas não têm botão. */
const NaFolha = ({ n }: { n: string }) => (
  <span className="naFolha">
    <UsarHabilidade n={n} comNome />
  </span>
);

const EFEITOS: readonly (readonly [HabilidadePreparada['ef'], string])[] = [
  ['dano', 'Causa PE'],
  ['protecao', 'Tira Proteção'],
  ['cura', 'Cura PE'],
  ['poe', 'Põe uma Mazela'],
  ['tira', 'Tira uma Mazela'],
];
const NOVA: HabilidadePreparada = { ef: 'dano', d: '1d6', pa: 2, al: '1' };

/** A pessoa diz o que a Habilidade dela faz, e ela ganha um botão no palco. */
function Prepara({ s, up, qual = '' }: Pick<QuemUsa, 's' | 'up'> & { qual?: string }) {
  const { close } = usePalco();
  const [n, setN] = useState(qual);
  const [dela, setDela] = useState(s.noPalco?.[qual] ?? NOVA);
  const muda = (parte: Partial<HabilidadePreparada>) => setDela({ ...dela, ...parte });
  const nomes = habilidadesDe(s).filter((cada) => !s.noPalco?.[cada.n]);
  const x = habilidadesDe(s).find((cada) => cada.n === n)?.x;
  const comNumero = dela.ef === 'dano' || dela.ef === 'protecao' || dela.ef === 'cura';
  const nome = n.trim().slice(0, 60);
  return (
    <Janela
      t="Habilidade no palco"
      pe={
        <>
          {qual && (
            <button
              className="tbtn perigo"
              onClick={() => {
                up('noPalco', (antes) => {
                  const { [qual]: _, ...resto } = antes.noPalco ?? {};
                  return { ...antes, noPalco: resto };
                });
                close();
              }}
            >
              Tirar do palco
            </button>
          )}
          <button
            className="tbtn forte"
            disabled={
              !nome || (comNumero && !/\d/.test(dela.d)) || (dela.ef === 'poe' && !dela.maz)
            }
            onClick={() => {
              up('noPalco', (antes) => {
                const { [qual]: _, ...resto } = antes.noPalco ?? {};
                return { ...antes, noPalco: { ...resto, [nome]: dela } };
              });
              close();
            }}
          >
            Guardar
          </button>
        </>
      }
    >
      <p className="texto">
        Diga o que ela faz. Depois é só tocar no botão dela e no alvo, e tudo entra sozinho.
      </p>
      <div className="linha">
        {nomes.map((cada) => (
          <button
            key={cada.n}
            className={`espb largo${cada.n === n ? ' on' : ''}`}
            aria-pressed={cada.n === n}
            onClick={() => setN(cada.n)}
          >
            {cada.n}
          </button>
        ))}
      </div>
      <Texto aria-label="Nome da Habilidade" placeholder="ou escreva o nome" v={n} on={setN} />
      {x && <p className="texto fraco">{x}</p>}
      <div className="linha" role="group" aria-label="O que ela faz">
        {EFEITOS.map(([ef, rotulo]) => (
          <button
            key={ef}
            className={`espb largo${dela.ef === ef ? ' on' : ''}`}
            aria-pressed={dela.ef === ef}
            onClick={() => muda({ ef })}
          >
            {rotulo}
          </button>
        ))}
      </div>
      <div className="linha">
        {comNumero && (
          <label className="mini">
            Quanto
            <Texto
              className="curto"
              aria-label="Quanto"
              placeholder="2d6+3"
              v={dela.d}
              on={(d) => muda({ d })}
            />
          </label>
        )}
        {dela.ef === 'poe' && (
          <select
            className="curto"
            aria-label="Qual Mazela"
            value={dela.maz ?? ''}
            onChange={(evento) => muda({ maz: evento.target.value })}
          >
            <option value="">qual Mazela</option>
            {MAZELAS.map(({ k, n: rotulo }) => (
              <option key={k} value={k}>
                {rotulo}
              </option>
            ))}
          </select>
        )}
        <label className="mini">
          PA
          <Numero
            className="curtinho"
            aria-label="PA"
            v={dela.pa}
            max={9}
            on={(pa) => muda({ pa })}
          />
        </label>
        <label className="mini">
          Alcance
          <Texto
            className="curtinho"
            aria-label="Alcance"
            placeholder="livre"
            v={dela.al}
            on={(al) => muda({ al })}
          />
        </label>
      </div>
      {dela.ef === 'dano' && (
        <button
          className={`espb largo${dela.direto ? ' on' : ''}`}
          aria-pressed={!!dela.direto}
          onClick={() => muda({ direto: !dela.direto })}
        >
          {dela.direto ? '✓ ' : ''}Passa pela Proteção
        </button>
      )}
    </Janela>
  );
}

/** O PE que acabou de causar em alguém: o que vem depois dele. */
export interface Causado {
  para: string;
  pe: number;
}
/** Depois de causar PE: Abrir Feridas soma a cura da Cena, e Sede de Sangue cura quem derrubou. */
export function Depois({
  quem: { cena, s, up, joga },
  causado,
  fim,
}: {
  quem: QuemUsa;
  causado: Causado;
  fim: () => void;
}) {
  const alvo = cena.quem.find(({ id }) => id === causado.para);
  if (!alvo) return null;
  const uso = usosDe(s, contas(s), 'Abrir Feridas');
  const custo = custoEmPa(s, 2);
  const abre =
    !alvo.caiu &&
    temNoPalco(s, 'Abrir Feridas') &&
    !!s.curado &&
    !!uso &&
    uso.gastos < uso.total &&
    s.pa.c >= custo;
  const sede = alvo.caiu && temNoPalco(s, 'Sede de Sangue') && contas(s).pe > 0;
  if (!abre && !sede) return null;
  const pe = quantoCura(s, causado.pe);
  return (
    <div className="recebe linha">
      <b className="tit cresce">
        {abre ? `Abrir Feridas em ${alvo.n}?` : `Sede de Sangue: você derrubou ${alvo.n}.`}
      </b>
      <button
        className="tbtn forte"
        onClick={() => {
          if (abre) {
            const mais = s.curado ?? 0;
            up('usos', (antes) => semPaEUso(antes, 'Abrir Feridas', 2));
            joga({ t: 'ferir', para: alvo.id, prot: 0, pe: mais, g: 'Abrir Feridas' });
          } else up('cura', (antes) => cura(antes, curaIgual(antes, pe)));
          fim();
        }}
      >
        {abre ? `+${s.curado} PE (${custo} PA)` : `Recuperar ${pe} PE`}
      </button>
      <button className="x" aria-label="Deixar para lá" onClick={fim}>
        ✕
      </button>
    </div>
  );
}

/** No palco é sempre combate: as que se usam como na folha também gastam PA aqui. */
export function NoCombate({
  s,
  up,
  children,
}: Pick<QuemUsa, 's' | 'up'> & { children: ReactNode }) {
  const palco = usePalco();
  const { tensao } = s;
  const emCombate = { ...s, tensao: true };
  const daqui = {
    s: emCombate,
    c: contas(emCombate),
    up: (motivo: string, muda: (antes: Ficha) => Ficha) =>
      up(motivo, (antes) => {
        const { tensao: _, ...depois } = muda({ ...antes, tensao: true });
        return tensao === undefined ? depois : { ...depois, tensao };
      }),
  };
  // As janelas abrem fora daqui, e levam a ficha junto.
  const open = (tela: ReactNode) =>
    palco.open(<ContextoDaFicha.Provider value={daqui}>{tela}</ContextoDaFicha.Provider>);
  return (
    <ContextoDoPalco.Provider value={{ ...palco, open }}>
      <ContextoDaFicha.Provider value={daqui}>{children}</ContextoDaFicha.Provider>
    </ContextoDoPalco.Provider>
  );
}
