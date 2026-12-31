import type { CampoDaFicha, Ficha } from './tipos';
import { novoId } from './regras';
import { ASSUNTOS } from './textos';
import { BotaoIcone, Campo, Painel, Texto, useFicha } from './ui';

export function Historia() {
  const { s, up } = useFicha();
  return (
    <div className="g2">
      <Painel t="História">
        <div className="nmob mb-4">
          <div className="grid grid-cols-2 gap-2 w-full">
            {(
              [
                ['emp', 'Para quem trabalha'],
                ['jog', 'Jogador'],
                ['idade', 'Idade'],
                ['sexo', 'Gênero'],
                ['nac', 'Nasceu em'],
                ['edu', 'Formação'],
              ] satisfies [CampoDaFicha, string][]
            ).map(([chave, nome]) => (
              <Campo key={chave} l={nome}>
                <Texto
                  v={s[chave]}
                  on={(valor) => up(`campo ${chave}`, (antes) => ({ ...antes, [chave]: valor }))}
                />
              </Campo>
            ))}
          </div>
        </div>
        <div className="grid gap-3">
          {ASSUNTOS.map(([chave, nome]) => (
            <Campo key={chave} l={nome}>
              <Texto
                area
                rows={3}
                v={s.h[chave] ?? ''}
                on={(valor) =>
                  up(`campo ${chave}`, (antes) => ({ ...antes, h: { ...antes.h, [chave]: valor } }))
                }
              />
            </Campo>
          ))}
        </div>
      </Painel>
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
                v={nota.x}
                on={(valor) => muda({ x: valor })}
              />
            </div>
          );
        })}
        {!s.notas.length && <p className="dim">Placas, horários e o que não bate.</p>}
      </section>
    </div>
  );
}
