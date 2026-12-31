import {
  aprendeEm,
  comQual,
  ehDaPratica,
  escolhasDe,
  escolheEm,
  escolhidaEm,
  maximoDe,
  obtem,
  qualDe,
  quantasTem,
  semHabilidade,
  semNenhuma,
  soSoma,
} from './evolucao';
import { Evolucoes, PontosDeAtributo } from './Evoluir';
import { GERAIS, PAPEIS } from './papeis';
import { ACOES, CONHECIMENTOS, MENOS_REGIOES } from './textos';
import { comUsos, usosDe } from './usos';
import { Turno, UsarHabilidade } from './Vida';
import { Area, Campo, Cartao, Conta, Dobra, Numero, Texto, useFicha } from './ui';

const TODAS = new Map<string, string>([
  ...PAPEIS.map(({ ini }) => ini),
  ...PAPEIS.flatMap(({ un }) => un),
  ...GERAIS,
  ...MENOS_REGIOES,
]);

/** Os Pontos de Ação: as bolinhas gastam e devolvem. */
export function PontosDeAcao() {
  const { s, up } = useFicha();
  const { c, m } = s.pa;
  const muda = (atual: number, maximo = m) =>
    up('pa', (antes) => ({
      ...antes,
      pa: { c: Math.max(0, Math.min(maximo, atual)), m: maximo },
    }));
  return (
    <div>
      <span className="nome">Pontos de Ação</span>
      <div className="pacnt" role="group" aria-label="Pontos de Ação">
        <button aria-label="Gastar 1 PA" disabled={!c} onClick={() => muda(c - 1)}>
          −
        </button>
        <span className="vv2">
          <span>{c}</span>/
          <Numero aria-label="Máximo de PA" v={m} max={20} on={(maximo) => muda(c, maximo)} />
        </span>
        <button aria-label="Recuperar 1 PA" disabled={c >= m} onClick={() => muda(c + 1)}>
          +
        </button>
      </div>
      <div className="papips">
        {Array.from({ length: m }, (_, i) => (
          <button
            key={i}
            className={`pip${i < c ? ' on' : ''}`}
            aria-label={`Ficar com ${i + 1 === c ? i : i + 1} PA`}
            onClick={() => muda(i + 1 === c ? i : i + 1)}
          />
        ))}
        {c < m && (
          <button className="espb" title="Começo do turno: todos os PA" onClick={() => muda(m)}>
            ↻
          </button>
        )}
      </div>
    </div>
  );
}

/** Na lista de adicionar: some o que já chegou ao máximo de vezes. */
function Opcao({ n }: { n: string }) {
  const { s } = useFicha();
  const tem = quantasTem(s, n);
  return (
    <option value={n} disabled={tem >= maximoDe(n)}>
      {n}
      {tem > 0 && ` · tem ${tem} de ${maximoDe(n)}`}
    </option>
  );
}

/** Escolhe na lista. */
function Qual({
  l,
  v,
  opcoes,
  vazio,
  on,
}: {
  l: string;
  v: string;
  opcoes: string[];
  vazio: string;
  on: (valor: string) => void;
}) {
  return (
    <>
      <select
        className={`qual${v ? '' : ' falta'}`}
        aria-label={l}
        value={v}
        onChange={(evento) => on(evento.target.value)}
      >
        <option value="">{vazio}</option>
        {[...new Set([...(v ? [v] : []), ...opcoes])].map((opcao) => (
          <option key={opcao}>{opcao}</option>
        ))}
      </select>
      {TODAS.has(v) && <div className="phdesc">{TODAS.get(v)}</div>}
    </>
  );
}
const VAZIO: readonly (readonly [nome: string, vazio: string])[] = [
  ['Cão', 'escolha a Mazela…'],
  ['Sabe', 'escolha o Conhecimento…'],
  ['Economia', 'escolha o tipo…'],
  ['Pegar', 'de quem é, nesta Partida…'],
];
const vazioDe = (n: string) => VAZIO.find(([cada]) => n.startsWith(cada))?.[1] ?? 'escolha…';

/** O que uma das adquiridas manda escolher. */
function Escolha({ i, n }: { i: number; n: string }) {
  const { s, c, up } = useFicha();
  if (ehDaPratica(n)) {
    const opcoes = PAPEIS.filter(({ k }) => k !== c.papel.k).flatMap(({ un }) =>
      un.map(([nome]) => nome),
    );
    return (
      <Qual
        l={`${n}: qual`}
        v=""
        opcoes={opcoes}
        vazio="escolha a Habilidade…"
        on={(valor) => up('hab', (antes) => aprendeEm(antes, i, [valor, TODAS.get(valor) ?? '']))}
      />
    );
  }
  const v = escolhidaEm(n);
  const opcoes = escolhasDe(s, n);
  if (!opcoes.length && !v) return null;
  return (
    <Qual
      l={`${n}: qual`}
      v={v}
      opcoes={opcoes}
      vazio={vazioDe(n)}
      on={(valor) => up('hab', (antes) => escolheEm(antes, i, valor))}
    />
  );
}

/** As bolinhas de usos de uma Habilidade: cheias, as que ainda tem. */
function Usos({ n }: { n: string }) {
  const { s, c, up } = useFicha();
  const uso = usosDe(s, c, n);
  if (!uso) return null;
  const { chave, total, gastos, volta } = uso;
  const resta = total - gastos;
  return (
    <div className="usos" role="group" aria-label={`Usos: ${chave}`}>
      <span className="fraco">
        Usos {resta}/{total} por {volta}
      </span>
      {Array.from({ length: total }, (_, i) => (
        <button
          key={i}
          className={`pip${i < resta ? ' on' : ''}`}
          aria-label={i < resta ? `Gastar um uso (${i + 1})` : `Devolver um uso (${i + 1})`}
          onClick={() =>
            up('usos', (antes) => comUsos(antes, chave, i < resta ? gastos + 1 : gastos - 1))
          }
        />
      ))}
    </div>
  );
}

const TIPOS_DE_COMPANHIA = [
  ['Devota', '+1 Velocidade', 2, ['duelo', 'bandidagem', 'esforco', 'mundo', 'rastro', 'reflexos']],
  ['Guardiã', '+1 Proteção', 3, ['duelo', 'emocional', 'esforco', 'mistico', 'reflexos', 'saber']],
  ['Hábil', '+1 Coragem', 1, ['emocional', 'mistico', 'mundo', 'rastro', 'saber', 'social']],
] as const;
/** Quem Comanda diz como é a Companhia. */
export function Companhia() {
  const { s, up } = useFicha();
  if (s.papel !== 'quem_comanda') return null;
  const atual = s.companhia ?? { n: '', t: '', con: '', c: 0 };
  const doTipo = TIPOS_DE_COMPANHIA.find(([t]) => t === atual.t);
  const muda = (parte: Partial<typeof atual>) =>
    up('companhia', (antes) => {
      const nova = { ...atual, ...antes.companhia, ...parte };
      return { ...antes, companhia: nova };
    });
  return (
    <div className="companhia" role="group" aria-label="Companhia">
      <div className="linha">
        {TIPOS_DE_COMPANHIA.map(([t, soma]) => (
          <button
            key={t}
            className={`espb largo${atual.t === t ? ' on' : ''}`}
            aria-pressed={atual.t === t}
            onClick={() => muda({ t })}
          >
            {t} ({soma})
          </button>
        ))}
      </div>
      {atual.t && (
        <>
          <Texto
            placeholder="nome da Companhia"
            aria-label="Nome da Companhia"
            v={atual.n}
            on={(n) => muda({ n })}
          />
          <Qual
            l="Conhecimento da Companhia"
            v={atual.con}
            opcoes={CONHECIMENTOS.filter(({ k }) =>
              (doTipo?.[3] as readonly string[] | undefined)?.includes(k),
            ).map(({ n }) => n)}
            vazio="Conhecimento dela…"
            on={(con) => muda({ con })}
          />
          <div className="linha">
            <Texto
              className="cresce"
              placeholder="o equipamento que ela leva"
              aria-label="O equipamento que a Companhia leva"
              v={atual.leva ?? ''}
              on={(leva) => muda({ leva })}
            />
            {atual.t === 'Guardiã' && (
              <label className="mini">
                Proteção dele
                <Numero className="curtinho" v={atual.prot ?? 0} on={(prot) => muda({ prot })} />
              </label>
            )}
          </div>
          <div className="phdesc">
            Ao seu lado, dá esse Conhecimento e +{doTipo?.[2]} de espaço na mochila.{' '}
            {atual.t === 'Devota' && 'Devoção: some 1d4 a um teste já feito.'}
            {atual.t === 'Guardiã' &&
              'Salvaguarda: se leva uma Proteção, segura esse tanto de PE em cada ataque.'}
            {atual.t === 'Hábil' && 'Habilidosa: Conhecimento especializado soma 3, e não 2.'} Com 5
            PE ela vai embora, e volta na próxima Cena.
          </div>
          {atual.t === 'Devota' && (
            <>
              <Usos n="Devoção" />
              <UsarHabilidade n="Devoção" />
            </>
          )}
        </>
      )}
    </div>
  );
}

/** Numa Única marcada: os usos, a escolha, e pegar outra vez. */
function DaUnica({ nome, texto }: { nome: string; texto: string }) {
  const { s, up } = useFicha();
  const opcoes = escolhasDe(s, nome);
  const v = qualDe(s, nome);
  const maximo = maximoDe(nome);
  const tem = quantasTem(s, nome);
  return (
    <>
      <Usos n={nome} />
      <UsarHabilidade n={nome} />
      {(opcoes.length > 0 || v) && (
        <Qual
          l={`${nome}: qual`}
          v={v}
          opcoes={opcoes}
          vazio={vazioDe(nome)}
          on={(valor) => up('hab', (antes) => comQual(antes, nome, valor))}
        />
      )}
      {maximo > 1 && (
        <div className="usos">
          <span className="fraco">
            Tem {tem} de {maximo}
          </span>
          {tem < maximo && (
            <button
              className="espb largo"
              onClick={() => up('hab', (antes) => obtem(antes, [nome, texto]))}
            >
              Pegar de novo
            </button>
          )}
        </div>
      )}
    </>
  );
}

export function AcoesEHabilidades() {
  const { s, c, up } = useFicha();
  const aumento = s.habil.findIndex(({ n }) => n.startsWith('Aumento de Atributo'));
  const mudaHab = (i: number, parte: Partial<{ n: string; e: string }>) =>
    up(`campo hab ${i}`, (antes) => ({
      ...antes,
      habil: antes.habil.map((cada, j) => (j === i ? { ...cada, ...parte } : cada)),
    }));
  return (
    <Cartao t="Ações & Habilidades">
      <div className="z grid g2" style={{ gap: 8 }}>
        <PontosDeAcao />
        <Campo l="Missões e anotações">
          <Texto
            v={s.evolucoes}
            on={(evolucoes) => up('campo evol', (antes) => ({ ...antes, evolucoes }))}
          />
        </Campo>
      </div>
      <Evolucoes />
      <Dobra t="Ações de Cena (custo em PA)" className="z solta">
        <div className="acrow fraco">
          5 PA por turno (recupera no início). Não acumula mais que 5; nada 2× no mesmo turno. Só
          gastam PA em Combate/Tensão.
        </div>
        {ACOES.map(([nome, texto]) => (
          <div key={nome} className="acrow">
            <b>{nome}</b> — {texto}
          </div>
        ))}
      </Dobra>
      <Turno />
      <div className="sub z">Habilidade Inicial (do Papel)</div>
      <div className="z i-habinicial">
        <b>{c.papel.ini[0]}</b>
        <div>{c.papel.ini[1]}</div>
        <Usos n={c.papel.ini[0]} />
        <UsarHabilidade n={c.papel.ini[0]} />
        <Companhia />
      </div>
      <div className="sub z">Habilidades Únicas do Papel</div>
      <div className="z">
        {c.papel.un.map(([nome, texto]) => (
          <div key={nome} className={`phsel${s.habsel[nome] ? ' on' : ''}`}>
            <button
              className="phhead"
              role="checkbox"
              aria-checked={!!s.habsel[nome]}
              onClick={() =>
                up('hab', (antes) => ({
                  ...antes,
                  habsel: { ...antes.habsel, [nome]: !antes.habsel[nome] },
                }))
              }
            >
              <span className="ck">✓</span>
              <span className="nm">{nome}</span>
            </button>
            <div className="phdesc">{texto}</div>
            {s.habsel[nome] && <DaUnica nome={nome} texto={texto} />}
          </div>
        ))}
      </div>
      <div className="sub z">Outras adquiridas</div>
      <div className="z">
        {s.habil.map((hab, i) =>
          soSoma(hab.n) && s.habil.findIndex(({ n }) => n === hab.n) < i ? null : (
            <div key={i} className="habcard">
              <div className="habtop">
                <Texto
                  className="habn"
                  placeholder="nome"
                  aria-label="Nome da habilidade"
                  v={hab.n}
                  on={(n) => mudaHab(i, { n })}
                />
                <button
                  className="x"
                  aria-label={`Tirar ${hab.n || 'habilidade'}`}
                  onClick={() =>
                    up('hab', (antes) =>
                      soSoma(hab.n) ? semNenhuma(antes, hab.n) : semHabilidade(antes, i),
                    )
                  }
                >
                  ✕
                </button>
              </div>
              <Area
                className="habe"
                placeholder="efeito"
                aria-label="Efeito da habilidade"
                v={hab.e}
                on={(e) => mudaHab(i, { e })}
              />
              <Usos n={hab.n} />
              <UsarHabilidade n={hab.n} />
              {soSoma(hab.n) && (
                <div className="usos">
                  <span className="fraco">Vezes que pegou, até {maximoDe(hab.n)}</span>
                  <Conta
                    l={`${hab.n}: vezes`}
                    v={quantasTem(s, hab.n)}
                    min={1}
                    max={maximoDe(hab.n)}
                    on={(valor) =>
                      up('hab', (antes) =>
                        valor > quantasTem(antes, hab.n)
                          ? obtem(antes, [hab.n, hab.e])
                          : semHabilidade(
                              antes,
                              antes.habil.findLastIndex(({ n }) => n === hab.n),
                            ),
                      )
                    }
                  />
                </div>
              )}
              <Escolha i={i} n={hab.n} />
              {i === aumento && (
                <>
                  <PontosDeAtributo />
                  {c.pontos >= c.pontosTotais && (
                    <p className="fraco miudo">
                      Pontos de atributo: {c.pontos} de {c.pontosTotais}, já com os 3 daqui.
                    </p>
                  )}
                </>
              )}
            </div>
          ),
        )}
      </div>
      <select
        className="z"
        style={{ marginTop: 4 }}
        aria-label="Adicionar habilidade"
        value=""
        onChange={(evento) => {
          const { value } = evento.target;
          const nome = value === '-' ? '' : value;
          up('hab', (antes) => obtem(antes, [nome, TODAS.get(nome) ?? '']));
        }}
      >
        <option value="">+ adicionar habilidade…</option>
        {PAPEIS.map(({ k, n, un }) => (
          <optgroup key={k} label={n}>
            {un.map(([nome]) => (
              <Opcao key={nome} n={nome} />
            ))}
          </optgroup>
        ))}
        <optgroup label="Gerais (qualquer Papel)">
          {GERAIS.map(([nome]) => (
            <Opcao key={nome} n={nome} />
          ))}
        </optgroup>
        <optgroup label="Com menos regiões do corpo">
          {MENOS_REGIOES.map(([nome]) => (
            <Opcao key={nome} n={nome} />
          ))}
        </optgroup>
        <optgroup label="·">
          <option value="-">✎ digitar à mão</option>
        </optgroup>
      </select>
    </Cartao>
  );
}

export const UsosDeCoragem = () => (
  <Cartao t="Usos de Coragem">
    <div className="z">
      <div className="opt">
        <b>Aumentar Extremo</b> — após um Sucesso Extremo em Teste Composto, gaste 1 Coragem e
        receba +2 sucessos. <span className="fraco">(1 por Sucesso Extremo)</span>
      </div>
      <div className="opt">
        <b>Comprar Sucessos</b> — após uma Falha, antes da consequência, gaste Coragem igual ao
        nível da falha e vire Sucesso Regular.{' '}
        <span className="fraco">(1 Falha Regular · 2 Falha Extrema)</span>
      </div>
      <div className="opt">
        <b>Recuperar Estresse</b> — por Coragem gasta, recupere PE igual ao seu Fôlego, distribuído
        nas regiões. <span className="fraco">(1 por uso · só no seu turno, sem custo de PA)</span>
      </div>
    </div>
  </Cartao>
);
