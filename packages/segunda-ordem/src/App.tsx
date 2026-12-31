import { loja } from './loja';
import { arte } from './arte';
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from 'react';
import { Condi } from './Cond';
import { Conjura } from './Rit';
import { Rapido } from './Acesso';
import { Subir } from './Nivel';
import {
  poeC,
  MESA0,
  POS0,
  corU,
  ehImp,
  lerF,
  lerMesa,
  naFase,
  uid,
  type C,
  type F,
  type Mesa,
  type S,
} from './tipos';
import { FONTES, folhaDe, ladosDe, type Lado } from './folhas';
import { limpaMedidas } from './traco';
import { CRI, CRM, CRO, CRV } from './prontos';
import { Baixar } from './Baixar';
import { Barras, Cena, useBarra } from './Jogo';
import { Mochila } from './Item';
import { Volta, origem } from './Origem';
import { OFI } from './oficiais';
import { Guia } from './Criar';
import { CriaC } from './Monstro';
import { Criar } from './Pessoa';
const SELO = arte('selo');
import {
  Busca,
  Ctx,
  Etq,
  FolhaV,
  IB,
  Mod,
  Ric,
  Seg,
  cvar,
  hit,
  useApp,
  type App as Ap,
  type Tela,
} from './ui';
import { Impeto, Registro, Rolar, Soltos, Zerou } from './Rolar';
import { Editor, abaDe } from './Editor';
import { Compendio } from './Habs';
import { CRL } from './monstros-livro';
import { CRY } from './monstros-umbral';
import type { Ponte } from './ponte';
import { cheio, leveza } from './guarda';
import { Campanhas, EditaCamp, Pastas, PoeCamp } from './Campanha';
import { useCamps } from './camp';
import { daPasta, gruposDe, pasta } from './pastas';
import { juntaCamp } from './camp';
import { EscolheTema, Fundo, useTema } from './Tema';
import { Cartao, bonusDe, usaBar } from './Cartao';
import { Carta } from './Carta';
import { Escondidas, semOc, useVeo } from './Ocultas';
import { Cena as Rodada, Mestre, Regras, VerC } from './Mestre';
import { DialogHost, askConfirm } from './askDialog';
import { download, pick, slug } from './arq';
import { devolveCriados, devolveFundos, extras } from './copia';
import { junta as juntaE, lista as meusE, usados, useElem } from './dados-elem';
import { cheia, leve } from './fundos';
import { somLig, trocaSom } from './som';
const G = <T,>(k: string, d: T): T => {
    try {
      const r = loja.getItem(k);
      return r ? (cheio(JSON.parse(r)) as T) : d;
    } catch {
      return d;
    }
  },
  W = (k: string, v: unknown) => {
    try {
      loja.setItem(k, JSON.stringify(leveza(v)));
      return true;
    } catch {
      return false;
    }
  },
  leL = (id: string): F | null => {
    try {
      return lerF(cheia(G('op2:f:' + id, null)));
    } catch {
      return null;
    }
  };
interface Row {
  id: string;
  at: number;
}
// Numa moldura ainda escondida a largura é zero, e isso não é um celular.
const cel = () => innerWidth > 0 && matchMedia('(max-width:820px)').matches;
/** Sem escolha da pessoa, a vista segue o tamanho da tela. */
const ouveTela = (muda: () => void) => {
  addEventListener('resize', muda);
  return () => removeEventListener('resize', muda);
};
/** A ficha da pessoa, no modo de uma ficha só. */
const EU = 'ficha';
/** Quem é da mesa aparece na lista com esta marca. */
const DM = 'mesa:';
export function SegundaOrdem({ ponte }: { ponte: Ponte }) {
  const so = ponte.modo === 'ficha',
    pt = useRef(ponte);
  pt.current = ponte;
  /** A última ficha que a pessoa tem, mesmo com outra tela aberta. */
  const minha = useRef<F | null>(ponte.ficha ?? null);
  const le = (i: string): F | null =>
    so
      ? i === EU
        ? minha.current
        : null
      : i.startsWith(DM)
        ? (pt.current.mesa?.find((q) => DM + q.id === i)?.f ?? null)
        : leL(i);
  /** Guarda a ficha no lugar dela: no app, na mesa ou neste aparelho. */
  const poeF = (i: string, x: F): boolean => {
    if (so) {
      minha.current = x;
      pt.current.aoMudar?.(x);
      return true;
    }
    if (i.startsWith(DM)) {
      pt.current.aoMudarMesa?.(i.slice(DM.length), x);
      return true;
    }
    return W('op2:f:' + i, leve(x));
  };
  const [rows, setRows] = useState<Row[]>(() => {
      if (so) return ponte.ficha ? [{ id: EU, at: 0 }] : [];
      const r = G<unknown>('op2:lista', []);
      return Array.isArray(r) ? r.filter((x) => x && typeof x.id === 'string') : [];
    }),
    [id, setId] = useState<string | null>(() => (so && ponte.ficha ? EU : null)),
    [f, setF] = useState<F | null>(() => (so ? (ponte.ficha ?? null) : null)),
    [modal, setModal] = useState<ReactNode>(null),
    [msg, setMsg] = useState(''),
    [cheio, setCh] = useState(false),
    [nh, setNh] = useState(0),
    [tela, setTela] = useState<Tela>(() => (so ? 'bib' : 'mesa')),
    [mesa, setMesaS] = useState<Mesa>(() => lerMesa(G('op2:mesa', MESA0))),
    [lado, setLado] = useState<Lado>('frente'),
    [escolha, setVer] = useState<'folha' | 'cartao' | null>(null),
    ver = useSyncExternalStore(ouveTela, cel) && escolha === null ? 'cartao' : (escolha ?? 'folha'),
    [aba, setAba] = useState<string | null>(null),
    [gu, setGu] = useState(false),
    [arr, setArr] = useState<string | null>(null),
    [lig, setLig] = useState(somLig),
    [ft, setFt] = useState(false),
    [zm, setZm] = useState(false),
    [ap, setAp] = useState(false);
  const [barra, setBarra] = useBarra();
  const cur = useRef<F | null>(null);
  cur.current = f;
  const hist = useRef<{ f: F; l: string; t: number }[]>([]),
    sujo = useRef(false),
    close = useCallback(() => setModal(null), []);
  useEffect(() => {
    let v = true;
    void Promise.all(FONTES.map(([n, w]) => document.fonts.load(`${w} 40px '${n}'`, 'AãÇ8')))
      .catch(() => 0)
      .then(() => {
        if (v) {
          limpaMedidas();
          setFt(true);
        }
      });
    return () => {
      v = false;
    };
  }, []);
  const up = useCallback((l: string, g: (f: F) => F) => {
    const o = cur.current;
    if (!o) return;
    const n = g(o);
    if (n === o) return;
    const h = hist.current,
      u = h[h.length - 1],
      t = Date.now();
    if (u && l.startsWith('campo') && u.l === l && t - u.t < 1500) u.t = t;
    else h.push({ f: o, l, t });
    if (h.length > 60) h.shift();
    setNh(h.length);
    cur.current = n;
    sujo.current = true;
    setF(n);
  }, []);
  const grava = useCallback(() => {
    if (!id || !sujo.current) return;
    sujo.current = false;
    if (cur.current) setCh(!poeF(id, cur.current));
    if (so || id.startsWith(DM)) return;
    setRows((r) => {
      const n = [{ id, at: Date.now() }, ...r.filter((x) => x.id !== id)];
      W('op2:lista', n);
      return n;
    });
  }, [id]);
  useEffect(() => {
    if (!id) return;
    const t = setTimeout(grava, 350);
    return () => clearTimeout(t);
  }, [f, id, grava]);
  const gravaR = useRef(grava);
  gravaR.current = grava;
  useEffect(() => {
    const g = () => gravaR.current();
    addEventListener('pagehide', g);
    return () => {
      removeEventListener('pagehide', g);
      // Saiu da página antes de guardar a última mudança.
      g();
    };
  }, []);
  /** Mudou fora daqui: o Mestre mexeu na ficha, ou o jogador na dele. */
  const deFora = so
    ? ponte.ficha
    : id?.startsWith(DM)
      ? ponte.mesa?.find((q) => DM + q.id === id)?.f
      : undefined;
  useEffect(() => {
    if (!deFora || sujo.current) return;
    if (so) {
      if (minha.current === deFora) return;
      minha.current = deFora;
      if (id !== EU) return;
    }
    if (JSON.stringify(cur.current) === JSON.stringify(deFora)) return;
    cur.current = deFora;
    setF(deFora);
  }, [deFora, id, so]);
  useEffect(() => {
    if (!msg) return;
    const t = setTimeout(() => setMsg(''), 2800);
    return () => clearTimeout(t);
  }, [msg]);
  useEffect(() => {
    try {
      const m = sessionStorage.getItem('op2:aviso');
      if (m) {
        sessionStorage.removeItem('op2:aviso');
        setMsg(m);
      }
    } catch {
      /**/
    }
  }, []);
  const setMesa = useCallback(
    (g: (m: Mesa) => Mesa) =>
      setMesaS((x) => {
        const n = g(x);
        if (!W('op2:mesa', n)) setCh(true);
        return n;
      }),
    [],
  );
  const abre = (i: string, x?: F) => {
      const z = x ?? le(i);
      if (!z) {
        setMsg('Não consegui abrir essa ficha.');
        return;
      }
      marca(!!cur.current, z.t);
      hist.current = [];
      setNh(0);
      cur.current = z;
      setF(z);
      setId(i);
      setLado('frente');
      setAba(null);
      setGu(false);
      setModal(null);
      setAp(false);
      scrollTo(0, 0);
    },
    poe = (z: F) => {
      if (so) {
        poeF(EU, z);
        setRows([{ id: EU, at: Date.now() }]);
        return EU;
      }
      const i = uid();
      if (!poeF(i, z)) setCh(true);
      setRows((r) => {
        const n = [{ id: i, at: Date.now() }, ...r];
        W('op2:lista', n);
        return n;
      });
      return i;
    },
    verF = (z: F) => {
      grava();
      marca(!!cur.current, z.t);
      hist.current = [];
      setNh(0);
      const y = structuredClone({ ...z, pv: z.pvM, pd: z.pdM }) as F;
      cur.current = y;
      sujo.current = false;
      setF(y);
      setId(null);
      setLado('frente');
      setAba(null);
      setGu(false);
      setModal(null);
      setAp(false);
      scrollTo(0, 0);
    },
    nova = async (z0: F, guia = false, ab: string | null = 'id') => {
      grava();
      let z = z0;
      const antes = so ? minha.current : null;
      if (so) {
        if (z.t !== 'a') return;
        if (
          antes &&
          !(await askConfirm({
            title: `Trocar por ${z.nome || 'esta ficha'}?`,
            message: `${antes.nome || 'A ficha de agora'} sai desta ficha. Dá para voltar com Desfazer, até fechar a página.`,
            confirmLabel: 'Trocar',
          }))
        )
          return;
        z = { ...structuredClone(z), jog: z.jog || (antes?.t === 'a' ? antes.jog : '') };
      }
      abre(poe(z), z);
      if (antes) {
        hist.current = [{ f: antes, l: 'troca', t: Date.now() }];
        setNh(1);
      }
      setTela('bib');
      abaB.y = 0;
      setGu(guia);
      setAba(ab);
    },
    ir = (t: Tela) => {
      grava();
      setId(null);
      setF(null);
      setModal(null);
      setAba(null);
      setTela(t);
      scrollTo(0, 0);
    },
    inicio = () => {
      grava();
      setId(null);
      setF(null);
      setModal(null);
      setAba(null);
      cur.current = null;
      const y = abaB.y;
      scrollTo(0, 0);
      if (tela === 'bib') requestAnimationFrame(() => requestAnimationFrame(() => scrollTo(0, y)));
    };
  const lista = () =>
    [...(so ? [] : (ponte.mesa ?? []).map((q) => ({ id: DM + q.id }))), ...rows]
      .map((r) => ({ id: r.id, f: r.id === id ? cur.current : le(r.id) }))
      .filter((q): q is { id: string; f: F } => !!q.f);
  const salva = async (l: F[], n: string, ex: object = {}) =>
      setMsg(
        (await download(
          `${n}.json`,
          JSON.stringify({ app: 'segunda-ordem', v: 1, fichas: l, ...usados(l), ...ex }, null, 1),
        ))
          ? 'JSON salvo'
          : 'O arquivo não foi salvo',
      ),
    salvaM = async () =>
      setMsg(
        (await download(
          'mesa-do-mestre.json',
          JSON.stringify(
            {
              app: 'segunda-ordem',
              v: 1,
              mesa,
              fichas: lista()
                .map((q) => q.f)
                .filter((q) => q.t === 'c'),
              elementos: meusE(),
            },
            null,
            1,
          ),
        ))
          ? 'Mesa salva'
          : 'O arquivo não foi salvo',
      );
  const salvaT = async () => {
    grava();
    const l = lista().map((q) => leve(q.f));
    setMsg(
      (await download(
        'segunda-ordem-copia-de-tudo.json',
        JSON.stringify({ app: 'segunda-ordem', v: 1, tudo: true, fichas: l, mesa, ...extras() }),
      ))
        ? `Tudo salvo: ${l.filter((q) => q.t !== 'c').length} personagens e ${l.filter((q) => q.t === 'c').length} criaturas`
        : 'O arquivo não foi salvo',
    );
  };
  const pedePng = () => setModal(<Baixar />);
  const carrega = async () => {
    const a = await pick('.json,application/json');
    if (!a) return;
    try {
      const o = JSON.parse(await a.text());
      if (o?.tudo === true && !so) {
        const ok = devolveFundos(o.fundos) && devolveCriados(o.criados);
        let n = 0,
          falhou = !ok;
        const novas: Row[] = [];
        for (const q of Array.isArray(o.fichas) ? o.fichas : []) {
          const x = lerF(cheia(q));
          if (!x || igual(x)) continue;
          const i = uid();
          if (poeF(i, x)) {
            novas.push({ id: i, at: Date.now() - n });
            n++;
          } else {
            try {
              loja.removeItem('op2:f:' + i);
            } catch {
              /**/
            }
            falhou = true;
          }
        }
        W('op2:lista', [...novas, ...rows]);
        setRows([...novas, ...rows]);
        if (o.mesa && !loja.getItem('op2:mesa')) setMesa(() => lerMesa(o.mesa));
        setMsg(
          falhou
            ? `A memória do navegador encheu. Entraram ${n} fichas.`
            : `Cópia carregada: ${n} fichas novas. As suas criações entram quando você abrir de novo.`,
        );
        return;
      }
      juntaE(o?.elementos);
      if (o?.campanha) juntaCamp(o.campanha);
      const l = (Array.isArray(o?.fichas) ? o.fichas : o?.mesa ? [] : [o])
        .map((q: unknown) => lerF(q))
        .filter(Boolean) as F[];
      if (!l.length && !o?.mesa && !o?.campanha)
        throw new Error('Esse arquivo não tem ficha desta página.');
      if (so) {
        const g = l.filter((q) => q.t === 'a');
        if (!g.length) throw new Error('Esse arquivo não tem personagem.');
        if (g.length === 1) await nova(g[0], false, null);
        else
          setModal(
            <Mod t="Qual personagem?" w={520}>
              <div className="mnu">
                {g.map((x, i) => (
                  <button
                    key={i}
                    className="b"
                    onClick={() => {
                      close();
                      void nova(x, false, null);
                    }}
                  >
                    {x.nome || 'Sem nome'}
                  </button>
                ))}
              </div>
            </Mod>,
          );
        return;
      }
      if (o.mesa) setMesa(() => lerMesa(o.mesa));
      let u = '',
        rep = 0;
      for (const x of l) {
        const e = igual(x);
        if (e) {
          rep++;
          u = e;
          const y = x.camp ? le(e) : null;
          if (y && !y.camp) troca(e, { ...y, camp: x.camp });
        } else u = poe(x);
      }
      setModal(null);
      if (l.length === 1 && !o.mesa && !o.campanha && tela !== 'mesa') {
        grava();
        abre(u, l[0]);
      }
      setMsg(
        o.mesa
          ? 'Mesa carregada'
          : !l.length
            ? 'Campanha carregada'
            : l.length > 1
              ? `${rep ? `${l.length - rep} fichas novas, ${rep} você já tinha` : `${l.length} fichas carregadas`}${l.some((q) => q.ocu) ? '. Toque em Escondidas para ver' : ''}`
              : rep
                ? `Você já tinha ${l[0].nome || 'essa ficha'}`
                : `${l[0].nome || 'Ficha'} carregada`,
      );
    } catch (x) {
      setMsg(x instanceof SyntaxError ? 'O arquivo não é um JSON válido.' : (x as Error).message);
    }
  };
  const [lixo, setLixo] = useState<{ r: Row; f: F }[]>([]);
  const apaga = async (is0: string[], n: string) => {
    const is = is0.filter((i) => !so && !i.startsWith(DM)),
      k = is.length;
    if (!k && is0.length) setMsg('Essa ficha é de quem joga. Só a pessoa apaga.');
    if (
      !k ||
      !(await askConfirm({
        title: k > 1 ? `Apagar ${k} fichas?` : `Apagar ${n || 'esta ficha'}?`,
        message: `${
          is.some((i) => {
            const y = le(i);
            return (
              !!y?.ori &&
              OFI.flatMap((g) => g.l as F[])
                .concat(CRO, CRV, CRL, CRI, CRM, CRY)
                .some((o) => o.nome === y.ori)
            );
          })
            ? 'É a sua cópia. O exemplo original continua na lista. '
            : ''
        }Dá para desfazer até fechar a página.`,
        confirmLabel: 'Apagar',
        danger: true,
      }))
    )
      return false;
    const g = rows
      .filter((r) => is.includes(r.id))
      .map((r) => ({ r, f: r.id === id ? cur.current : le(r.id) }))
      .filter((q): q is { r: Row; f: F } => !!q.f);
    is.forEach((i) => {
      try {
        loja.removeItem('op2:f:' + i);
      } catch {
        /**/
      }
    });
    setLixo(g);
    setRows((l) => {
      const z = l.filter((q) => !is.includes(q.id));
      W('op2:lista', z);
      return z;
    });
    if (id && is.includes(id)) {
      sujo.current = false;
      setId(null);
      setF(null);
      setModal(null);
      setAba(null);
      scrollTo(0, 0);
    }
    return true;
  };
  const volta = () => {
    lixo.forEach((q) => {
      if (!poeF(q.r.id, q.f)) setCh(true);
    });
    setRows((l) => {
      const z = [...lixo.map((q) => q.r), ...l].sort((x, y) => y.at - x.at);
      W('op2:lista', z);
      return z;
    });
    setLixo([]);
  };
  /** Já existe uma ficha igualzinha? Então usa ela, para não criar clone. */
  const igual = (z: F) => {
    const js = (x: F) => JSON.stringify(leve({ ...x, camp: '' })),
      j = js(z);
    return rows.find((r) => {
      const o = r.id === id ? cur.current : le(r.id);
      return !!o && o.nome === z.nome && js(o) === j;
    })?.id;
  };
  const troca = (i: string, x: F) => {
      poeF(i, x);
      setRows((r) => [...r]);
    },
    undo = () => {
      const u = hist.current.pop();
      if (!u) return;
      cur.current = u.f;
      sujo.current = true;
      setF(u.f);
      setNh(hist.current.length);
    };
  const muda = (a: string) => {
    if (f && !id) setMsg('Esta é só para ver. Copie para mudar.');
    else setAba(a);
  };
  const curta = !so && !!ponte.curta,
    naMestre = () => setMsg('Para editar, abra a parte Mestre da campanha.');
  const ctx: Ap = {
    f,
    up,
    upS: (l, g) => up(l, (x) => (x.t === 'a' ? g(x) : x)),
    upC: (l, g) => up(l, (x) => (x.t === 'c' ? g(x) : x)),
    open: setModal,
    close,
    toast: setMsg,
    mesa,
    setMesa,
    undo,
    edita: muda,
    arr,
    setArr: (k) => {
      if (k !== null) {
        setVer('folha');
        setLado('frente');
      }
      setArr(k);
    },
    setLado,
    nova: curta ? naMestre : nova,
    ir,
    lista,
    troca,
    abre: (i) => {
      if (curta) {
        naMestre();
        return;
      }
      grava();
      abre(i);
    },
    ver: verF,
    ...(curta ? { curta } : {}),
  };
  /* tocar na folha */ const toca = (a: string) => {
    const [k, v, w] = a.split(':'),
      x = f!;
    if (k === 'bar') {
      const h = x.hab.find((q) => q.id === v);
      if (h) up(h.n, usaBar(h, Number(w)));
      return;
    }
    if (k === 'imp') {
      up('ímpeto', (z) => ({ ...z, imp: z.imp === Number(v) ? z.imp - 1 : Number(v) }));
      return;
    }
    if (aba !== null) {
      muda(abaDe(a));
      return;
    }
    if (k === 'fase') {
      up('fase', (z) => (z.t === 'c' ? naFase(z, Number(v)) : z));
      setMsg(`Fase ${Number(v) + 1}`);
    } else if (k === 'per') setModal(<Rolar p={v} />);
    else if (k === 'at') setModal(<Rolar at={v as 'f'} />);
    else if (k === 'pv' || k === 'pd') {
      const n = v ? (x[k] === Number(v) ? Number(v) - 1 : Number(v)) : Math.max(0, x[k] - 1);
      up(k, (z) => ({ ...z, [k]: n }) as F);
      if (n === 0) setModal(<Zerou k={k} />);
    } else if (k === 'hab' && v.startsWith('rit_')) setModal(<Conjura id={v.slice(4)} />);
    else if (k === 'hab' && v.startsWith('px_')) setModal(<Rolar p={'x_' + v.slice(3)} />);
    else if (k === 'hab') {
      const h = x.hab.find((q) => q.id === v)!;
      if (ehImp(h)) setModal(<Impeto />);
      else {
        const p =
          h.uso?.ps?.[0] ?? (h.uso?.at === 'f' ? 'atle' : h.uso?.at === 'e' ? 'pers' : 'perc');
        setModal(
          <Mod
            t={h.n || 'Habilidade'}
            w={520}
            foot={
              <>
                <button
                  className="b"
                  onClick={() => {
                    setModal(null);
                    muda('hab');
                  }}
                >
                  Mudar
                </button>
                {h.uso && (
                  <button className="b p gr" onClick={() => setModal(<Rolar p={p} />)}>
                    Usar num teste
                  </button>
                )}
              </>
            }
          >
            <div className="ric">
              <Ric t={h.x} />
            </div>
          </Mod>,
        );
      }
    } else if (k === 'ac') {
      const q = (x as C).ac.find((z) => z.id === v)!;
      if (q.t) setModal(<Rolar p={q.t} nome={q.n} bonus={bonusDe(q.x) ?? 0} />);
    } else if (k === 'itens') setModal(<Mochila />);
    else if (k === 'rel')
      up(
        'relação',
        (z) => ({ ...z, rel: z.rel.map((q) => (q.id === v ? { ...q, us: !q.us } : q)) }) as F,
      );
  };
  useEffect(() => {
    if (aba !== 'vis') setArr(null);
  }, [aba, id]);
  const arrasta = (k: string, dx: number, dy: number) =>
    up('campo pos', (z) => {
      if (k.startsWith('sim_'))
        return {
          ...z,
          sim: z.sim?.map((q) => (q.id === k.slice(4) ? { ...q, x: q.x + dx, y: q.y + dy } : q)),
        };
      const o = z.vis.pos[k] ?? POS0;
      return {
        ...z,
        vis: {
          ...z.vis,
          pos: { ...z.vis.pos, [k]: { ...o, x: Math.round(o.x + dx), y: Math.round(o.y + dy) } },
        },
      };
    });
  const soVer = !!f && !id,
    tem = useTema(),
    elm = useElem(),
    fo = useMemo(
      () =>
        f && (ver === 'folha' || ap)
          ? folhaDe(f, ladosDe(f).some((q) => q[0] === lado) ? lado : 'frente')
          : null,
      [f, lado, ver, ft, ap, elm],
    ),
    s = f?.t === 'a' ? (f as S) : null,
    cor = f ? corU(f) : tem.q[3],
    B = (l: string, g: () => void) => (
      <button className="b" onClick={g}>
        {l}
      </button>
    );
  const LD = f ? ladosDe(f) : [],
    prox = LD[
      (Math.max(
        0,
        LD.findIndex((q) => q[0] === lado),
      ) +
        1) %
        Math.max(1, LD.length)
    ] ?? ['frente', 'Frente'],
    og = f ? origem(f) : null;
  const menu = f && (
    <Mod t="Menu" w={560}>
      <div className="mnu">
        {B('Condições', () => setModal(<Condi />))}
        {B('Desafio de acesso', () => setModal(<Rapido />))}
        {!soVer && s && s.nv < 10 && B(`Subir para o nível ${s.nv + 1}`, () => setModal(<Subir />))}
        {B('Cena e descanso', () => setModal(<Cena />))}
        {B('Dados soltos', () => setModal(<Soltos />))}
        {B('Rolagens', () => setModal(<Registro />))}
        {B('Regras em resumo', () =>
          setModal(
            <Mod t="Regras" w={820}>
              <Regras />
            </Mod>,
          ),
        )}
        {!s && B('Pôr na cena do mestre', () => setModal(<VerC c={f as C} />))}
        {B('Salvar PNG', pedePng)}
        {B('Salvar JSON', () => {
          close();
          void salva([f], slug(f.nome || 'ficha'));
        })}
        {B('Carregar JSON', carrega)}
        {!soVer && og && B('Voltar ao original', () => setModal(<Volta o={og} />))}
        {ver === 'folha' &&
          B(barra ? 'Esconder PV e PD embaixo' : 'Mostrar PV e PD embaixo', () => {
            setBarra(!barra);
            close();
          })}
        {B('Tela cheia', () => {
          close();
          setAp(true);
        })}
        {B(lig ? 'Desligar sons' : 'Ligar sons', () => setLig(trocaSom()))}
        {B(so ? 'Personagens prontos' : 'Todas as fichas', () => ir('bib'))}
        {so && B('Criar outro personagem', () => ir('criar'))}
        {so && B('Habilidades e guia', () => ir('habs'))}
        {!soVer &&
          !so &&
          !id?.startsWith(DM) &&
          B('Apagar esta ficha', () => {
            const i = id!;
            close();
            void apaga([i], f.nome);
          })}
      </div>
    </Mod>
  );
  return (
    <Ctx.Provider value={ctx}>
      <div className={`app${f ? ` l${f.vis.l}` : ''}`} style={cvar(cor)}>
        {!ap && !curta && <Fundo f={f} />}
        {curta ? (
          <main className="pag">
            {cheio && (
              <p className="che">A memória do navegador encheu. Salve suas fichas em JSON.</p>
            )}
            <Rodada curta />
          </main>
        ) : f && ap && fo ? (
          <div className="apres" onClick={() => setAp(false)}>
            <FolhaV f={fo} t={f.nome} />
            {
              <button
                className="b"
                onClick={(e) => {
                  e.stopPropagation();
                  setLado(prox[0]);
                }}
              >
                {prox[1]}
              </button>
            }
          </div>
        ) : f ? (
          <>
            <header className="bar">
              {so && !soVer ? ponte.voltar : <IB n="esq" t="Voltar" on={inicio} />}
              <b className="nm">{f.nome || 'Sem nome'}</b>
              {ver === 'folha' && (
                <Seg
                  o={ladosDe(f)}
                  v={LD.some((q) => q[0] === lado) ? lado : 'frente'}
                  on={setLado}
                />
              )}
              <Seg
                o={
                  [
                    ['folha', 'Folha'],
                    ['cartao', 'Celular'],
                  ] as const
                }
                v={ver}
                on={setVer}
              />
              <span className="flex-1" />
              <IB n="volta" t="Desfazer" d={!nh} on={undo} />
              {so && !soVer && (
                <button className="b s dsk lgo" onClick={() => ir('bib')}>
                  Criar e prontos
                </button>
              )}
              <button className="b s dsk" onClick={pedePng}>
                Salvar PNG
              </button>
              <button className="b s dsk" onClick={() => salva([f], slug(f.nome || 'ficha'))}>
                Salvar JSON
              </button>
              <button
                className="b s edb"
                aria-pressed={aba !== null}
                onClick={() => {
                  if (soVer) nova(f);
                  else if (aba === null) setAba('id');
                  else {
                    setAba(null);
                    setGu(false);
                  }
                }}
              >
                {soVer ? 'Copiar e editar' : aba === null ? 'Editar' : 'Pronto'}
              </button>
              <button className="b s p" onClick={() => setModal(<Rolar />)}>
                Rolar
              </button>
              {ponte.ferramentas}
              <IB n="menu" t="Menu" on={() => setModal('menu')} />
              {!soVer && ponte.menu}
            </header>
            {cheio && <p className="che">A memória do navegador encheu. Salve o JSON pelo menu.</p>}
            {soVer && (
              <div className="svr">
                <p>
                  <b>Só para ver.</b> O que você mexer aqui não fica salvo.
                </p>
                <button className="b s" onClick={() => nova(f, false, null)}>
                  {so ? 'Usar este personagem' : 'Copiar para as minhas'}
                </button>
                {!s && (
                  <button
                    className="b s"
                    onClick={() => {
                      setMesa((m) => poeC(m, { ...(f as C), pv: f.pvM, pd: f.pdM }));
                      setMsg(`${f.nome} na cena do Mestre`);
                    }}
                  >
                    Pôr na cena
                  </button>
                )}
              </div>
            )}
            <div
              className={`palco${aba !== null ? ' come' : ver === 'folha' && fo && barra ? ' joga' : ''}${arr !== null ? ' arr' : ''}`}
            >
              <main>
                {ver === 'folha' && fo ? (
                  <>
                    <div className={`flw${zm ? ' zm' : ''}${fo.h > fo.w ? ' alta' : ''}`}>
                      <FolhaV
                        f={fo}
                        t={`Ficha de ${f.nome}`}
                        on={toca}
                        arr={arr === null ? undefined : { sel: arr, pega: setArr, move: arrasta }}
                      />
                    </div>
                    <div className="lin centro pe">
                      <button className="b s cel" onClick={() => setZm(!zm)}>
                        {zm ? 'Ver inteira' : 'Aproximar'}
                      </button>
                      <button className="b s cel" onClick={pedePng}>
                        Salvar PNG
                      </button>
                      <button
                        className="b s cel"
                        onClick={() => salva([f], slug(f.nome || 'ficha'))}
                      >
                        Salvar JSON
                      </button>
                      <p className="di">
                        {arr !== null
                          ? 'Arraste cada parte para o lugar dela.'
                          : aba !== null
                            ? 'Toque numa parte da folha para editar.'
                            : `Toque numa perícia ou num atributo para rolar, e nos quadradinhos para gastar PV, PD e ímpeto.${soVer ? '' : ' Para mudar a ficha, toque em Editar.'}`}
                      </p>
                    </div>
                    {!soVer && ponte.notas}
                    {aba === null && barra && <Barras some={() => setBarra(false)} />}
                  </>
                ) : (
                  <>
                    <Cartao f={f} />
                    {!soVer && ponte.notas}
                    <div className="lin centro pe">
                      <button className="b" onClick={pedePng}>
                        Salvar PNG
                      </button>
                      <button className="b" onClick={() => salva([f], slug(f.nome || 'ficha'))}>
                        Salvar JSON
                      </button>
                      <button className="b" onClick={carrega}>
                        Carregar JSON
                      </button>
                    </div>
                  </>
                )}
              </main>
              {aba !== null && (
                <Editor
                  aba={aba}
                  set={setAba}
                  fim={() => {
                    setAba(null);
                    setGu(false);
                  }}
                  gu={gu}
                  setGu={setGu}
                />
              )}
            </div>
          </>
        ) : (
          <>
            <header className="bar cs">
              {ponte.voltar}
              <b className="lg">
                Segunda <span>Ordem</span>
              </b>
              <Seg
                o={
                  so
                    ? ([
                        ...(minha.current ? [[EU, 'Ficha'] as const] : []),
                        ['bib', 'Personagens'],
                        ['criar', 'Criar'],
                        ['habs', 'Habilidades'],
                        ['regras', 'Regras'],
                      ] as [string, string][])
                    : ([
                        ['mesa', 'Mestre'],
                        ['bib', 'Fichas'],
                        ['criar', 'Criar'],
                        ['habs', 'Habilidades'],
                        ['regras', 'Regras'],
                      ] as [string, string][])
                }
                v={tela === 'criat' ? 'criar' : tela}
                on={(t) => {
                  if (t === EU) {
                    abre(EU);
                    return;
                  }
                  const v = t as Tela;
                  setTela(v);
                  scrollTo(0, 0);
                }}
              />
              <span className="flex-1" />
              <button className="b s" onClick={carrega}>
                Carregar JSON
              </button>
              {tela === 'bib' && !so && (
                <button className="b s" onClick={salvaT}>
                  Salvar tudo
                </button>
              )}
              {tela === 'mesa' && (
                <button className="b s" onClick={salvaM}>
                  Salvar mesa
                </button>
              )}
              {ponte.ferramentas}
              {ponte.menu}
            </header>
            {cheio && (
              <p className="che">A memória do navegador encheu. Salve suas fichas em JSON.</p>
            )}
            <main className="pag">
              {tela === 'criar' || tela === 'criat' ? (
                <>
                  {!so && (
                    <Seg
                      o={
                        [
                          ['criar', 'Personagem'],
                          ['criat', 'Criatura'],
                        ] as const
                      }
                      v={tela as 'criar'}
                      on={setTela}
                    />
                  )}
                  {tela === 'criar' ? <Criar nome={ponte.nome} /> : <CriaC />}
                </>
              ) : tela === 'habs' ? (
                <Compendio />
              ) : tela === 'mesa' ? (
                <Mestre />
              ) : tela === 'regras' ? (
                <>
                  <Guia />
                  <Regras />
                  <Sobre />
                </>
              ) : (
                <Bib
                  so={so}
                  l={so ? [] : lista()}
                  abre={(i) => abre(i)}
                  apaga={apaga}
                  troca={troca}
                  poe={(x) => poe(x)}
                  salva={salva}
                  lixo={lixo.length}
                  volta={volta}
                  verF={verF}
                />
              )}
            </main>
          </>
        )}
        {modal === 'menu' ? menu : modal}
        {msg && (
          <div className="toast" role="status">
            {msg}
          </div>
        )}
        <DialogHost />
      </div>
    </Ctx.Provider>
  );
}
/** Nome sem o número de cópia no fim. */
const semN = (x: string) =>
  x
    .trim()
    .toLowerCase()
    .replace(/( \d+)+$/, '');
/** A cor da faixa de cada grupo. */
const CG: Record<string, string> = {
  'Ídolo de Pedra, Ato I': '#e0b021',
  'A Vigília, oneshot': '#3f7fc4',
  'A Vigília': '#3f7fc4',
  'A Noite do Krampus': '#e0b021',
  'Ordem Medieval': '#3f7fc4',
  Mysterium: '#3fa35a',
};
type Ord = 'rec' | 'nome' | 'camp';
const campDe = (f: F) => (f.t === 'c' ? f.ele || 'Sem elemento' : f.camp || 'Sem campanha');
/** A última aba usada nas fichas. Voltar de uma criatura cai nas criaturas. */
const abaB: { t: 'a' | 'c' | 'k'; k: string; p: string; y: number } = {
  t: (() => {
    const q = G<string>('op2:aba', 'a');
    return q === 'c' || q === 'k' ? q : 'a';
  })(),
  k: '',
  p: '',
  y: 0,
};
/** Guarda onde a lista estava antes de abrir a ficha. */
const marca = (aberta: boolean, t?: 'a' | 'c') => {
  if (!aberta) abaB.y = scrollY;
  if (t && abaB.t !== 'k') {
    abaB.t = t;
    W('op2:aba', t);
  }
};
function Bib({
  so,
  l,
  abre,
  apaga,
  troca,
  poe,
  salva,
  lixo,
  volta,
  verF,
}: {
  /** Uma ficha só: aqui ficam os personagens prontos, para copiar. */ so: boolean;
  verF: (f: F) => void;
  l: { id: string; f: F }[];
  abre: (i: string) => void;
  apaga: (i: string[], n: string) => Promise<boolean>;
  lixo: number;
  volta: () => void;
  troca: (i: string, f: F) => void;
  poe: (f: F) => void;
  salva: (l: F[], n: string, ex?: object) => void;
}) {
  const { open, ir } = useApp(),
    [t, setT0] = useState<'a' | 'c' | 'k'>(so ? 'a' : abaB.t),
    [cn, setCn0] = useState(abaB.k),
    setCn = (n: string) => {
      abaB.k = n;
      setCn0(n);
    },
    setT = (v: 'a' | 'c' | 'k') => {
      abaB.t = v;
      W('op2:aba', v);
      setT0(v);
      setCn('');
      setSel(null);
    },
    cs = useCamps(),
    [ps0, setPs0] = useState(abaB.p),
    setPs = (n: string) => {
      abaB.p = n;
      setPs0(n);
      setSel(null);
    },
    ps = ps0 && (pasta(ps0) || cs.some((q) => q.n === ps0)) ? ps0 : '',
    [sel, setSel] = useState<string[] | null>(null),
    [q, setQ] = useState(''),
    [ord, setO0] = useState<Ord>(() => G<Ord>('op2:ord', 'rec')),
    setOrd = (o: Ord) => {
      setO0(o);
      W('op2:ord', o);
    },
    veo = useVeo(),
    doT = l.filter((x) => t === 'k' || (x.f.t === t && (!ps || x.f.camp === ps))),
    m =
      t === 'k'
        ? []
        : semOc(doT, veo)
            .filter((x) =>
              hit(q, x.f.nome, x.f.t === 'a' ? `${x.f.perf} ${x.f.ocup}` : `${x.f.ele} ${x.f.cat}`),
            )
            .sort(
              (a, b) =>
                Number(b.f.fav) - Number(a.f.fav) ||
                (ord === 'nome' ? a.f.nome.localeCompare(b.f.nome, 'pt') : 0),
            ),
    blo: [string, typeof m][] =
      ord === 'camp'
        ? [...new Set(m.map((x) => campDe(x.f)))]
            .sort((a, b) => a.localeCompare(b, 'pt'))
            .map((n) => [n, m.filter((x) => campDe(x.f) === n)])
        : [['', m]],
    gr: { t: string; x: string; l: F[] }[] = t === 'k' ? [] : ps ? daPasta(ps, t) : gruposDe(t);
  const mar = sel ? m.filter((x) => sel.includes(x.id)) : [],
    base = semN,
    pior = (x: F, y: F) => Number(y.fav) - Number(x.fav) || x.nome.length - y.nome.length,
    rep = m
      .filter(
        (x, i) =>
          !x.f.fav &&
          m.some(
            (y, j) =>
              j !== i &&
              base(y.f.nome) === base(x.f.nome) &&
              (pior(x.f, y.f) > 0 || (pior(x.f, y.f) === 0 && j < i)),
          ),
      )
      .map((x) => x.id),
    alt = (i: string) =>
      setSel((s) => (s?.includes(i) ? s.filter((q) => q !== i) : [...(s ?? []), i]));
  return (
    <>
      {!(t === 'k' && cn) && (
        <section className="cap">
          <div>
            <h1 className="tit">
              <small>Segunda</small>
              <span>Ordem</span>
              <b aria-hidden="true">II</b>
              <em>Ficha de fã</em>
            </h1>
            <p>
              {so
                ? 'Crie o seu personagem passo a passo, ou use um dos prontos dos playtests, logo abaixo.'
                : 'Ficha de fã para os playtests: Ídolo de Pedra, A Vigília e A Noite do Krampus.'}
            </p>
            <div className="lin">
              <button className="nvp" onClick={() => ir('criar')}>
                <Etq v={2}>Criar personagem</Etq>
              </button>
              {!so && (
                <button className="b" onClick={() => ir('criat')}>
                  Criar criatura
                </button>
              )}
              <button className="b" onClick={() => ir('regras')}>
                Ler o guia
              </button>
              <button className="b" onClick={() => open(<EscolheTema />)}>
                Tema da página
              </button>
            </div>
          </div>
          <img
            className="selo"
            src={SELO}
            alt="Selo da Comunidade de Ordem Paranormal: não oficial, não canônico"
          />
        </section>
      )}
      <section className="grid gap-4">
        <div className="lin">
          {!so && (
            <Seg
              o={
                [
                  ['a', 'Personagens'],
                  ['c', 'Criaturas'],
                  ['k', 'Campanhas'],
                ] as const
              }
              v={t}
              on={setT}
            />
          )}
          {t !== 'k' && <Busca v={q} on={setQ} />}
          {m.length > 0 && (
            <button
              className={`b s${sel ? ' sel' : ''}`}
              aria-pressed={!!sel}
              onClick={() => setSel(sel ? null : [])}
            >
              {sel ? 'Cancelar seleção' : 'Selecionar'}
            </button>
          )}
          <Escondidas l={doT} />
        </div>
        {t !== 'k' && !so && (
          <Pastas
            k={t}
            v={ps}
            on={setPs}
            l={semOc(l, veo)}
            nova={() =>
              open(<EditaCamp k0={t} l={l} ve={semOc(l, veo)} troca={troca} fim={setPs} />)
            }
            muda={(c) =>
              open(<EditaCamp c={c} k0={t} l={l} ve={semOc(l, veo)} troca={troca} fim={setPs} />)
            }
          />
        )}
        {lixo > 0 && (
          <p className="lin dsf">
            <span>{lixo > 1 ? `${lixo} fichas apagadas.` : 'Ficha apagada.'}</span>
            <button className="b s" onClick={volta}>
              Desfazer
            </button>
          </p>
        )}
        {sel && (
          <div className="brs" role="toolbar" aria-label="Fichas selecionadas">
            <b>{mar.length === 1 ? '1 marcada' : `${mar.length} marcadas`}</b>
            <button
              className="b s"
              onClick={() => setSel(mar.length === m.length ? [] : m.map((x) => x.id))}
            >
              {mar.length === m.length ? 'Desmarcar' : 'Marcar todas'}
            </button>
            {rep.length > 0 && (
              <button className="b s" onClick={() => setSel(rep)}>
                Marcar repetidas ({rep.length})
              </button>
            )}
            <span className="flex-1" />
            <button
              className="b s"
              disabled={!mar.length}
              onClick={() =>
                salva(
                  mar.map((x) => x.f),
                  mar.length === 1
                    ? slug(mar[0].f.nome || 'ficha')
                    : t === 'a'
                      ? 'meus-agentes'
                      : 'minhas-criaturas',
                )
              }
            >
              Salvar JSON
            </button>
            <button
              className="b s"
              disabled={!mar.length}
              onClick={() => {
                const o = !mar.every((x) => x.f.ocu);
                mar.forEach((x) => troca(x.id, { ...x.f, ocu: o }));
                setSel([]);
              }}
            >
              {mar.length > 0 && mar.every((x) => x.f.ocu) ? 'Mostrar' : 'Esconder'}
            </button>
            <button
              className="b s"
              disabled={!mar.length}
              onClick={() => open(<PoeCamp l={mar} troca={troca} />)}
            >
              Pôr em pasta
            </button>
            <button
              className="b s p"
              disabled={!mar.length}
              onClick={async () => {
                if (
                  await apaga(
                    mar.map((x) => x.id),
                    mar[0].f.nome,
                  )
                )
                  setSel(null);
              }}
            >
              Apagar
            </button>
          </div>
        )}
        {t === 'k' && (
          <Campanhas
            l={l}
            ve={semOc(l, veo)}
            ab={cn}
            setAb={setCn}
            verF={verF}
            abre={abre}
            troca={troca}
            salva={salva}
          />
        )}
        {t !== 'k' && ps && !m.length && !gr.length && !q && (
          <p className="vaz">
            {t === 'a' ? 'Nenhum personagem nesta pasta.' : 'Nenhuma criatura nesta pasta.'} Use
            “Pôr em pasta” no menu de uma ficha.
          </p>
        )}
        {m.length > 0 && (
          <>
            <div className="sfh">
              <h2>
                <Etq v={0}>{t === 'a' ? 'Suas fichas' : 'Suas criaturas'}</Etq>
              </h2>
              <small>{m.length}</small>
              <span className="flex-1" />
              <Seg
                o={
                  [
                    ['rec', 'Recentes'],
                    ['nome', 'Nome'],
                    ['camp', t === 'a' ? 'Campanha' : 'Elemento'],
                  ] as const
                }
                v={ord}
                on={setOrd}
              />
            </div>
            {blo.map(([bn, bl]) => (
              <div key={bn} className="grid gap-2">
                {bn && (
                  <h3 className="cmh">
                    {bn}
                    <small>{bl.length}</small>
                  </h3>
                )}
                <div className="bib">
                  {bl.map(({ id, f }) => (
                    <Carta
                      key={id}
                      f={f}
                      sel={sel ? sel.includes(id) : undefined}
                      on={() => (sel ? alt(id) : abre(id))}
                      fav={() => troca(id, { ...f, fav: !f.fav })}
                      apaga={() => void apaga([id], f.nome)}
                      esc={() => troca(id, { ...f, ocu: !f.ocu })}
                      camp={() => open(<PoeCamp l={[{ id, f }]} troca={troca} />)}
                      dup={() => {
                        const b = f.nome.replace(/( \d+)+$/, ''),
                          u = l.map((x) => x.f.nome);
                        let k = 2;
                        while (u.includes(`${b} ${k}`)) k++;
                        poe({ ...f, fav: false, nome: `${b} ${k}` });
                      }}
                      salva={() => salva([f], slug(f.nome || 'ficha'))}
                    />
                  ))}
                </div>
              </div>
            ))}
          </>
        )}
        {gr.map((g, i) => {
          const z = g.l.filter((f) => hit(q, f.nome, f.t === 'a' ? `${f.perf} ${f.ocup}` : f.ele));
          return z.length ? (
            <div key={g.t} className="grid gap-3">
              <h2 className="gh" style={CG[g.t] ? cvar(CG[g.t]) : undefined}>
                <Etq v={i + 1}>{g.t}</Etq>
                <small>{g.x}</small>
              </h2>
              <div className="bib">
                {z.map((f) => (
                  <Carta key={f.nome} f={f} on={() => verF(f)} />
                ))}
              </div>
            </div>
          ) : null;
        })}
      </section>
      <p className="di cre">
        Contém material gerado por inteligência artificial. Tem terror, violência e morte.
      </p>
    </>
  );
}
const Sobre = () => (
  <div className="sob">
    <img
      className="selo"
      src={SELO}
      alt="Selo da Comunidade de Ordem Paranormal: não oficial, não canônico"
    />
    <div className="ric di">
      <p>
        Este é um conteúdo não oficial, publicado sob a Licença da Comunidade de Ordem Paranormal.
      </p>
      <p>Contém material gerado por inteligência artificial. Tem terror, violência e morte.</p>
      <p>
        Personagens, criaturas e artes dos playtests são da Jambô e da equipe de Ordem Paranormal,
        com os textos reescritos. As missões são resumos das dos playtests. Os temas Higan, Areia,
        Fita e Alcázar, as folhas novas de monstro, os rituais, a lista da loja e as outras
        criaturas foram criados para esta ficha.
      </p>
      <p>
        O que está marcado como homebrew não é oficial. Parte das vocações vem do site de fãs
        Dossiê. O descanso, os eventos de investigação, as pistas-chave, as habilidades de criatura
        em peças e algumas de perfil foram adaptados do VULCAN e do Engenharia Reversa, documentos
        de fãs.
      </p>
      <p>
        Os símbolos das habilidades são do Game-icons.net, de Lorc, Delapouite e outros autores, na
        licença CC BY 3.0.
      </p>
    </div>
  </div>
);
