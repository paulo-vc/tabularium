import { Fragment, type ReactNode } from 'react';
import { Barra, Descansar, SofrerDano } from './Barras';
import { Cabecalho } from './Cabecalho';
import { Caracteristicas } from './Caracteristicas';
import { Pericias } from './TelaDePericias';
import { useRolagem } from './Rolagem';
import { TesteDeSanidade } from './Sanidade';
import { partesVisiveis } from './temas';
import { useFicha } from './ui';

export function Principal() {
  const { s, c, open } = useFicha();
  const { teste } = useRolagem();
  const partes: Partial<Record<string, ReactNode>> = {
    cab: <Cabecalho />,
    atr: <Caracteristicas />,
    bar: (
      <>
        <div className="cxs">
          <Barra
            k="pv"
            t="Vida"
            max={c.pvM}
            ex={<button onClick={() => open(<SofrerDano />)}>Sofrer dano</button>}
          />
          <Barra
            k="san"
            t="Sanidade"
            max={c.sanM}
            ex={<button onClick={() => open(<TesteDeSanidade />)}>Testar</button>}
          />
          <Barra
            k="pm"
            t="Magia"
            max={c.pmM}
            ex={<button onClick={() => open(<Descansar />)}>Descansar</button>}
          />
          <Barra
            k="sorte"
            t="Sorte"
            max={99}
            ex={
              <button onClick={() => teste({ n: 'Sorte', k: s.sorte, livre: true })}>Testar</button>
            }
          />
        </div>
      </>
    ),
    per: (
      <div className="sope">
        <Pericias />
      </div>
    ),
  };
  return (
    <div className="grid gap-3">
      {partesVisiveis(s.tm).map((item) => (
        <Fragment key={item}>{partes[item]}</Fragment>
      ))}
    </div>
  );
}
