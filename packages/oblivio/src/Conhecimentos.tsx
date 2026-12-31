import { dificuldade } from './automacao';
import { bonusDe, comBonus } from './regras';
import { useRolagem } from './Rolagem';
import { CONHECIMENTOS } from './textos';
import { Desenho, Numero, useFicha } from './ui';

/** Os testes que a Náusea atrapalha. */
const FISICOS = ['esforco', 'reflexos'];

export function Conhecimentos() {
  const ficha = useFicha();
  const { s, c, up } = ficha;
  const { testa } = useRolagem();
  const marcados = CONHECIMENTOS.filter(({ k }) => s.conh[k]).length;
  const bonus = (quanto: number) =>
    up('esp', (antes) => ({ ...antes, espbonus: Math.max(0, antes.espbonus + quanto) }));
  return (
    <>
      <div className="topo">
        Especializados:{' '}
        <span className={marcados > c.especialidades ? 'warn' : ''}>{marcados}</span>/
        <span className="badge">{c.especialidades}</span>{' '}
        <button className="espb" aria-label="Uma especialidade a menos" onClick={() => bonus(-1)}>
          −
        </button>
        <button
          className="espb"
          aria-label="Uma especialidade a mais"
          title="Quem Sabe ou Sabe-tudo"
          onClick={() => bonus(1)}
        >
          +
        </button>{' '}
        <span className="miudo">(3+½ Mente{s.espbonus ? ` +${s.espbonus}` : ''})</span>
      </div>
      {CONHECIMENTOS.map(({ k, n, cor, x }) => {
        const on = !!s.conh[k];
        const { especializado, daCompanhia, original, valor } = bonusDe(s, k);
        const mudou = valor !== original;
        const poe = (quanto: number) => up(`conh ${k}`, (antes) => comBonus(antes, k, quanto));
        const tipo = FISICOS.includes(k) ? 'fisico' : 'outro';
        const { por } = dificuldade(s, tipo);
        return (
          <div
            key={k}
            className={`con${especializado ? ' esp' : ''}`}
            style={especializado ? { borderColor: cor, background: `${cor}1f` } : undefined}
          >
            <div className="conhead">
              <Desenho n={`con_${k}`} className="cicon" />
              <button
                className="ck"
                role="checkbox"
                aria-checked={on}
                aria-label={`Especialista em ${n}`}
                style={on ? { background: cor, borderColor: cor, color: '#0a0a0a' } : undefined}
                onClick={() =>
                  up('conh', (antes) => ({
                    ...antes,
                    conh: { ...antes.conh, [k]: !antes.conh[k] },
                  }))
                }
              >
                ✓
              </button>
              <button
                className="nm rola"
                style={{ color: cor }}
                aria-label={`Rolar ${n}`}
                onClick={() =>
                  testa({
                    n,
                    zona: dificuldade(s, tipo).zona,
                    esp: especializado,
                    mais: valor - (especializado ? 2 : 0),
                    dona: ficha,
                  })
                }
              >
                {n}
              </button>
              <span className="bonus" role="group" aria-label={`Bônus de ${n}`}>
                <button aria-label={`${n}: menos 1`} onClick={() => poe(valor - 1)}>
                  −
                </button>
                <Numero
                  className="b2"
                  aria-label={`${n}: bônus`}
                  min={-99}
                  v={valor}
                  on={poe}
                  style={especializado ? { color: cor } : undefined}
                />
                <button aria-label={`${n}: mais 1`} onClick={() => poe(valor + 1)}>
                  +
                </button>
              </span>
            </div>
            {mudou && (
              <button
                className="espb largo volta"
                aria-label={`${n}: voltar ao original`}
                onClick={() => poe(original)}
              >
                ↺ original +{original}
              </button>
            )}
            <div className="condesc">
              {daCompanhia && <b>Pela Companhia. </b>}
              {por && <b className="warn">Mais difícil: {por}. </b>}
              {x}
            </div>
          </div>
        );
      })}
    </>
  );
}
