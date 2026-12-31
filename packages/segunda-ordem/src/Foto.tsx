/* Foto pequena de uma relação ou de um item. */
import { useEffect, useRef, useState } from 'react';
import { OFI } from './oficiais';
import { pick } from './arq';
import { Ln, Mod, cvar, useApp } from './ui';
import { corU, type F } from './tipos';
const abre = (u: string) =>
  new Promise<HTMLImageElement>((ok, no) => {
    const i = new Image();
    i.onload = () => ok(i);
    i.onerror = () => no(new Error('Não consegui abrir essa imagem.'));
    i.src = u;
  });
interface Cx {
  x: number;
  y: number;
  l: number;
}
const FN = '#191516';
/** Onde o rosto deve estar. Corpo inteiro pega o alto, meio corpo pega mais, foto comum pega quase tudo. */
function rosto(im: HTMLImageElement): Cx {
  const W = im.width,
    H = im.height,
    q = Math.min(1, 220 / Math.max(W, H)),
    w = Math.max(1, Math.round(W * q)),
    h = Math.max(1, Math.round(H * q)),
    k = document.createElement('canvas');
  k.width = w;
  k.height = h;
  const g = k.getContext('2d', { willReadFrequently: true })!;
  g.drawImage(im, 0, 0, w, h);
  const d = g.getImageData(0, 0, w, h).data;
  let x0 = w,
    x1 = 0,
    y0 = h,
    y1 = 0,
    n = 0;
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++)
      if (d[(y * w + x) * 4 + 3] > 90) {
        n++;
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (y < y0) y0 = y;
        if (y > y1) y1 = y;
      }
  const m = Math.min(W, H);
  if (!n || n > w * h * 0.94) return { l: m, x: (W - m) / 2, y: Math.max(0, (H - m) * 0.12) };
  const bw = x1 - x0 + 1,
    bh = y1 - y0 + 1,
    r = bh / bw,
    f = r > 2.1 ? 0.21 : r > 1.55 ? 0.3 : 0.44,
    l = Math.min(bh * f, Math.max(bw, bh * 0.2) * 1.1);
  let s = 0,
    c = 0;
  for (let y = y0; y < Math.min(h, y0 + l * 0.7); y++)
    for (let x = x0; x <= x1; x++)
      if (d[(y * w + x) * 4 + 3] > 90) {
        s += x;
        c++;
      }
  return { l: l / q, x: (s / Math.max(1, c) - l / 2) / q, y: (y0 - l * 0.06) / q };
}
const LADO = 208;
function corta(im: HTMLImageElement, b: Cx) {
  const c = document.createElement('canvas');
  c.width = c.height = LADO;
  const g = c.getContext('2d')!;
  g.fillStyle = FN;
  g.fillRect(0, 0, LADO, LADO);
  g.imageSmoothingQuality = 'high';
  const e = LADO / b.l;
  g.drawImage(im, -b.x * e, -b.y * e, im.width * e, im.height * e);
  return c.toDataURL('image/jpeg', 0.86);
}
/** Ajuste do corte: arrasta para mover, e a barra aproxima. */
function Recorte({ u, on }: { u: string; on: (u: string) => void }) {
  const { close, toast } = useApp(),
    [im, setIm] = useState<HTMLImageElement | null>(null),
    [b, setB] = useState<Cx>({ x: 0, y: 0, l: 1 }),
    p = useRef<{ x: number; y: number; b: Cx } | null>(null),
    V = 272;
  useEffect(() => {
    let vivo = true;
    abre(u)
      .then((i) => {
        if (vivo) {
          setIm(i);
          setB(rosto(i));
        }
      })
      .catch((e: Error) => {
        toast(e.message);
        close();
      });
    return () => {
      vivo = false;
    };
  }, [u]);
  if (!im)
    return (
      <Mod t="Ajustar a foto" w={420}>
        <p className="di">Abrindo.</p>
      </Mod>
    );
  const M = Math.max(im.width, im.height) * 1.15,
    m = Math.min(im.width, im.height) * 0.1,
    e = V / b.l,
    zoom = (l: number) =>
      setB((q) => {
        const n = Math.max(m, Math.min(M, l));
        return { l: n, x: q.x + (q.l - n) / 2, y: q.y + (q.l - n) / 2 };
      }),
    anda = (x: number, y: number) => setB((q) => ({ ...q, x: q.x + x * q.l, y: q.y + y * q.l })),
    z = Math.round((100 * Math.log(M / b.l)) / Math.log(M / m));
  return (
    <Mod
      t="Ajustar a foto"
      w={420}
      foot={
        <button
          className="b p"
          onClick={() => {
            on(corta(im, b));
            close();
          }}
        >
          Usar esta foto
        </button>
      }
    >
      <div className="grid gap-4 justify-items-center">
        <div
          className="rcv"
          style={{ width: V, height: V }}
          tabIndex={0}
          role="group"
          aria-label="Foto. Use as setas para mover"
          onKeyDown={(k) => {
            const d = (
              {
                ArrowLeft: [0.03, 0],
                ArrowRight: [-0.03, 0],
                ArrowUp: [0, 0.03],
                ArrowDown: [0, -0.03],
              } as Record<string, number[]>
            )[k.key];
            if (d) {
              k.preventDefault();
              anda(d[0], d[1]);
            }
          }}
          onWheel={(k) => zoom(b.l * (k.deltaY > 0 ? 1.06 : 0.94))}
          onPointerDown={(k) => {
            k.currentTarget.setPointerCapture(k.pointerId);
            p.current = { x: k.clientX, y: k.clientY, b };
          }}
          onPointerMove={(k) => {
            const q = p.current;
            if (q)
              setB({ ...q.b, x: q.b.x - (k.clientX - q.x) / e, y: q.b.y - (k.clientY - q.y) / e });
          }}
          onPointerUp={() => {
            p.current = null;
          }}
          onPointerCancel={() => {
            p.current = null;
          }}
        >
          <img
            src={u}
            alt=""
            draggable={false}
            style={{
              width: im.width * e,
              height: im.height * e,
              transform: `translate(${-b.x * e}px,${-b.y * e}px)`,
            }}
          />
        </div>
        <p className="di">Arraste a foto para mover.</p>
        <label className="fd w-full">
          <span className="lab">Aproximar</span>
          <input
            type="range"
            min={0}
            max={100}
            value={z}
            onChange={(k) => zoom(M * Math.pow(m / M, Number(k.target.value) / 100))}
          />
        </label>
        <button type="button" className="lk" onClick={() => setB(rosto(im))}>
          Voltar ao começo
        </button>
      </div>
    </Mod>
  );
}
export function Foto({
  u,
  n,
  on,
  gente,
}: {
  u?: string;
  n: string;
  on: (u: string, nome?: string) => void;
  gente?: boolean;
}) {
  const { open, close, lista, f } = useApp(),
    usa = (q: string, nome?: string) => open(<Recorte u={q} on={(x) => on(x, nome)} />),
    arq = async () => {
      const a = await pick('image/*');
      if (a) usa(URL.createObjectURL(a));
    };
  const abreEsc = () => {
    const l = [...lista().map((q) => q.f), ...OFI.flatMap((g) => g.l)].filter(
        (q: F) => q.img.u && q !== f,
      ),
      v = new Set<string>(),
      un = l.filter((q) => !v.has(q.nome) && v.add(q.nome));
    open(
      <Mod t="Foto" w={640}>
        <div className="grid gap-4">
          <div className="lin">
            <button className="b p" onClick={arq}>
              Escolher do aparelho
            </button>
            {u && (
              <button
                className="b"
                onClick={() => {
                  on('');
                  close();
                }}
              >
                Tirar a foto
              </button>
            )}
          </div>
          {gente && un.length > 0 && (
            <>
              <h3>Ou use a de uma ficha</h3>
              <div className="fgs">
                {un.map((q) => (
                  <button key={q.nome} style={cvar(corU(q))} onClick={() => usa(q.img.u, q.nome)}>
                    <img src={q.img.u} alt="" />
                    <span>{q.nome || 'Sem nome'}</span>
                  </button>
                ))}
              </div>
            </>
          )}
        </div>
      </Mod>,
    );
  };
  return (
    <button
      type="button"
      className="fto"
      title={u ? 'Trocar a foto' : 'Pôr foto'}
      aria-label={`Foto de ${n || 'novo'}`}
      onClick={() => (gente || u ? abreEsc() : void arq())}
    >
      {u ? <img src={u} alt="" /> : <Ln n="img" s={22} />}
    </button>
  );
}
