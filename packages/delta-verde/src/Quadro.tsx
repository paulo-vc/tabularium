import type { PointerEvent } from 'react';
import type { Cartao, MudaQuadro } from './tipos';
import { useRef, useState } from 'react';
import { confirma } from './Confirmacao';
import { porque, escolheArquivo, leRetrato } from './arquivos';
import { ALTURA, LARGURA, TIPOS_DE_CARTAO } from './quadro-dados';
import { Figura, BotaoIcone, Campo, Janela, Texto, estilo, useFicha } from './ui';
import { novoId } from './regras';

/** O cartão sob o dedo: onde pegou e se já andou. */
interface Toque {
  id: string;
  dx: number;
  dy: number;
  x0: number;
  y0: number;
  foi: boolean;
}

export function Quadro({ v, on }: { v: Cartao[]; on: MudaQuadro }) {
  const { open } = useFicha();
  const [arrastado, setArrastado] = useState<{ id: string; x: number; y: number } | null>(null);
  const [ponta, setPonta] = useState<string | null>(null);
  const [ligando, setLigando] = useState(false);
  const [destaque, setDestaque] = useState('');
  const toque = useRef<Toque | null>(null);
  const quadro = useRef<HTMLDivElement>(null);
  const lugar = (cartao: Cartao) =>
    arrastado?.id === cartao.id ? [arrastado.x, arrastado.y] : [cartao.px, cartao.py];
  const largura = Math.max(900, ...v.map((item) => item.px + LARGURA + 60));
  const altura = Math.max(520, ...v.map((item) => item.py + 220));
  const porId = Object.fromEntries(v.map((item) => [item.id, item]));
  const poe = (tipo: string) => {
    const area = quadro.current;
    const px = (area?.scrollLeft ?? 0) + 24 + (v.length % 4) * 34;
    const py = (area?.scrollTop ?? 0) + 24 + (v.length % 5) * 30;
    const novo = { id: novoId(), t: tipo, n: '', x: '', px: px, py: py, l: [] };
    on((cartoes) => [...cartoes, novo]);
    open(<EditorDeCartao c={novo} on={on} />);
  };
  const liga = (id: string) => {
    if (!ponta) {
      setPonta(id);
      return;
    }
    if (ponta !== id) {
      const outro = ponta;
      on((cartoes) => {
        const ligados = cartoes.some(
          (cartao) =>
            (cartao.id === outro && cartao.l.includes(id)) ||
            (cartao.id === id && cartao.l.includes(outro)),
        );
        return cartoes.map((cartao) =>
          ligados
            ? cartao.id === outro
              ? { ...cartao, l: cartao.l.filter((item) => item !== id) }
              : cartao.id === id
                ? { ...cartao, l: cartao.l.filter((item) => item !== outro) }
                : cartao
            : cartao.id === outro
              ? { ...cartao, l: [...cartao.l, id] }
              : cartao,
        );
      });
    }
    setPonta(null);
  };
  const pega = (evento: PointerEvent<HTMLButtonElement>, cartao: Cartao) => {
    if (!ligando) {
      evento.currentTarget.setPointerCapture(evento.pointerId);
      toque.current = {
        id: cartao.id,
        dx: evento.clientX - cartao.px,
        dy: evento.clientY - cartao.py,
        x0: evento.clientX,
        y0: evento.clientY,
        foi: false,
      };
    }
  };
  const move = (evento: PointerEvent) => {
    const pego = toque.current;
    if (pego) {
      if (!!pego.foi || !(Math.hypot(evento.clientX - pego.x0, evento.clientY - pego.y0) < 6)) {
        pego.foi = true;
        setArrastado({
          id: pego.id,
          x: Math.max(0, evento.clientX - pego.dx),
          y: Math.max(0, evento.clientY - pego.dy),
        });
      }
    }
  };
  const larga = (cartao: Cartao) => {
    const pego = toque.current;
    toque.current = null;
    if (pego?.foi && arrastado) {
      on((cartoes) =>
        cartoes.map((cartao) =>
          cartao.id === pego.id
            ? { ...cartao, px: Math.round(arrastado.x), py: Math.round(arrastado.y) }
            : cartao,
        ),
      );
    }
    setArrastado(null);
    if (ligando) {
      liga(cartao.id);
    } else if (pego && !pego.foi) {
      open(<EditorDeCartao c={cartao} on={on} />);
    }
  };
  const arruma = () =>
    on((cartoes) => {
      const grupos = TIPOS_DE_CARTAO.map((tipo) => tipo[0]);
      const juntos = [...cartoes].sort((a, b) => grupos.indexOf(a.t) - grupos.indexOf(b.t));
      const colunas = Math.max(2, Math.ceil(Math.sqrt(juntos.length * 1.4)));
      return juntos.map((item, i) => ({
        ...item,
        px: 24 + (i % colunas) * (LARGURA + 46),
        py: 24 + Math.floor(i / colunas) * (ALTURA + 74),
      }));
    });
  return (
    <section className="pan">
      <div className="pt flex-wrap">
        <h2>Quadro</h2>
        <button
          className={`b s${ligando ? ' sel' : ''}`}
          aria-pressed={ligando}
          onClick={() => {
            setLigando(!ligando);
            setPonta(null);
          }}
        >
          Ligar com barbante
        </button>
        <button className="b s" onClick={arruma} disabled={v.length < 2}>
          Arrumar
        </button>
      </div>
      <div className="flex flex-wrap gap-1.5 mb-3">
        {TIPOS_DE_CARTAO.map(([chave, nome, cor]) => (
          <button key={chave} className="b s" onClick={() => poe(chave)}>
            <i style={{ width: 11, height: 11, borderRadius: 2, background: cor }} />
            {'+ '}
            {nome}
          </button>
        ))}
        {v.length > 5 && (
          <select
            aria-label="Destacar"
            className="!w-auto"
            value={destaque}
            onChange={(evento) => setDestaque(evento.target.value)}
          >
            <option value="">Destacar todos</option>
            {TIPOS_DE_CARTAO.map(([chave, nome]) => (
              <option key={chave} value={chave}>
                {'Só '}
                {nome.toLowerCase()}
              </option>
            ))}
          </select>
        )}
      </div>
      {ligando && (
        <p className="cd mb-2" role="status">
          {ponta
            ? 'Agora toque no outro cartão. Se já estiverem ligados, o barbante sai.'
            : 'Toque no primeiro cartão.'}
        </p>
      )}
      <div className="qd" ref={quadro}>
        <div style={{ width: largura, height: altura, position: 'relative' }}>
          <svg width={largura} height={altura} aria-hidden="true">
            {v.flatMap((item) =>
              item.l.map((item2) => {
                const outro = porId[item2];
                if (!outro) {
                  return null;
                }
                const [x1, y1] = lugar(item);
                const [x2, y2] = lugar(outro);
                const deX = x1 + LARGURA / 2;
                const deY = y1 + 7;
                const ateX = x2 + LARGURA / 2;
                const ateY = y2 + 7;
                return (
                  <path
                    key={item.id + item2}
                    d={`M${deX} ${deY}Q${(deX + ateX) / 2} ${(deY + ateY) / 2 + Math.min(46, Math.hypot(deX - ateX, deY - ateY) * 0.12)} ${ateX} ${ateY}`}
                  />
                );
              }),
            )}
          </svg>
          {v.map((item) => {
            const [x, y] = lugar(item);
            const tipo = TIPOS_DE_CARTAO.find((tipo) => tipo[0] === item.t) ?? TIPOS_DE_CARTAO[0];
            return (
              <button
                key={item.id}
                type="button"
                className={`ct${ponta === item.id ? ' lig' : ''}${arrastado?.id === item.id ? ' mv' : ''}${item.ok ? ' ok' : ''}`}
                style={{
                  ...estilo({ '--c': tipo[2] }),
                  left: x,
                  top: y,
                  width: LARGURA,
                  opacity: destaque && destaque !== item.t ? 0.25 : 1,
                  touchAction: ligando ? undefined : 'none',
                }}
                aria-label={`${tipo[1]}: ${item.n || 'sem nome'}`}
                onPointerDown={(evento) => pega(evento, item)}
                onPointerMove={move}
                onPointerUp={() => larga(item)}
                onPointerCancel={() => {
                  toque.current = null;
                  setArrastado(null);
                }}
                onKeyDown={(evento) => {
                  if (evento.key === 'Enter' || evento.key === ' ') {
                    evento.preventDefault();
                    if (ligando) {
                      liga(item.id);
                    } else {
                      open(<EditorDeCartao c={item} on={on} />);
                    }
                  }
                }}
              >
                <i className="tac" />
                {item.img && <img src={item.img} alt="" draggable={false} />}
                <span className="ctt">
                  <Figura n={item.t} s={15} />
                  {tipo[1]}
                </span>
                <b>{item.n || 'Sem nome'}</b>
                {item.x && <span className="ctx">{item.x}</span>}
              </button>
            );
          })}
          {!v.length && (
            <p className="dim absolute left-6 top-6">
              Ponha a primeira pista. Arraste para mudar de lugar e toque para abrir.
            </p>
          )}
        </div>
      </div>
    </section>
  );
}

function EditorDeCartao({ c, on }: { c: Cartao; on: MudaQuadro }) {
  const { close, toast } = useFicha();
  const [cartao, setCartao] = useState<Cartao>(c);
  const muda = (troca: Partial<Cartao>) => setCartao({ ...cartao, ...troca });
  const guarda = () => {
    on((cartoes) =>
      cartoes.map((cartao2) =>
        cartao2.id === c.id
          ? { ...cartao2, t: cartao.t, n: cartao.n, x: cartao.x, img: cartao.img, ok: cartao.ok }
          : cartao2,
      ),
    );
    close();
  };
  return (
    <Janela
      t="Cartão"
      w={520}
      on={guarda}
      foot={
        <>
          <button
            className="b g mr-auto"
            onClick={async () => {
              if (
                (!c.n && !cartao.n && !cartao.x) ||
                (await confirma({
                  title: 'Tirar este cartão?',
                  message: 'Os barbantes dele saem junto.',
                  confirmLabel: 'Tirar',
                  danger: true,
                }))
              ) {
                on((cartoes) =>
                  cartoes
                    .filter((cartao) => cartao.id !== c.id)
                    .map((cartao) => ({ ...cartao, l: cartao.l.filter((item) => item !== c.id) })),
                );
                close();
              }
            }}
          >
            Tirar
          </button>
          <button className="b p" onClick={guarda}>
            Pronto
          </button>
        </>
      }
    >
      <div className="grid gap-3">
        <div className="flex flex-wrap gap-1.5">
          {TIPOS_DE_CARTAO.map(([chave, nome]) => (
            <button
              key={chave}
              className={`b s${cartao.t === chave ? ' sel' : ''}`}
              aria-pressed={cartao.t === chave}
              onClick={() => muda({ t: chave })}
            >
              {nome}
            </button>
          ))}
        </div>
        <Campo l="Nome">
          <Texto v={cartao.n} on={(valor) => muda({ n: valor })} />
        </Campo>
        <Campo l="O que se sabe">
          <Texto area rows={5} v={cartao.x} on={(valor) => muda({ x: valor })} />
        </Campo>
        <div className="flex flex-wrap items-center gap-2">
          <button
            className="b s"
            onClick={async () => {
              const arquivo = await escolheArquivo('image/*');
              if (arquivo) {
                try {
                  muda({ img: await leRetrato(arquivo) });
                } catch (erro) {
                  toast(porque(erro));
                }
              }
            }}
          >
            {cartao.img ? 'Trocar a foto' : 'Pôr foto'}
          </button>
          {cartao.img && <BotaoIcone n="x" t="Tirar a foto" on={() => muda({ img: undefined })} />}
          <label className="flex items-center gap-2 ml-auto">
            <input
              type="checkbox"
              checked={!!cartao.ok}
              onChange={(evento) => muda({ ok: evento.target.checked })}
            />
            Resolvido
          </label>
        </div>
      </div>
    </Janela>
  );
}

export function QuadroDaFicha() {
  const { s, up } = useFicha();
  return (
    <Quadro v={s.qd} on={(valor) => up('quadro', (antes) => ({ ...antes, qd: valor(antes.qd) }))} />
  );
}
