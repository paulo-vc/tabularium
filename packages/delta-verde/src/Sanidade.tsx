import { useState } from 'react';
import { DESASTRE, SUCESSO, dado, nivelDoTeste, rolaFormula, umDe } from './dados';
import {
  TERMOS,
  TIPOS_DE_TRAUMA,
  acostuma,
  descontaEmAlguem,
  encaraGatilho,
  entraEmColapso,
  jaAcostumou,
  novoColapso,
  novoTrauma,
  rompe,
  saiDoColapso,
  trataTrauma,
} from './mente';
import { mudaLaco } from './regras';
import { useRolagem } from './Rolagem';
import { CRISES, FONTES, GATILHOS, TRANSTORNOS } from './textos';
import type { Ficha, Fonte, Laco, Trauma } from './tipos';
import { BotaoIcone, Campo, Janela, Numero, Texto, useFicha } from './ui';

const AS_FONTES = ['v', 'd', 'a'] as const;

export function FaixaDeColapso() {
  const { s, up } = useFicha();
  const colapso = s.col;
  const gatilhos = s.trm.filter(
    (trauma) => trauma.on && (!colapso || !colapso.n.startsWith(trauma.n)),
  );
  if (!colapso && !gatilhos.length) {
    return null;
  }
  const passaUma = () =>
    up('colapso', (antes) =>
      antes.col && antes.col.q > 1
        ? { ...antes, col: { ...antes.col, q: antes.col.q - 1 } }
        : saiDoColapso(antes),
    );
  return (
    <div className="fxa" role="status">
      {colapso && (
        <div>
          <span className="flex-1 min-w-[180px]">
            <b>
              {'Em colapso. '}
              {colapso.n}
            </b>
            {colapso.x && <span className="block">{colapso.x}</span>}
          </span>
          <span className="fxq">
            {colapso.q} {colapso.q === 1 ? colapso.u.replace(/s$/, '') : colapso.u}
          </span>
          <button className="b s" onClick={passaUma}>
            Passou uma
          </button>
          <button className="b s" onClick={() => up('colapso', saiDoColapso)}>
            Acabou
          </button>
        </div>
      )}
      {gatilhos.map((trauma) => (
        <div key={trauma.id}>
          <span className="flex-1 min-w-[180px]">
            <b>{trauma.n}.</b> {TERMOS.on}.
          </span>
          <button
            className="b s"
            onClick={() =>
              up('gatilho', (antes) => ({
                ...antes,
                trm: antes.trm.map((trauma2) =>
                  trauma2.id === trauma.id ? { ...trauma2, on: undefined } : trauma2,
                ),
              }))
            }
          >
            Passou
          </button>
        </div>
      ))}
    </div>
  );
}

function JanelaDeColapso() {
  const { s, up, close } = useFicha();
  const [sozinho, setSozinho] = useState(false);
  const rola = (qual?: number) => {
    const colapso = novoColapso(qual, sozinho);
    up('colapso', (antes) => entraEmColapso(antes, colapso));
    close();
  };
  return (
    <Janela
      t="Colapso"
      w={620}
      foot={
        <button className="b p" onClick={() => rola()}>
          Rolar
        </button>
      }
    >
      <div className="flex gap-1.5 mb-3">
        {(
          [
            [false, 'No meio da cena'],
            [true, 'Sozinho ou depois'],
          ] as const
        ).map(([chave, nome]) => (
          <button
            key={String(nome)}
            className={`b s${sozinho === chave ? ' sel' : ''}`}
            aria-pressed={sozinho === chave}
            onClick={() => setSozinho(chave)}
          >
            {nome}
          </button>
        ))}
      </div>
      <p className="dim2 mb-2">
        {'Role, ou escolha com o '}
        {TERMOS.mestre}.{s.col ? ' O que está em andamento é trocado.' : ''}{' '}
        {sozinho ? 'Dura horas.' : 'Dura rodadas.'}
      </p>
      <div className="grid sm:grid-cols-2 gap-1.5">
        {CRISES.map(([nome, efeito], i) => (
          <button key={nome} className="opt" onClick={() => rola(i)}>
            <span>
              <b>{nome}</b>
              <span className="block dim2 text-[.92rem]">{efeito}</span>
            </span>
          </button>
        ))}
      </div>
    </Janela>
  );
}

function JanelaDeTrauma({ t }: { t?: Trauma }) {
  const { s, up, close } = useFicha();
  const [trauma, setTrauma] = useState<Trauma>(t ?? novoTrauma('', ''));
  const muda = (b: Partial<Trauma>) => setTrauma({ ...trauma, ...b });
  const usa = (nome: string) => {
    const pronto = novoTrauma(nome, trauma.o);
    setTrauma({ ...trauma, n: nome, g: pronto.g, e: pronto.e });
  };
  const tipos = TIPOS_DE_TRAUMA.map((item) => item[0]);
  const [tipo, setTipo] = useState(tipos[0]);
  const prontos = TIPOS_DE_TRAUMA.find((item) => item[0] === tipo)?.[1] ?? [];
  return (
    <Janela
      t={t ? 'Editar trauma' : 'Novo trauma'}
      w={640}
      foot={
        <>
          {t && (
            <button
              className="b g mr-auto"
              onClick={() => {
                up('trauma', (antes) => ({
                  ...antes,
                  trm: antes.trm.filter((trauma) => trauma.id !== t.id),
                }));
                close();
              }}
            >
              Tirar
            </button>
          )}
          <button
            className="b p"
            disabled={!trauma.n.trim()}
            onClick={() => {
              up('trauma', (antes) => ({
                ...antes,
                trm: t
                  ? antes.trm.map((trauma2) => (trauma2.id === t.id ? trauma : trauma2))
                  : [...antes.trm, trauma],
              }));
              close();
            }}
          >
            Guardar
          </button>
        </>
      }
    >
      {!t && (
        <div className="mb-4">
          <div className="flex flex-wrap gap-1.5 mb-2">
            {tipos.map((tipo2) => (
              <button
                key={tipo2}
                className={`b s${tipo === tipo2 ? ' sel' : ''}`}
                aria-pressed={tipo === tipo2}
                onClick={() => setTipo(tipo2)}
              >
                {tipo2}
              </button>
            ))}
            <button
              className="b s p ml-auto"
              onClick={() => {
                const novos = prontos.filter(
                  (item) => !s.trm.some((trauma) => trauma.n === item[0]),
                );
                const lista = novos.length ? novos : prontos;
                usa(lista[Math.floor(Math.random() * lista.length)][0]);
              }}
            >
              Sortear
            </button>
          </div>
          <div className="flex flex-wrap gap-1.5 max-h-[180px] overflow-auto">
            {prontos.map(([nome]) => (
              <button
                key={nome}
                className={`b s${trauma.n === nome ? ' sel' : ''}`}
                onClick={() => usa(nome)}
              >
                {nome}
              </button>
            ))}
          </div>
        </div>
      )}
      <div className="grid sm:grid-cols-2 gap-2">
        <Campo l="Nome">
          <Texto v={trauma.n} on={(valor) => muda({ n: valor })} />
        </Campo>
        <Campo l="De onde veio">
          <Texto v={trauma.o} on={(valor) => muda({ o: valor })} />
        </Campo>
        <Campo l="Gatilho" className="sm:col-span-2">
          <Texto v={trauma.g} on={(valor) => muda({ g: valor })} />
        </Campo>
        <Campo l="O que acontece" className="sm:col-span-2">
          <Texto area rows={2} v={trauma.e} on={(valor) => muda({ e: valor })} />
        </Campo>
        {t && (
          <Campo l="Situação">
            <select
              value={trauma.st}
              onChange={(evento) =>
                muda({
                  st: evento.target.value as Trauma['st'],
                  ...(evento.target.value !== 'a' ? { on: undefined } : {}),
                })
              }
            >
              <option value="a">Ativo</option>
              <option value="r">Em remissão</option>
              <option value="c">Superado</option>
            </select>
          </Campo>
        )}
        {t && (
          <Campo l="Tratamentos">
            <Numero v={trauma.t} max={99} on={(valor) => muda({ t: valor })} />
          </Campo>
        )}
      </div>
    </Janela>
  );
}

export function Traumas() {
  const { s, up, open, toast } = useFicha();
  const rola = (
    regra: (ficha: Ficha, id: string) => { s: Ficha; m: string },
    motivo: string,
    id: string,
  ) => {
    const saiu = regra(s, id);
    up(motivo, () => saiu.s);
    toast(saiu.m);
  };
  const SITUACAO = { a: 'ativo', r: 'em remissão', c: 'superado' };
  return (
    <section className="pan">
      <div className="pt flex-wrap">
        <h2>Colapso e traumas</h2>
        <button className="b s" onClick={() => open(<JanelaDeColapso />)}>
          Colapso
        </button>
        <button className="b s p" onClick={() => open(<JanelaDeTrauma />)}>
          Novo trauma
        </button>
      </div>
      {[...s.trm]
        .sort((a, b) => 'arc'.indexOf(a.st) - 'arc'.indexOf(b.st))
        .map((trauma) => (
          <div key={trauma.id} className={`trm ${trauma.st}`}>
            <div className="flex items-start gap-2">
              <div className="flex-1 min-w-0">
                <b>{trauma.n}</b>{' '}
                <span className="dim text-[.9rem]">
                  {SITUACAO[trauma.st]}
                  {trauma.t ? `, ${trauma.t} ${trauma.t === 1 ? 'tratamento' : 'tratamentos'}` : ''}
                </span>
              </div>
              <BotaoIcone
                n="lapis"
                t={`Editar ${trauma.n}`}
                on={() => open(<JanelaDeTrauma t={trauma} />)}
              />
            </div>
            {trauma.st !== 'c' && (
              <>
                {trauma.g && (
                  <p className="dim2">
                    <b>Gatilho:</b> {trauma.g}
                  </p>
                )}
                {trauma.e && <p className="dim2">{trauma.e}</p>}
              </>
            )}
            {trauma.o && (
              <p className="dim text-[.9rem]">
                {'Veio de: '}
                {trauma.o}
              </p>
            )}
            {trauma.st !== 'c' && (
              <div className="flex flex-wrap gap-1.5 mt-2">
                <button
                  className="b s"
                  disabled={!!trauma.on}
                  onClick={() => rola(encaraGatilho, 'gatilho', trauma.id)}
                >
                  Encarou o gatilho
                </button>
                <button className="b s" onClick={() => rola(trataTrauma, 'tratamento', trauma.id)}>
                  {TERMOS.trata}
                </button>
              </div>
            )}
          </div>
        ))}
      {!s.trm.length && (
        <p className="dim">Nenhum trauma. Eles entram sozinhos quando a Sanidade quebra.</p>
      )}
      {s.trm.some((trauma) => trauma.st !== 'c') && (
        <p className="dim text-[.88rem] mt-3">{TERMOS.aj}</p>
      )}
    </section>
  );
}

export function TesteDeSanidade() {
  const { s, up, close, open } = useFicha();
  const { teste } = useRolagem();
  const [fonte, setFonte] = useState<Fonte>('v');
  const [sePassar, setSePassar] = useState('0');
  const [seFalhar, setSeFalhar] = useState('1d4');
  const acostumado = jaAcostumou(s, fonte);
  const perde = (quanto: number) => {
    if (quanto) up('sanidade', (antes) => ({ ...antes, san: Math.max(0, antes.san - quanto) }));
  };
  const rola = () => {
    close();
    const tinha = s.san;
    if (acostumado) {
      const perda = rolaFormula(sePassar).t;
      perde(perda);
      open(
        <ResultadoDaSanidade fonte={fonte} perda={perda} nivel={SUCESSO} tinha={tinha} direto />,
      );
      return;
    }
    teste({
      n: 'Sanidade',
      k: tinha,
      puro: true,
      fim: (nivel) => {
        const perda = rolaFormula(
          nivel >= SUCESSO ? sePassar : seFalhar,
          '0',
          nivel === DESASTRE,
        ).t;
        perde(perda);
        open(<ResultadoDaSanidade fonte={fonte} perda={perda} nivel={nivel} tinha={tinha} />);
      },
    });
  };
  return (
    <Janela
      t="Teste de Sanidade"
      w={560}
      foot={
        <button className="b p" onClick={rola}>
          {acostumado ? 'Adaptado: passar direto' : `Rolar contra ${s.san}`}
        </button>
      }
    >
      <p className="lab">O que aconteceu</p>
      <div className="grid grid-cols-3 gap-1.5 mb-3">
        {AS_FONTES.map((qual) => (
          <button
            key={qual}
            className={`b${fonte === qual ? ' sel' : ''}`}
            aria-pressed={fonte === qual}
            onClick={() => setFonte(qual)}
          >
            {FONTES[qual]}
          </button>
        ))}
      </div>
      <div className="grid grid-cols-2 gap-2">
        <Campo l="Perde se passar">
          <Texto v={sePassar} on={setSePassar} />
        </Campo>
        <Campo l="Perde se falhar">
          <Texto v={seFalhar} on={setSeFalhar} />
        </Campo>
      </div>
      <div className="grid sm:grid-cols-2 gap-1.5 mt-3">
        {GATILHOS[fonte].map(([passar, falhar, caso]) => (
          <button
            key={caso}
            className={`opt${sePassar === passar && seFalhar === falhar ? ' sel' : ''}`}
            onClick={() => {
              setSePassar(passar);
              setSeFalhar(falhar);
            }}
          >
            <b className="w-20 flex-none">
              {passar}/{falhar}
            </b>
            <span className="dim2">{caso}</span>
          </button>
        ))}
      </div>
      {fonte === 'a' && (
        <p className="dim mt-3 text-[.9rem]">Contra o antinatural ninguém se adapta.</p>
      )}
    </Janela>
  );
}

/** Chegou ao ponto de ruptura fora de um teste. */
export function Ruptura() {
  const { s } = useFicha();
  return <ResultadoDaSanidade fonte="a" perda={0} nivel={SUCESSO} tinha={s.san} soRuptura />;
}

function ResultadoDaSanidade({
  fonte,
  perda,
  nivel,
  tinha,
  direto,
  soRuptura,
}: {
  fonte: Fonte;
  perda: number;
  nivel: number;
  tinha: number;
  /** Passou sem rolar, por estar adaptado. */
  direto?: boolean;
  soRuptura?: boolean;
}) {
  const { s, up, close, toast } = useFicha();
  const [falta, setFalta] = useState(perda);
  const [origem, setOrigem] = useState(fonte);
  const [desconto, setDesconto] = useState('');
  /** `null` até tentar segurar a crise. */
  const [segurou, setSegurou] = useState<boolean | null>(null);
  const [entrou, setEntrou] = useState('');
  const crise = falta >= 5 && !segurou;
  const rompeu = s.san <= s.rup && s.san > 0;
  const lacos = s.lac.filter(({ v }) => v > 0);

  const desconta = (laco: Laco) => {
    const { gasto, volta, aplica } = descontaEmAlguem(s, laco.id, falta);
    up('descontar', aplica);
    setFalta(falta - volta);
    setDesconto(
      `Gastou ${gasto} de Vontade. ${laco.n || 'O laço'} levou a pior e perdeu ${gasto}. Você recuperou ${volta} de Sanidade.`,
    );
  };
  const segura = (laco: Laco) => {
    const { gasto } = descontaEmAlguem(s, laco.id, 0);
    const saiu = dado(100);
    const passou = nivelDoTeste(saiu, s.san, s.rol === 'd') >= SUCESSO;
    up('segurar', (antes) => ({
      ...antes,
      von: Math.max(0, antes.von - gasto),
      lac: mudaLaco(antes, laco.id, -gasto),
    }));
    setSegurou(passou);
    toast(passou ? `Tirou ${saiu}: segurou a crise` : `Tirou ${saiu}: não segurou`);
  };
  const fecha = () => {
    if (!direto && perda > 0) {
      const depois = acostuma(s, fonte, crise || !!entrou);
      up('adaptação', () => depois.s);
      if (depois.m) toast(depois.m);
    }
    close();
  };
  const rompeCom = (escolhido: string) => {
    const novos = TRANSTORNOS[origem].filter((nome) => !s.trm.some(({ n }) => n === nome));
    const nome = escolhido || umDe(novos.length ? novos : TRANSTORNOS[origem]);
    up('ruptura', (antes) => rompe(antes, nome, origem));
    setEntrou(nome);
  };
  const dosLacos = (faz: (laco: Laco) => void) =>
    lacos.map((laco) => (
      <button key={laco.id} className="b s" disabled={s.von < 1} onClick={() => faz(laco)}>
        {laco.n || 'Laço'} {laco.v}
      </button>
    ));
  return (
    <Janela
      t={soRuptura ? 'Ponto de ruptura' : perda ? `Perdeu ${falta} de Sanidade` : 'Segurou a barra'}
      w={580}
      on={fecha}
      foot={
        <button className="b p" onClick={fecha}>
          Pronto
        </button>
      }
    >
      <div className="grid gap-3">
        <p>
          {nivel === DESASTRE ? 'Falha crítica: perda máxima. ' : ''}
          {direto ? 'Você já se acostumou com isso. ' : ''}
          {'Tinha '}
          <b>{tinha}</b>
          {', está com '}
          <b>{s.san}</b>
          {'. Ruptura em '}
          <b>{s.rup}</b>.
        </p>
        {s.san === 0 && (
          <p className="cd">
            <b>Sanidade zero.</b>
            {' O agente se perdeu de vez e passa para o mestre.'}
          </p>
        )}
        {perda > 0 && s.san > 0 && !desconto && (
          <div className="cd">
            <b>Descontar em alguém?</b>
            <p className="dim2 mb-2">
              Gasta 1d4 de Vontade. A perda cai esse tanto e o laço também.
            </p>
            <div className="flex flex-wrap gap-1.5">
              {dosLacos(desconta)}
              {!lacos.length && <span className="dim">Não sobrou ninguém.</span>}
            </div>
          </div>
        )}
        {desconto && (
          <p className="cd" role="status">
            {desconto}
          </p>
        )}
        {falta >= 5 && s.san > 0 && (
          <div className="cd">
            <b>{segurou ? 'Crise segurada.' : 'Crise: perdeu 5 ou mais de uma vez.'}</b>
            {!segurou && (
              <>
                {s.col ? (
                  <p role="status" className="mt-1">
                    <b>{s.col.n}.</b> {s.col.x} Dura {s.col.q}{' '}
                    {s.col.q === 1 ? s.col.u.replace(/s$/, '') : s.col.u}, ou até o mestre dizer.
                  </p>
                ) : (
                  <div className="grid gap-1.5 mt-1">
                    {CRISES.map(([nome, efeito], i) => (
                      <button
                        key={nome}
                        className="opt"
                        onClick={() =>
                          up('colapso', (antes) => entraEmColapso(antes, novoColapso(i)))
                        }
                      >
                        <span>
                          <b>{nome}.</b> {efeito}
                        </span>
                      </button>
                    ))}
                  </div>
                )}
                {segurou === null && !s.col && lacos.length > 0 && (
                  <>
                    <p className="dim2 mt-2 mb-1.5">
                      Para segurar, gaste 1d4 de Vontade e o mesmo de um laço, e passe em Sanidade:
                    </p>
                    <div className="flex flex-wrap gap-1.5">{dosLacos(segura)}</div>
                  </>
                )}
              </>
            )}
          </div>
        )}
        {(rompeu || entrou) && (
          <div className="cd">
            <b>Ponto de ruptura.</b>
            {soRuptura && !entrou && (
              <div className="flex flex-wrap gap-1.5 my-2">
                {AS_FONTES.map((qual) => (
                  <button
                    key={qual}
                    className={`b s${origem === qual ? ' sel' : ''}`}
                    aria-pressed={origem === qual}
                    onClick={() => setOrigem(qual)}
                  >
                    {FONTES[qual]}
                  </button>
                ))}
              </div>
            )}
            {entrou ? (
              <p>
                Entrou: {entrou}. A nova ruptura é {s.rup}.
              </p>
            ) : (
              <>
                <p className="dim2 mb-2">
                  {'Vem um transtorno, e a ruptura desce para '}
                  {Math.max(0, s.san - s.a.pod)}. Escolha com o mestre ou sorteie.
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {['', ...TRANSTORNOS[origem]].map((nome) => (
                    <button
                      key={nome || 'sorteio'}
                      className={`b s${nome ? '' : ' p'}`}
                      onClick={() => rompeCom(nome)}
                    >
                      {nome || 'Sortear'}
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>
        )}
      </div>
    </Janela>
  );
}
