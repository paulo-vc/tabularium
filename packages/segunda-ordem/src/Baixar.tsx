/* Baixar a ficha em imagem. */
import { useState } from 'react';
import { corF } from './tipos';
import { folhaDe, ladosDe, retrato, type Folha, type Lado } from './folhas';
import { fixo } from './traco';
import { pngDe } from './img';
import { salvaImg, slug } from './arq';
import { Esc, FolhaV, Mod, useApp } from './ui';
type Q = Lado | 'lado' | 'baixo' | 'arte' | 'vazia';
export function Baixar() {
  const { f: f0, close, toast } = useApp(),
    f = f0!,
    [q, setQ] = useState<Q>('frente'),
    [w, setW] = useState(2200),
    [j, setJ] = useState<'png' | 'jpg'>('png'),
    [oc, setOc] = useState(false),
    arte = (): Folha => {
      const k = (f.img.u ? f.img.w / Math.max(1, f.img.h) : 0.42) || 0.6,
        h = 1300,
        W = Math.max(500, Math.round(1160 * k + 140));
      fixo.bri = f.vis.bri;
      fixo.tom = f.vis.tom;
      return {
        w: W,
        h,
        c: [
          retrato(
            { ...f.img, x: 0, y: 0, z: 100 },
            W / 2,
            70,
            1160,
            f.vis.rec || corF(f),
            1,
            false,
            W,
            h,
            f.vis.sem,
            corF(f),
          ),
        ],
        toque: '',
      };
    },
    fs = (): Folha[] =>
      q === 'arte'
        ? [arte()]
        : q === 'vazia'
          ? [((z) => ({ ...z, c: z.c.slice(0, -1) }))(folhaDe(f, 'frente'))]
          : q !== 'lado' && q !== 'baixo'
            ? [folhaDe(f, q)]
            : ladosDe(f).map(([l]) => folhaDe(f, l)),
    pv = fs(),
    jpg = j === 'jpg' && q !== 'arte';
  return (
    <Mod
      t="Baixar imagem"
      w={860}
      foot={
        <button
          className="b p gr"
          disabled={oc}
          onClick={async () => {
            setOc(true);
            try {
              const b = await pngDe(
                fs(),
                q === 'arte' ? Math.round(w * 0.45) : w,
                q === 'lado',
                jpg,
              );
              toast(
                (await salvaImg(`${slug(f.nome || 'ficha')}-${q}.${jpg ? 'jpg' : 'png'}`, b))
                  ? 'Imagem salva'
                  : 'A imagem não foi salva',
              );
              close();
            } catch (e) {
              toast((e as Error).message);
              setOc(false);
            }
          }}
        >
          {oc ? 'Desenhando' : `Baixar ${jpg ? 'JPG' : 'PNG'}`}
        </button>
      }
    >
      <div className="grid gap-4">
        <Esc
          l="O que baixar"
          o={
            [
              ...ladosDe(f),
              ['lado', 'Tudo, lado a lado'],
              ['baixo', 'Uma embaixo da outra'],
              ['arte', f.t === 'c' ? 'Só a criatura, sem fundo' : 'Só a pessoa, sem fundo'],
              ['vazia', 'Folha sem os textos'],
            ] as [Q, string][]
          }
          v={q}
          on={setQ}
        />
        <div className="g2">
          <Esc
            l="Tamanho"
            o={
              [
                [1400, 'Leve'],
                [2200, 'Normal'],
                [3600, 'Enorme'],
              ] as const
            }
            v={w}
            on={setW}
          />
          {q !== 'arte' && (
            <Esc
              l="Formato"
              o={
                [
                  ['png', 'PNG'],
                  ['jpg', 'JPG, mais leve'],
                ] as const
              }
              v={j}
              on={setJ}
            />
          )}
        </div>
        <div className={`bxp ${q}`}>
          {pv.map((z, i) => (
            <FolhaV key={q + i} f={z} t="Prévia" />
          ))}
        </div>
      </div>
    </Mod>
  );
}
