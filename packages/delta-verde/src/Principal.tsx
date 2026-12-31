import { Fragment, type ReactNode } from 'react';
import { Aviso, Barra, Descansar, PontoDeRuptura, SofrerDano } from './Barras';
import { Cabecalho } from './Cabecalho';
import { Caracteristicas } from './Caracteristicas';
import { Adaptacao } from './TelaDaMente';
import { Pericias } from './TelaDePericias';
import { Ruptura, TesteDeSanidade } from './Sanidade';
import { partesVisiveis } from './temas';
import { useFicha } from './ui';

export function Principal() {
  const { s, c, open } = useFicha();
  const partes: Partial<Record<string, ReactNode>> = {
    cab: <Cabecalho />,
    atr: <Caracteristicas />,
    bar: (
      <>
        <div className="cxs dg">
          <Barra
            k="pv"
            t="Vida"
            max={c.pvM}
            ex={<button onClick={() => open(<SofrerDano />)}>Sofrer dano</button>}
            no={s.pv <= 2 ? <Aviso>{s.pv ? 'Inconsciente' : 'Morto'}</Aviso> : null}
          />
          <Barra
            k="von"
            t="Vontade"
            max={c.vonM}
            ex={<button onClick={() => open(<Descansar />)}>Descansar</button>}
            no={c.baixo ? <Aviso>{s.von ? 'Esgotado: −20 em tudo' : 'Desabou'}</Aviso> : null}
          />
          <Barra
            k="san"
            t="Sanidade"
            max={c.sanM}
            ex={
              <>
                <label className="rup">
                  {'Ruptura '}
                  <PontoDeRuptura />
                </label>
                <button onClick={() => open(<TesteDeSanidade />)}>Testar</button>
              </>
            }
            no={
              <div className="flex flex-wrap gap-x-6 gap-y-1">
                <Adaptacao k="vio" l="Violência" />
                <Adaptacao k="des" l="Desamparo" />
                {s.san <= s.rup && s.san > 0 && (
                  <button className="b s p" onClick={() => open(<Ruptura />)}>
                    Chegou na ruptura: resolver
                  </button>
                )}
              </div>
            }
          />
        </div>
        {s.trm.some((trauma) => trauma.st !== 'c') && (
          <p className="cd">
            <b>Traumas:</b>{' '}
            {s.trm
              .filter((trauma) => trauma.st !== 'c')
              .map((trauma) => trauma.n)
              .join(', ')}
          </p>
        )}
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
