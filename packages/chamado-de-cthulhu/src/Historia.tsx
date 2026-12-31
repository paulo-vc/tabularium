import type { Ficha } from './tipos';
import { Traumas } from './Sanidade';
import { dado } from './dados';
import { novoId } from './regras';
import { ANTECEDENTES, TALENTOS } from './textos';
import { BotaoIcone, Painel, Texto, Traco, useFicha } from './ui';

export function Historia() {
  const { s, up } = useFicha();
  const sorteia = (chave: string, prontos: string[]) =>
    up('história', (antes) => ({
      ...antes,
      h: {
        ...antes.h,
        [chave]: [antes.h[chave], prontos[dado(prontos.length) - 1]].filter(Boolean).join(' '),
      },
    }));
  return (
    <div className="g2">
      <section className="pan">
        <div className="pt">
          <h2>História</h2>
        </div>
        <p className="dim mb-3 text-[.9rem]">
          A estrela marca a conexão-chave: o que segura esta pessoa quando o resto cai.
        </p>
        <div className="grid gap-3">
          {ANTECEDENTES.map(([chave, nome, prontos]) => (
            <div key={chave}>
              <div className="flex items-center gap-1 mb-1">
                <button
                  className={`ib${s.ch === chave ? ' ac' : ''}`}
                  aria-pressed={s.ch === chave}
                  aria-label={`${nome}: conexão-chave`}
                  onClick={() =>
                    up('conexão', (antes) => ({ ...antes, ch: antes.ch === chave ? '' : chave }))
                  }
                >
                  <Traco n="estrela" s={18} f={s.ch === chave} />
                </button>
                <b className="flex-1">{nome}</b>
                {prontos.length > 0 && (
                  <button className="b s" onClick={() => sorteia(chave, prontos)}>
                    Sortear
                  </button>
                )}
              </div>
              <Texto
                area
                rows={2}
                aria-label={nome}
                v={s.h[chave] ?? ''}
                on={(valor) =>
                  up(`campo ${chave}`, (antes) => ({ ...antes, h: { ...antes.h, [chave]: valor } }))
                }
              />
            </div>
          ))}
        </div>
      </section>
      <div className="grid gap-4">
        <Traumas />
        {s.op.pulp && <Talentos />}
        <section className="pan">
          <div className="pt">
            <h2>Caderno</h2>
            <button
              className="b s p"
              onClick={() =>
                up('nota', (antes) => ({
                  ...antes,
                  notas: [{ id: novoId(), t: '', x: '' }, ...antes.notas],
                }))
              }
            >
              Nova nota
            </button>
          </div>
          {s.notas.map((nota) => {
            const muda = (parte: Partial<Ficha['notas'][number]>) =>
              up('campo nota', (antes) => ({
                ...antes,
                notas: antes.notas.map((nota2) =>
                  nota2.id === nota.id ? { ...nota2, ...parte } : nota2,
                ),
              }));
            return (
              <div key={nota.id} className="cd mb-2 grid gap-1.5">
                <div className="flex gap-1.5">
                  <Texto
                    aria-label="Título"
                    placeholder="Título"
                    v={nota.t}
                    on={(valor) => muda({ t: valor })}
                  />
                  <BotaoIcone
                    n="x"
                    t="Apagar nota"
                    on={() =>
                      up('nota', (antes) => ({
                        ...antes,
                        notas: antes.notas.filter((nota2) => nota2.id !== nota.id),
                      }))
                    }
                  />
                </div>
                <Texto
                  area
                  rows={4}
                  aria-label="Nota"
                  placeholder="Pistas, nomes, dúvidas"
                  v={nota.x}
                  on={(valor) => muda({ x: valor })}
                />
              </div>
            );
          })}
          {!s.notas.length && <p className="dim">Pistas, contatos e o que não bate.</p>}
        </section>
      </div>
    </div>
  );
}

export const Talentos = () => {
  const { s, up } = useFicha();
  return (
    <Painel t={`Talentos (${s.tal.length} de 2)`}>
      <div className="grid gap-1.5 max-h-[420px] overflow-auto">
        {TALENTOS.map(([nome, efeito]) => {
          const tem = s.tal.includes(nome);
          return (
            <button
              key={nome}
              className={`opt${tem ? ' sel' : ''}`}
              aria-pressed={tem}
              onClick={() =>
                up('talento', (antes) => ({
                  ...antes,
                  tal: tem ? antes.tal.filter((talento) => talento !== nome) : [...antes.tal, nome],
                }))
              }
            >
              <span>
                <b>{nome}</b>
                <span className="block dim2 text-[.9rem]">{efeito}</span>
              </span>
            </button>
          );
        })}
      </div>
    </Painel>
  );
};
