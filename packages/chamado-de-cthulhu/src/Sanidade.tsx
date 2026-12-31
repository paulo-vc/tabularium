import type { Ficha, Trauma } from './tipos';
import { useState } from 'react';
import { useRolagem } from './Rolagem';
import { rolaFormula } from './dados';
import {
  TERMOS,
  TIPOS_DE_TRAUMA,
  encaraGatilho,
  entraEmColapso,
  novoColapso,
  novoTrauma,
  saiDoColapso,
  trataTrauma,
} from './mente';
import { SURTOS } from './textos';
import { BotaoIcone, Campo, Janela, Numero, Texto, useFicha } from './ui';

export function FaixaDeColapso() {
  const { s, up } = useFicha();
  const colapso = s.col;
  const gatilhos = s.trm.filter(
    (trauma) => trauma.on && (!colapso || !colapso.n.startsWith(trauma.n)),
  );
  if (!colapso && !gatilhos.length) {
    return null;
  }
  const passaUma = () =>
    up('colapso', (antes) =>
      antes.col && antes.col.q > 1
        ? { ...antes, col: { ...antes.col, q: antes.col.q - 1 } }
        : saiDoColapso(antes),
    );
  return (
    <div className="fxa" role="status">
      {colapso && (
        <div>
          <span className="flex-1 min-w-[180px]">
            <b>
              {'Em colapso. '}
              {colapso.n}
            </b>
            {colapso.x && <span className="block">{colapso.x}</span>}
          </span>
          <span className="fxq">
            {colapso.q} {colapso.q === 1 ? colapso.u.replace(/s$/, '') : colapso.u}
          </span>
          <button className="b s" onClick={passaUma}>
            Passou uma
          </button>
          <button className="b s" onClick={() => up('colapso', saiDoColapso)}>
            Acabou
          </button>
        </div>
      )}
      {gatilhos.map((trauma) => (
        <div key={trauma.id}>
          <span className="flex-1 min-w-[180px]">
            <b>{trauma.n}.</b> {TERMOS.on}.
          </span>
          <button
            className="b s"
            onClick={() =>
              up('gatilho', (antes) => ({
                ...antes,
                trm: antes.trm.map((trauma2) =>
                  trauma2.id === trauma.id ? { ...trauma2, on: undefined } : trauma2,
                ),
              }))
            }
          >
            Passou
          </button>
        </div>
      ))}
    </div>
  );
}

function JanelaDeColapso() {
  const { s, up, close } = useFicha();
  const [sozinho, setSozinho] = useState(false);
  const rola = (qual?: number) => {
    const colapso = novoColapso(qual, sozinho);
    up('colapso', (antes) => entraEmColapso(antes, colapso));
    close();
  };
  return (
    <Janela
      t="Colapso"
      w={620}
      foot={
        <button className="b p" onClick={() => rola()}>
          Rolar
        </button>
      }
    >
      <div className="flex gap-1.5 mb-3">
        {(
          [
            [false, 'No meio da cena'],
            [true, 'Sozinho ou depois'],
          ] as const
        ).map(([chave, nome]) => (
          <button
            key={String(nome)}
            className={`b s${sozinho === chave ? ' sel' : ''}`}
            aria-pressed={sozinho === chave}
            onClick={() => setSozinho(chave)}
          >
            {nome}
          </button>
        ))}
      </div>
      <p className="dim2 mb-2">
        {'Role, ou escolha com o '}
        {TERMOS.mestre}.{s.col ? ' O que está em andamento é trocado.' : ''}{' '}
        {sozinho ? 'Dura horas.' : 'Dura rodadas.'}
      </p>
      <div className="grid sm:grid-cols-2 gap-1.5">
        {SURTOS.map(([nome, efeito], i) => (
          <button key={nome} className="opt" onClick={() => rola(i)}>
            <span>
              <b>{nome}</b>
              <span className="block dim2 text-[.92rem]">{efeito}</span>
            </span>
          </button>
        ))}
      </div>
    </Janela>
  );
}

function JanelaDeTrauma({ t }: { t?: Trauma }) {
  const { s, up, close } = useFicha();
  const [trauma, setTrauma] = useState<Trauma>(t ?? novoTrauma('', ''));
  const muda = (b: Partial<Trauma>) => setTrauma({ ...trauma, ...b });
  const usa = (nome: string) => {
    const pronto = novoTrauma(nome, trauma.o);
    setTrauma({ ...trauma, n: nome, g: pronto.g, e: pronto.e });
  };
  const tipos = TIPOS_DE_TRAUMA.map((item) => item[0]);
  const [tipo, setTipo] = useState(tipos[0]);
  const prontos = TIPOS_DE_TRAUMA.find((item) => item[0] === tipo)?.[1] ?? [];
  return (
    <Janela
      t={t ? 'Editar trauma' : 'Novo trauma'}
      w={640}
      foot={
        <>
          {t && (
            <button
              className="b g mr-auto"
              onClick={() => {
                up('trauma', (antes) => ({
                  ...antes,
                  trm: antes.trm.filter((trauma) => trauma.id !== t.id),
                }));
                close();
              }}
            >
              Tirar
            </button>
          )}
          <button
            className="b p"
            disabled={!trauma.n.trim()}
            onClick={() => {
              up('trauma', (antes) => ({
                ...antes,
                trm: t
                  ? antes.trm.map((trauma2) => (trauma2.id === t.id ? trauma : trauma2))
                  : [...antes.trm, trauma],
              }));
              close();
            }}
          >
            Guardar
          </button>
        </>
      }
    >
      {!t && (
        <div className="mb-4">
          <div className="flex flex-wrap gap-1.5 mb-2">
            {tipos.map((tipo2) => (
              <button
                key={tipo2}
                className={`b s${tipo === tipo2 ? ' sel' : ''}`}
                aria-pressed={tipo === tipo2}
                onClick={() => setTipo(tipo2)}
              >
                {tipo2}
              </button>
            ))}
            <button
              className="b s p ml-auto"
              onClick={() => {
                const novos = prontos.filter(
                  (item) => !s.trm.some((trauma) => trauma.n === item[0]),
                );
                const lista = novos.length ? novos : prontos;
                usa(lista[Math.floor(Math.random() * lista.length)][0]);
              }}
            >
              Sortear
            </button>
          </div>
          <div className="flex flex-wrap gap-1.5 max-h-[180px] overflow-auto">
            {prontos.map(([nome]) => (
              <button
                key={nome}
                className={`b s${trauma.n === nome ? ' sel' : ''}`}
                onClick={() => usa(nome)}
              >
                {nome}
              </button>
            ))}
          </div>
        </div>
      )}
      <div className="grid sm:grid-cols-2 gap-2">
        <Campo l="Nome">
          <Texto v={trauma.n} on={(valor) => muda({ n: valor })} />
        </Campo>
        <Campo l="De onde veio">
          <Texto v={trauma.o} on={(valor) => muda({ o: valor })} />
        </Campo>
        <Campo l="Gatilho" className="sm:col-span-2">
          <Texto v={trauma.g} on={(valor) => muda({ g: valor })} />
        </Campo>
        <Campo l="O que acontece" className="sm:col-span-2">
          <Texto area rows={2} v={trauma.e} on={(valor) => muda({ e: valor })} />
        </Campo>
        {t && (
          <Campo l="Situação">
            <select
              value={trauma.st}
              onChange={(evento) =>
                muda({
                  st: evento.target.value as Trauma['st'],
                  ...(evento.target.value !== 'a' ? { on: undefined } : {}),
                })
              }
            >
              <option value="a">Ativo</option>
              <option value="r">Em remissão</option>
              <option value="c">Superado</option>
            </select>
          </Campo>
        )}
        {t && (
          <Campo l="Tratamentos">
            <Numero v={trauma.t} max={99} on={(valor) => muda({ t: valor })} />
          </Campo>
        )}
      </div>
    </Janela>
  );
}

export function Traumas() {
  const { s, up, open, toast } = useFicha();
  const rola = (
    regra: (ficha: Ficha, id: string) => { s: Ficha; m: string },
    motivo: string,
    id: string,
  ) => {
    const saiu = regra(s, id);
    up(motivo, () => saiu.s);
    toast(saiu.m);
  };
  const SITUACAO = { a: 'ativo', r: 'em remissão', c: 'superado' };
  return (
    <section className="pan">
      <div className="pt flex-wrap">
        <h2>Colapso e traumas</h2>
        <button className="b s" onClick={() => open(<JanelaDeColapso />)}>
          Colapso
        </button>
        <button className="b s p" onClick={() => open(<JanelaDeTrauma />)}>
          Novo trauma
        </button>
      </div>
      {[...s.trm]
        .sort((a, b) => 'arc'.indexOf(a.st) - 'arc'.indexOf(b.st))
        .map((trauma) => (
          <div key={trauma.id} className={`trm ${trauma.st}`}>
            <div className="flex items-start gap-2">
              <div className="flex-1 min-w-0">
                <b>{trauma.n}</b>{' '}
                <span className="dim text-[.9rem]">
                  {SITUACAO[trauma.st]}
                  {trauma.t ? `, ${trauma.t} ${trauma.t === 1 ? 'tratamento' : 'tratamentos'}` : ''}
                </span>
              </div>
              <BotaoIcone
                n="lapis"
                t={`Editar ${trauma.n}`}
                on={() => open(<JanelaDeTrauma t={trauma} />)}
              />
            </div>
            {trauma.st !== 'c' && (
              <>
                {trauma.g && (
                  <p className="dim2">
                    <b>Gatilho:</b> {trauma.g}
                  </p>
                )}
                {trauma.e && <p className="dim2">{trauma.e}</p>}
              </>
            )}
            {trauma.o && (
              <p className="dim text-[.9rem]">
                {'Veio de: '}
                {trauma.o}
              </p>
            )}
            {trauma.st !== 'c' && (
              <div className="flex flex-wrap gap-1.5 mt-2">
                <button
                  className="b s"
                  disabled={!!trauma.on}
                  onClick={() => rola(encaraGatilho, 'gatilho', trauma.id)}
                >
                  Encarou o gatilho
                </button>
                <button className="b s" onClick={() => rola(trataTrauma, 'tratamento', trauma.id)}>
                  {TERMOS.trata}
                </button>
              </div>
            )}
          </div>
        ))}
      {!s.trm.length && (
        <p className="dim">Nenhum trauma. Eles entram sozinhos quando a Sanidade quebra.</p>
      )}
      {s.trm.some((trauma) => trauma.st !== 'c') && (
        <p className="dim text-[.88rem] mt-3">{TERMOS.aj}</p>
      )}
    </section>
  );
}

export function TesteDeSanidade() {
  const { s, c, up, close, open } = useFicha();
  const { teste } = useRolagem();
  const [sePassar, setSePassar] = useState('0');
  const [seFalhar, setSeFalhar] = useState('1d6');
  const EXEMPLOS = [
    ['0', '1d3', 'Achar um corpo'],
    ['0', '1d4', 'Ver alguém morrer'],
    ['1', '1d6', 'Amigo morto'],
    ['1', '1d8', 'Algo que não devia existir'],
    ['1d6', '1d20', 'Algo enorme e errado'],
    ['1d10', '1d100', 'Um dos grandes'],
  ];
  const rola = () => {
    close();
    teste({
      n: 'Sanidade',
      k: s.san,
      livre: true,
      fim: (nivel) => {
        const formula = nivel >= 2 ? sePassar : seFalhar;
        const perda = nivel === 0 ? rolaFormula(seFalhar, '0', true).t : rolaFormula(formula).t;
        const sobra = Math.max(0, s.san - perda);
        const quinto = s.dia - sobra >= Math.max(1, Math.floor(s.dia / 5));
        up('Sanidade', (antes) => ({
          ...antes,
          san: sobra,
          fl: { ...antes.fl, indef: antes.fl.indef || (perda > 0 && quinto) },
        }));
        open(
          <ResultadoDaSanidade
            p={perda}
            n={sobra}
            ind={perda > 0 && quinto && !s.fl.indef}
            g={nivel}
          />,
        );
      },
    });
  };
  return (
    <Janela
      t="Teste de Sanidade"
      w={520}
      foot={
        <button className="b p" onClick={rola}>
          {'Rolar contra '}
          {s.san}
        </button>
      }
    >
      <div className="grid grid-cols-2 gap-2">
        <Campo l="Perde se passar">
          <Texto v={sePassar} on={setSePassar} />
        </Campo>
        <Campo l="Perde se falhar">
          <Texto v={seFalhar} on={setSeFalhar} />
        </Campo>
      </div>
      <div className="grid gap-1.5 mt-3">
        {EXEMPLOS.map(([passar, falhar, caso]) => (
          <button
            key={caso}
            className={`opt${sePassar === passar && seFalhar === falhar ? ' sel' : ''}`}
            onClick={() => {
              setSePassar(passar);
              setSeFalhar(falhar);
            }}
          >
            <b className="w-24 flex-none">
              {passar}/{falhar}
            </b>
            <span className="dim2">{caso}</span>
          </button>
        ))}
      </div>
      <p className="dim text-[.88rem] mt-3">
        {'Máximo agora: '}
        {c.sanM}
        {'. No começo do dia você tinha '}
        {s.dia}.
      </p>
    </Janela>
  );
}

function ResultadoDaSanidade({ p, n, ind, g }: { p: number; n: number; ind: boolean; g: number }) {
  const { s, up, close, open } = useFicha();
  const { teste } = useRolagem();
  const [testou, setTestou] = useState(false);
  const [sozinho, setSozinho] = useState(false);
  const colapsa = () => {
    const colapso = novoColapso(undefined, sozinho);
    up('colapso', (antes) => entraEmColapso(antes, colapso));
    setTestou(true);
  };
  return (
    <Janela
      t={p ? `Perdeu ${p} de Sanidade` : 'Segurou a barra'}
      w={520}
      foot={
        <button className="b p" onClick={close}>
          Pronto
        </button>
      }
    >
      <div className="grid gap-3">
        <p>
          {g === 0 ? 'Falha crítica: perdeu o máximo. ' : ''}
          {'Agora está com '}
          <b>{n}</b>.
        </p>
        {n === 0 && (
          <p>
            <b>Sanidade zero.</b>
            {' O investigador está perdido para sempre e passa para o Guardião.'}
          </p>
        )}
        {p >= 5 && n > 0 && !testou && !s.fl.temp && (
          <div className="cd">
            <p>
              Perdeu 5 ou mais de uma vez. Teste INT: se passar, entendeu o que viu, e o colapso vem
              na hora.
            </p>
            <button
              className="b s mt-2"
              onClick={() =>
                teste({
                  n: 'INT',
                  k: s.a.int,
                  livre: true,
                  fim: (nivel) => {
                    if (nivel >= 2) {
                      up('insanidade', (antes) => ({ ...antes, fl: { ...antes.fl, temp: true } }));
                      colapsa();
                    } else {
                      setTestou(true);
                    }
                  },
                })
              }
            >
              {'Testar INT '}
              {s.a.int}
            </button>
          </div>
        )}
        {ind && n > 0 && (
          <div className="cd">
            <p>
              <b>Insanidade indefinida.</b>
              {
                ' Perdeu um quinto ou mais no mesmo dia. Já marquei na ficha, e isso deixa um trauma.'
              }
            </p>
            <button className="b s mt-2" onClick={() => open(<JanelaDeTrauma />)}>
              Escolher o trauma
            </button>
          </div>
        )}
        {(s.fl.temp || s.fl.indef || ind) && n > 0 && !s.col && (
          <div className="cd">
            <label className="flex items-center gap-2 mb-2">
              <input
                type="checkbox"
                checked={sozinho}
                onChange={(evento) => setSozinho(evento.target.checked)}
              />
              Está sozinho (dura horas)
            </label>
            <button className="b s" onClick={colapsa}>
              Rolar um colapso
            </button>
          </div>
        )}
        {s.col && n > 0 && (
          <p className="cd" role="status">
            <b>
              {'Colapso: '}
              {s.col.n}.
            </b>{' '}
            {s.col.x}
            {' Dura '}
            {s.col.q} {s.col.q === 1 ? s.col.u.replace(/s$/, '') : s.col.u}. Está na faixa do alto
            da ficha.
          </p>
        )}
      </div>
    </Janela>
  );
}
