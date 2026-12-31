/* A loja: banco de itens, compra e venda. */
import { useState } from 'react';
import {
  CATS,
  ITENS,
  PRE,
  RIQ,
  ROM,
  doBanco,
  gravaMeus,
  meus,
  pode,
  sobra,
  type Cat,
  type Ib,
} from './itens';
import { carga, medi, type F, type It } from './tipos';
import { descDe } from './descr';
import { Busca, Esc, Fd, Mod, Ps, Ric, Seg, Tx, hit, useApp } from './ui';
const tiraP = (it: It[], id: string) => it.filter((q) => q.id !== id);
/** Tirar um item devolve a armadura que ele dava. */
export const larga = (f: F, id: string, vende = false): F => {
  const q = f.it.find((z) => z.id === id);
  if (!q) return f;
  const b = vende && medi(f) ? (ITENS.find((z) => z.n === q.n)?.$ ?? 0) : 0;
  return { ...f, it: tiraP(f.it, id), pa: Math.max(0, f.pa - (q.ar ?? 0)), pc: f.pc + b };
};
export function Loja() {
  const { f: f0, up, toast } = useApp(),
    f = f0!,
    [ep, setEp] = useState<'m' | 'v'>(medi(f) ? 'v' : 'm'),
    [c, setC] = useState<Cat | 'Tudo' | 'Meus'>('Tudo'),
    [q, setQ] = useState(''),
    [mi, setMi] = useState(meus),
    [novo, setNovo] = useState(false),
    v = ep === 'v',
    sb = sobra(f),
    tudo = [
      ...mi.map((z) => ({ ...z, meu: true })),
      ...ITENS.filter((z) => (v ? z.v : z.m)).map((z) => ({ ...z, meu: false })),
    ],
    l = tudo.filter((z) =>
      q ? hit(q, z.n, z.x, z.c) : c === 'Tudo' ? true : c === 'Meus' ? z.meu : z.c === c,
    );
  const da = (z: Ib) => (v ? f.pc >= z.$ : pode(f, z.p)),
    leva = (z: Ib, paga: boolean) => {
      up('item', (x) => {
        const it = doBanco(z);
        if (!paga || v) delete it.p;
        return {
          ...x,
          it: [...x.it, it],
          pa: x.pa + (z.ar ?? 0),
          ...(paga && v ? { pc: x.pc - z.$ } : {}),
        } as F;
      });
      toast(paga ? `${z.n} comprado` : `${z.n} na ficha`);
    };
  return (
    <Mod
      t="Loja"
      w={1080}
      foot={
        <>
          <p className="flex-1">
            Carregando <b className={carga(f) > f.cap ? 'ca' : ''}>{carga(f)}</b> de {f.cap}
          </p>
          <button className="b" onClick={() => setNovo(!novo)}>
            {novo ? 'Ver a loja' : 'Criar item'}
          </button>
        </>
      }
    >
      {novo ? (
        <Novo
          v={v}
          fim={(z) => {
            const n = [z, ...mi.filter((y) => y.n !== z.n)];
            gravaMeus(n);
            setMi(n);
            setNovo(false);
            setC('Meus');
            toast('Item criado');
          }}
        />
      ) : (
        <div className="grid gap-4">
          {v ? (
            <div className="cx">
              <Ps
                l="Moedas na bolsa"
                v={f.pc}
                b={99999}
                on={(pc) => up('campo pc', (x) => ({ ...x, pc }) as F)}
              />
            </div>
          ) : (
            <div className="cx">
              <Esc
                l="Riqueza"
                o={RIQ.map((z, i) => [i + 1, z[0]] as const)}
                v={f.riq}
                on={(riq) => up('riqueza', (x) => ({ ...x, riq }) as F)}
              />
              <p className="di">{RIQ[f.riq - 1][1]}</p>
              <div className="rqs" role="group" aria-label="Compras que sobram por preço">
                {sb.map((n, i) => (
                  <span key={i} className={n > 0 ? 'on' : ''}>
                    <b>{ROM[i + 1]}</b>
                    {n > 60 ? '∞' : n}
                  </span>
                ))}
              </div>
              <p className="di">
                É quanto você ainda pode comprar nesta missão, por preço. Um espaço caro também
                compra coisa barata.
              </p>
            </div>
          )}
          <div className="lin">
            <Seg
              o={
                [
                  ['m', 'Moderno'],
                  ['v', 'Medieval'],
                ] as const
              }
              v={ep}
              on={setEp}
            />
            <Busca v={q} on={setQ} p="Buscar item" />
          </div>
          <div className="lin">
            {(['Tudo', ...CATS, 'Meus'] as const).map((z) => (
              <button
                key={z}
                className={`ch${!q && c === z ? ' on' : ''}`}
                onClick={() => {
                  setQ('');
                  setC(z);
                }}
              >
                {z}
              </button>
            ))}
          </div>
          {!l.length && (
            <p className="vaz">
              {c === 'Meus' ? 'O que você criar fica aqui.' : 'Nada com esse nome.'}
            </p>
          )}
          <div className="ljs">
            {l.map((z, i) => {
              const ok = da(z),
                tem = f.it.filter((y) => y.n === z.n);
              return (
                <article key={z.n + i} className={tem.length ? 'on' : ''}>
                  <header>
                    <b>{z.n}</b>
                    <span title={PRE[z.p]}>
                      {v
                        ? z.$
                          ? `${z.$} moedas`
                          : 'grátis'
                        : z.p
                          ? `Preço ${ROM[z.p]}`
                          : 'grátis'}
                    </span>
                  </header>
                  <small>
                    {z.c},{' '}
                    {z.e
                      ? `${String(z.e).replace('0.5', 'meio').replace('.', ',')} ${z.e > 1 ? 'espaços' : 'espaço'}`
                      : 'não ocupa espaço'}
                    {tem.length > 0 && `, você tem ${tem.length}`}
                  </small>
                  <div className="ric">
                    {z.x && <Ric t={`*${z.x[0].toUpperCase()}${z.x.slice(1)}*`} />}
                  </div>
                  {descDe(z) && <p className="dsc">{descDe(z)}</p>}
                  <div className="lin">
                    <button className="b s p" disabled={!ok} onClick={() => leva(z, true)}>
                      {ok ? 'Comprar' : v ? 'Falta moeda' : 'Sem compra'}
                    </button>
                    <button className="b s" onClick={() => leva(z, false)}>
                      Ganhar
                    </button>
                    {tem.length > 0 && (
                      <button
                        className="lk"
                        onClick={() => {
                          up('vender', (x) => larga(x, tem[tem.length - 1].id, true));
                          toast(`${z.n} vendido`);
                        }}
                      >
                        Vender
                      </button>
                    )}
                    {z.meu && (
                      <button
                        className="lk"
                        onClick={() => {
                          const n = mi.filter((y) => y.n !== z.n);
                          gravaMeus(n);
                          setMi(n);
                        }}
                      >
                        Apagar
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      )}
    </Mod>
  );
}
function Novo({ v, fim }: { v: boolean; fim: (q: Ib) => void }) {
  const [z, setZ] = useState<Ib>({
      n: '',
      c: 'Corpo a corpo',
      p: 1,
      e: 1,
      x: '',
      m: true,
      v: true,
      $: 5,
    }),
    [da, setDa] = useState(2),
    M = (o: Partial<Ib>) => setZ((q) => ({ ...q, ...o })),
    arma = z.c === 'Corpo a corpo' || z.c === 'À distância';
  return (
    <div className="grid gap-4">
      <Fd l="Nome">
        <Tx v={z.n} on={(n) => M({ n })} className="gde" placeholder="Machado do avô" />
      </Fd>
      <Esc l="Tipo" o={CATS.map((q) => [q, q] as const)} v={z.c} on={(c) => M({ c })} />
      <div className="g2">
        {v ? (
          <Ps l="Moedas" v={z.$} b={9999} on={($) => M({ $ })} />
        ) : (
          <Ps l="Preço, de 0 a 6" v={z.p} b={6} on={(p) => M({ p })} />
        )}
        <Ps l="Espaços" v={z.e} b={20} on={(e) => M({ e })} />
        {arma && <Ps l="Dano, RA mais" v={da} b={20} on={setDa} />}
        {z.c === 'Proteção' && <Ps l="Armadura" v={z.ar ?? 1} b={9} on={(ar) => M({ ar })} />}
      </div>
      <Fd l="O que faz">
        <Tx area rows={2} v={z.x} on={(x) => M({ x })} />
      </Fd>
      <Fd l="Como ele é">
        <Tx
          area
          rows={3}
          v={z.d ?? ''}
          on={(d) => M({ d })}
          placeholder="Cabo remendado com arame, com as iniciais do avô."
        />
      </Fd>
      <button
        className="b p jsf"
        disabled={!z.n.trim()}
        onClick={() =>
          fim({
            ...z,
            ...(z.c === 'Proteção' ? { ar: z.ar ?? 1 } : {}),
            x: [
              arma
                ? `${z.c === 'À distância' ? 'arma à distância' : 'arma corpo a corpo'}, dano RA+${da}`
                : z.c === 'Proteção'
                  ? `${z.ar ?? 1} de armadura`
                  : '',
              z.x,
            ]
              .filter(Boolean)
              .join('. '),
          })
        }
      >
        Guardar no banco
      </button>
    </div>
  );
}
