/* Voltar uma ficha pronta ao jeito que ela veio. */
import { OFI } from './oficiais';
import { CRI, CRM, CRO, CRV } from './prontos';
import { uid, type F } from './tipos';
import { CRL } from './monstros-livro';
import { CRY } from './monstros-umbral';
import { Mod, useApp } from './ui';
export const origem = (f: F): F | null => {
  const l: F[] =
      f.t === 'a' ? OFI.flatMap((g) => g.l) : [...CRO, ...CRV, ...CRL, ...CRI, ...CRM, ...CRY],
    n = f.ori || f.nome;
  return l.find((q) => q.nome === n) ?? null;
};
export function Volta({ o }: { o: F }) {
  const { up, close, toast } = useApp(),
    faz = (g: (x: F) => F) => {
      up('original', g);
      close();
      toast('Voltou ao original. Desfazer traz de volta');
    },
    z = structuredClone(o) as F;
  return (
    <Mod t="Voltar ao original" w={560}>
      <div className="opl um">
        <button onClick={() => faz((x) => ({ ...z, ori: o.nome, fav: x.fav }) as F)}>
          <b>Tudo</b>
          <small>A ficha inteira volta a ser {o.nome}, como veio. O que você escreveu sai.</small>
        </button>
        <button
          onClick={() =>
            faz(
              (x) =>
                ({
                  ...x,
                  at: z.at,
                  tmp: z.tmp,
                  per: z.per,
                  px: z.px,
                  oc: z.oc,
                  pv: z.pvM,
                  pvM: z.pvM,
                  pd: z.pdM,
                  pdM: z.pdM,
                  imp: z.imp,
                  impM: z.impM,
                  hab: z.hab.map((h) => ({ ...h, id: uid() })),
                  pa: z.pa,
                  pav: false,
                  ...(z.t === 'c' ? { ac: z.ac, fas: z.fas, fn: 0, rd: z.rd } : {}),
                }) as F,
            )
          }
        >
          <b>Só os números</b>
          <small>Atributos, perícias, PV, PD, habilidades e armadura.</small>
        </button>
        <button onClick={() => faz((x) => ({ ...x, it: z.it }) as F)}>
          <b>Só os itens</b>
          <small>A mochila de quando ela começou.</small>
        </button>
        <button onClick={() => faz((x) => ({ ...x, vis: z.vis, img: z.img }) as F)}>
          <b>Só a aparência</b>
          <small>Tema, cores e imagem.</small>
        </button>
      </div>
    </Mod>
  );
}
