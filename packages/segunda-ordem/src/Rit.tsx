/* Rituais: a lista, a biblioteca, e conjurar. */
import { useState, type ReactNode } from 'react';
import { perDe, perK, usaP, type F, type Rt } from './tipos';
import { CIR, MED, NVC, RITS, RITU, TIP, custoM, medida, poeR, valR, type Rx } from './dados-rit';
import { noUmb } from './dados-nivel';
import { duas, testa, perde } from './teste';
import { rolaT, type Rol } from './Rolar';
import { som } from './som';
import { EscEl, Elementos, Selo, corDe as corR } from './Elem';
import { doMyst, soMeus, todosE } from './dados-elem';
export { Selo };
import { Anom } from './Anom';
import { Seg, Busca, Dado, Esc, Etq, Fd, Ln, Mod, Ps, Ric, Tx, cvar, hit, useApp } from './ui';
const TP: [Rt['tp'], string][] = [
  ['', 'Nada'],
  ['dano', 'Dano'],
  ['cura', 'Cura PV'],
  ['pd', 'Devolve PD'],
  ['medo', 'Tira PD'],
];
const base = (f: F) => (usaP(f, 'brux') && f.per.brux > 4 ? 'brux' : 'ocul');
export function Conjura({ id }: { id: string }) {
  const { f: f0, up, toast, edita, close } = useApp(),
    f = f0!,
    r = f.rit.find((q) => q.id === id),
    [k, setK] = useState(base(f)),
    [z, setZ] = useState<{ r: Rol; v: number; l: number } | null>(null),
    [ma, setMa] = useState(false);
  if (!r) return null;
  const cm = custoM(r),
    cu = ma && cm ? cm : r.pd,
    dn = ma && r.mn ? r.mn : r.dn;
  const dt = CIR[r.c - 1][1],
    P = perK(f, k);
  const go = () => {
    if (f.pd < cu) {
      toast(`Precisa de ${cu} PD`);
      return;
    }
    som('dado');
    const t = testa(f, k, dt),
      v = t.ok && dn ? (valR(dn, t.ra, t.rb) ?? rolaT(dn, r.n)) + (t.cr ? duas(t) - t.ra : 0) : 0,
      l = t.ok ? 0 : r.c + t.rb;
    up('ritual', (x) => {
      let y = perde(x, 'pd', cu + l);
      y = {
        ...y,
        reg: [`${r.n}: ${t.tot} contra ${dt}, ${t.ok ? 'funcionou' : 'falhou'}`, ...y.reg].slice(
          0,
          40,
        ),
      };
      return y;
    });
    setZ({ r: t, v, l });
  };
  return (
    <Mod
      t={r.n || 'Ritual'}
      w={620}
      foot={
        <>
          <button
            className="b"
            onClick={() => {
              close();
              edita('rit');
            }}
          >
            Mudar
          </button>
          <button className="b p gr" onClick={go}>
            {z ? 'Conjurar de novo' : `Conjurar por ${cu} PD`}
          </button>
        </>
      }
    >
      <div className="grid gap-4" style={cvar(corR(r.e))}>
        <div className="rtc">
          <Selo e={r.e} s={92} />
          <div>
            <Etq v={r.e.length}>{r.e}</Etq>
            <p>
              {r.c}º círculo, {cu} PD, DT {dt}
            </p>
            {f.t === 'a' && f.nv < NVC[r.c - 1 + (ma ? 1 : 0)] && (
              <p className="di">
                {ma ? 'A versão maior' : 'Este círculo'} costuma abrir no nível{' '}
                {NVC[r.c - 1 + (ma ? 1 : 0)]}.
              </p>
            )}
            {r.ex && <i className="exe">Exemplo, criado para esta ficha</i>}
          </div>
        </div>
        {cm > 0 && (
          <Seg
            o={
              [
                ['n', `Normal, ${r.pd} PD`],
                ['m', `Maior, ${cm} PD`],
              ] as const
            }
            v={ma ? 'm' : 'n'}
            on={(v) => {
              setMa(v === 'm');
              setZ(null);
            }}
          />
        )}
        {z && (
          <div className={`res ${z.r.cr ? 'cr' : z.r.ok ? 'ok' : 'no'}`}>
            <div className="girs">
              {z.r.d.map((d, i) => (
                <Dado key={i} d={d} s={74} v={z.r.v[i]} />
              ))}
            </div>
            <p className="rt" role="status">
              <b>{z.r.ok ? 'Funcionou' : 'Falhou'}</b>
              <span>
                {z.r.tot} contra {dt}
              </span>
            </p>
            {z.v > 0 && (
              <p className="rra">
                <span>
                  {TP.find((q) => q[0] === r.tp)?.[1]} <b>{z.v}</b>
                </span>
              </p>
            )}
            {z.r.ok && r.re && (
              <p>
                O alvo resiste com <b>{r.re}</b>, dificuldade <b>{z.r.tot}</b>.
              </p>
            )}
            {z.l > 0 && (
              <p>
                O {noUmb(f) ? 'Umbral' : 'Outro Lado'} cobra: mais {z.l} PD.
              </p>
            )}
          </div>
        )}
        <Linhas r={r} />
        <label className="fd">
          <span className="lab">Conjurar com</span>
          <select value={k} onChange={(e) => setK(e.target.value)}>
            {[
              ...new Map(
                [...['ocul', 'brux'].map((q) => perK(f, q)), ...perDe(f)].map((q) => [q.k, q]),
              ).values(),
            ].map((q) => (
              <option key={q.k} value={q.k}>
                {q.n} (d{q.d})
              </option>
            ))}
          </select>
        </label>
        <p className="di">
          Você tem {f.pd} PD. {P.d === 4 ? 'Sem treino nessa perícia, é arriscado.' : ''}
        </p>
      </div>
    </Mod>
  );
}
function EdR({ r, on, tira }: { r: Rt; on: (o: Partial<Rt>) => void; tira: () => void }) {
  return (
    <div className="hbe">
      <Fd l="Nome">
        <Tx v={r.n} on={(n) => on({ n })} maxLength={60} />
      </Fd>
      <EscEl v={r.e} on={(e) => on({ e })} />
      <Esc
        l="Círculo"
        o={
          [
            [1, '1º'],
            [2, '2º'],
            [3, '3º'],
            [4, '4º'],
          ] as const
        }
        v={r.c as 1}
        on={(c) => on({ c, pd: CIR[c - 1][0] })}
      />
      <div className="g2">
        <Ps l="Custa PD" v={r.pd} b={60} on={(pd) => on({ pd })} />
        <Fd l="Quanto faz">
          <Tx v={r.dn} on={(dn) => on({ dn })} placeholder="RA+4" maxLength={20} />
        </Fd>
      </div>
      <Esc l="O que esse número faz" o={TP} v={r.tp} on={(tp) => on({ tp })} />
      <div className="g2">
        <Fd l="Alvo ou alcance">
          <Tx v={r.al} on={(al) => on({ al })} placeholder="Alcance curto" />
        </Fd>
        <Fd l="Duração">
          <Tx v={r.du} on={(du) => on({ du })} placeholder="Uma cena" />
        </Fd>
      </div>
      <Fd l="O que faz">
        <Tx area rows={4} v={r.x} on={(x) => on({ x })} />
      </Fd>
      <div className="g2">
        <Fd l="Para que serve">
          <select
            value={r.tk ?? ''}
            onChange={(x) => on({ tk: (x.target.value || undefined) as Rt['tk'] })}
          >
            <option value="">Sem tipo</option>
            {TIP.map(([k, n]) => (
              <option key={k} value={k}>
                {n}
              </option>
            ))}
          </select>
        </Fd>
        <Fd l="O alvo resiste com">
          <Tx v={r.re ?? ''} on={(re) => on({ re })} placeholder="Vigor, ou vazio" maxLength={40} />
        </Fd>
      </div>
      <div className="g2">
        <Fd l="Versão maior: o que muda">
          <Tx v={r.mx ?? ''} on={(mx) => on({ mx })} maxLength={600} />
        </Fd>
        <Fd l="Versão maior: quanto faz">
          <Tx v={r.mn ?? ''} on={(mn) => on({ mn })} placeholder="RA+7" maxLength={20} />
        </Fd>
      </div>
      <Med r={r} on={on} />
      <button className="lk jsf" onClick={tira}>
        Tirar da ficha
      </button>
    </div>
  );
}
export function ERit() {
  const { f: f0, up, open } = useApp(),
    f = f0!,
    [ab, setAb] = useState<string | null>(null),
    S = (g: (l: Rt[]) => Rt[]) => up('campo rit', (x) => ({ ...x, rit: g(x.rit) }) as F);
  return (
    <>
      <div className="g2 hbt">
        <button
          className="b p gr"
          onClick={() => {
            const n = poeR({
              n: '',
              e: noUmb(f) ? 'Hemogeia' : 'Conhecimento',
              c: 1,
              pd: 2,
              al: '',
              du: '',
              x: '',
              dn: '',
              tp: '',
            });
            S((l) => [...l, n]);
            setAb(n.id);
          }}
        >
          <Ln n="rit" s={19} />
          Criar ritual
        </button>
        <button className="b gr" onClick={() => open(<EscR />)}>
          <Ln n="livro" s={19} />
          Escolher da lista
        </button>
      </div>
      <button className="b gr" onClick={() => open(<Anom />)}>
        <Ln n="itens" s={19} />
        Objetos mágicos
      </button>
      <p className="di">
        Os playtests ainda não têm regra de ritual. A conta daqui é homebrew: gasta PD e testa
        Ocultismo, dificuldade 7. O efeito usa a RA do teste mais um número, igual às armas. A falha
        cobra mais PD: a RB mais o círculo. Mude o que quiser.
      </p>
      <button className="lk jsf" onClick={() => open(<Elementos />)}>
        Elementos: criar, mudar cor e símbolo
      </button>
      {!f.rit.length && <p className="vaz">Nenhum ainda.</p>}
      <div className="hbl">
        {f.rit.map((r) => {
          const o = ab === r.id;
          return (
            <article key={r.id} className={o ? 'on' : ''} style={cvar(corR(r.e))}>
              <header>
                <button
                  type="button"
                  className="hbn"
                  aria-expanded={o}
                  onClick={() => setAb(o ? null : r.id)}
                >
                  <Selo e={r.e} s={34} />
                  <span>
                    <b className="rtn">{r.n || 'Sem nome'}</b>
                    <small>
                      {r.ex ? 'Exemplo. ' : ''}
                      {r.e}, {r.c}º círculo, {r.pd} PD
                    </small>
                  </span>
                </button>
                <button className="b s" onClick={() => open(<Conjura id={r.id} />)}>
                  Conjurar
                </button>
              </header>
              {o && (
                <EdR
                  r={r}
                  on={(q) =>
                    S((l) =>
                      l.map((z) =>
                        z.id === r.id
                          ? {
                              ...z,
                              ...q,
                              ...(q.n !== undefined || q.x !== undefined ? { ex: false } : {}),
                            }
                          : z,
                      ),
                    )
                  }
                  tira={() => S((l) => l.filter((z) => z.id !== r.id))}
                />
              )}
            </article>
          );
        })}
      </div>
    </>
  );
}
/** Diz se os dados estão na medida do círculo. */
function Med({ r, on }: { r: Rt; on: (o: Partial<Rt>) => void }) {
  const m = medida(r),
    q = MED[r.c - 1],
    d = r.tp ? q[r.tp] : '';
  return (
    <div className={`cta${m ? (m.ok ? ' ok' : ' ru') : ''}`}>
      <p>
        {m
          ? m.t
          : `Sem número, o ${r.c}º círculo costuma dar: ${q.x[0].toLowerCase()}${q.x.slice(1)}`}
      </p>
      {m && !m.ok && (
        <button
          type="button"
          className="lk"
          onClick={() =>
            on({ dn: r.tp === 'dano' && /área/.test(m.t) ? q.area : d, pd: CIR[r.c - 1][0] })
          }
        >
          Pôr na medida
        </button>
      )}
    </div>
  );
}
const tipoN = (k?: string) => TIP.find((q) => q[0] === k)?.[1] ?? '';
/** O que o ritual faz, sempre na mesma ordem. */
function Linhas({ r }: { r: Omit<Rt, 'id'> }) {
  const c = custoM(r);
  return (
    <>
      <dl className="rtl">
        {r.al && (
          <div>
            <dt>Alvo</dt>
            <dd>{r.al}</dd>
          </div>
        )}
        {r.du && (
          <div>
            <dt>Dura</dt>
            <dd>{r.du}</dd>
          </div>
        )}
        {r.re && (
          <div>
            <dt>Resiste</dt>
            <dd>{r.re} contra o seu total</dd>
          </div>
        )}
        {r.dn && (
          <div>
            <dt>{TP.find((q) => q[0] === r.tp)?.[1] || 'Quanto'}</dt>
            <dd>
              <b className="ca">{r.dn}</b>
            </dd>
          </div>
        )}
      </dl>
      <div className="ric">
        <Ric t={r.x} />
      </div>
      {c > 0 && (
        <div className="rtm">
          <b>Maior, {c} PD</b>
          <div className="ric">
            <Ric
              t={[
                r.mn ? `${TP.find((q) => q[0] === r.tp)?.[1] || 'Quanto'}: *${r.mn}*.` : '',
                r.mx ?? '',
              ]
                .filter(Boolean)
                .join(' ')}
            />
          </div>
        </div>
      )}
    </>
  );
}
function CartR({
  r,
  el,
  children,
  on,
}: {
  r: Rx;
  el?: string;
  children?: ReactNode;
  on?: boolean;
}) {
  return (
    <article className={on ? 'on' : ''} style={cvar(corR(el || r.e))}>
      <header>
        <Selo e={el || r.e} s={46} />
        <span>
          <b className="rtn">{r.n}</b>
          <small>
            {r.c}º círculo, {r.pd} PD
          </small>
        </span>
        {r.tk && <span className="mdn">{tipoN(r.tk)}</span>}
      </header>
      <Linhas r={r} />
      {children}
    </article>
  );
}
/** Como ler um ritual, para quem nunca usou um. */
const ComoLer = () => (
  <details className="ops">
    <summary>Como funciona um ritual</summary>
    <div className="ric mt-2">
      <p>
        <b>1. Pague.</b> Gaste uma ação e os PD do ritual. Os que dizem “como reação” saem na hora,
        fora da sua vez.
      </p>
      <p>
        <b>2. Teste Ocultismo.</b> A dificuldade é 7. Se falhar, nada acontece, e você perde mais
        PD: o menor dado (RB) mais o círculo.
      </p>
      <p>
        <b>3. Veja o número.</b> <b>RA+5</b> é o maior dado desse teste, mais 5. <b>RB+3</b> é o
        menor, mais 3. No crítico, some a RB outra vez.
      </p>
      <p>
        <b>4. O alvo resiste, se o ritual disser.</b> Ele testa a perícia indicada, e a dificuldade
        é o <b>total que você tirou</b>. Se o ritual não diz “Resiste”, não dá para evitar.
      </p>
      <p>
        <b>5. Versão maior.</b> Custa os PD do círculo seguinte e pede o nível dele. Escolha antes
        de rolar.
      </p>
      <p>
        <b>Um passo a menos</b> é trocar o dado por um menor: d8 vira d6. <b>Mais [d4]</b> é somar
        esse dado no resultado.
      </p>
      <p>
        Só vale <b>um ritual de Arma</b> em cada arma e <b>um de Proteção que tira dano</b> em cada
        pessoa. Os outros podem se juntar.
      </p>
    </div>
  </details>
);
const Medida = () => (
  <details className="ops">
    <summary>Medida de cada círculo, para conferir o equilíbrio</summary>
    <div className="mdt">
      <table>
        <thead>
          <tr>
            <th>Círculo</th>
            <th>Custa</th>
            <th>A partir do</th>
            <th>Dano, um alvo</th>
            <th>Dano, área</th>
            <th>Cura</th>
            <th>Tira PD</th>
            <th>Devolve PD</th>
          </tr>
        </thead>
        <tbody>
          {MED.map((m, i) => (
            <tr key={i}>
              <th>{i + 1}º</th>
              <td>{CIR[i][0]} PD</td>
              <td>nível {NVC[i]}</td>
              <td>{m.dano}</td>
              <td>{m.area}</td>
              <td>{m.cura}</td>
              <td>{m.medo}</td>
              <td>{m.pd}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  </details>
);
/** Universo, elemento, tipo e círculo. */
function Filtra({
  ini,
  nota,
  children,
  por,
}: {
  ini: 'u' | 'o';
  nota?: string;
  children?: ReactNode;
  por: (r: Rx) => ReactNode;
}) {
  const [u, setU] = useState(ini),
    RL = u === 'u' ? RITU : RITS,
    [e, setE] = useState(''),
    [k, setK] = useState(''),
    [c, setC] = useState('0'),
    [q, setQ] = useState(''),
    l = RL.filter(
      (r) =>
        hit(q, r.n, r.x, r.e, r.al, tipoN(r.tk)) &&
        (!e || r.e === e) &&
        (!k || r.tk === k) &&
        (c === '0' || r.c === Number(c)),
    ),
    T = todosE().filter((z) => RL.some((r) => r.e === z.n)),
    g = T.map((z) => [z.n, l.filter((r) => r.e === z.n)] as const).filter((z) => z[1].length),
    lim = !!(e || k || q || c !== '0');
  return (
    <div className="grid gap-4">
      {nota && <p className="di">{nota}</p>}
      <Seg
        o={
          [
            ['o', 'Ordem'],
            ['u', 'Umbral, do Mysterium'],
          ] as const
        }
        v={u}
        on={(v) => {
          setU(v);
          setE('');
        }}
      />
      <p className="di">
        {u === 'o'
          ? 'A base são os rituais da primeira edição, com outras palavras e na conta desta ficha.'
          : 'Os originais do Mysterium, adaptados, e outros criados depois.'}{' '}
        Nada disto é regra oficial da segunda edição.
      </p>
      <ComoLer />
      <Medida />
      <Busca v={q} on={setQ} p="Buscar: cura, porta, invisível" />
      <div>
        <p className="lab">Para que serve</p>
        <div className="chs">
          {([['', 'Todos'], ...TIP] as [string, string][]).map(([a, n]) => (
            <button
              key={a}
              type="button"
              className={`ch${k === a ? ' on' : ''}`}
              aria-pressed={k === a}
              onClick={() => setK(a)}
            >
              {n}
            </button>
          ))}
        </div>
      </div>
      <div>
        <p className="lab">Elemento</p>
        <div className="jts">
          <button
            type="button"
            className={!e ? 'on' : ''}
            aria-pressed={!e}
            onClick={() => setE('')}
          >
            <span className="rtn">Todos</span>
          </button>
          {T.map((z) => (
            <button
              key={z.n}
              type="button"
              className={e === z.n ? 'on' : ''}
              aria-pressed={e === z.n}
              style={cvar(corR(z.n))}
              onClick={() => setE(z.n)}
            >
              <Selo e={z.n} s={28} />
              <span className="rtn">{z.n}</span>
            </button>
          ))}
        </div>
      </div>
      <Seg
        o={
          [
            ['0', 'Todos os círculos'],
            ['1', '1º'],
            ['2', '2º'],
            ['3', '3º'],
            ['4', '4º'],
          ] as const
        }
        v={c as '0'}
        on={setC}
      />
      {children}
      <p className="lin">
        <span className="di">{l.length === 1 ? '1 ritual' : `${l.length} rituais`}</span>
        {lim && (
          <button
            type="button"
            className="lk"
            onClick={() => {
              setE('');
              setK('');
              setC('0');
              setQ('');
            }}
          >
            Limpar filtros
          </button>
        )}
      </p>
      {!l.length && <p className="vaz">Nada com essa combinação.</p>}
      {k && !e ? (
        <div className="hls">{g.flatMap((z) => z[1]).map(por)}</div>
      ) : (
        g.map(([n, z]) => (
          <section key={n} className="grid gap-2" style={cvar(corR(n))}>
            <h3 className="fzh">
              <Selo e={n} s={30} />
              {n}
              <small>{z.length}</small>
            </h3>
            <div className="hls">{z.map(por)}</div>
          </section>
        ))
      )}
    </div>
  );
}
export function EscR() {
  const { f: f0, up, toast } = useApp(),
    f = f0!,
    [como, setComo] = useState('');
  return (
    <Mod t="Rituais" w={1000}>
      <Filtra
        ini={noUmb(f) || (f.t === 'c' && doMyst().some((z) => z.n === f.ele)) ? 'u' : 'o'}
        por={(r) => {
          const t = f.rit.some((z) => z.n === r.n);
          return (
            <CartR key={r.n} r={r} el={como} on={t}>
              <button
                className={`b s jsf${t ? '' : ' p'}`}
                onClick={() => {
                  up(
                    'ritual',
                    (x) =>
                      ({
                        ...x,
                        rit: t
                          ? x.rit.filter((z) => z.n !== r.n)
                          : [...x.rit, poeR({ ...r, e: como || r.e })],
                      }) as F,
                  );
                  toast(t ? 'Tirado' : 'Posto na ficha');
                }}
              >
                {t ? 'Tirar' : 'Pôr na ficha'}
              </button>
            </CartR>
          );
        }}
      >
        <label className="fd">
          <span className="lab">Pôr na ficha com o elemento</span>
          <select value={como} onChange={(x) => setComo(x.target.value)}>
            <option value="">O do próprio ritual</option>
            <optgroup label="Mysterium">
              {doMyst().map((z) => (
                <option key={z.n}>{z.n}</option>
              ))}
            </optgroup>
            {soMeus().length > 0 && (
              <optgroup label="Seus">
                {soMeus().map((z) => (
                  <option key={z.n}>{z.n}</option>
                ))}
              </optgroup>
            )}
          </select>
        </label>
      </Filtra>
    </Mod>
  );
}
/** Todos os rituais, fora da ficha, para consultar. */
export const CompR = () => (
  <Filtra
    ini="u"
    nota="Para pôr em um personagem, abra a ficha dele e vá em Rituais."
    por={(r) => <CartR key={r.n} r={r} />}
  />
);
