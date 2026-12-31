import type { Epoca } from './tipos';
import { useState } from 'react';
import { Aparencia } from './Aparencia';
import { confirma } from './Confirmacao';
import { EPOCAS } from './epocas';
import { CREDITO, nomeNaEpoca } from './pericias';
import { emDinheiro, novoId } from './regras';
import { faixaDeCredito } from './textos';
import { Campo, Figura, Janela, Numero, Painel, Texto, estilo, useFicha } from './ui';

export const CartaoDaEpoca = ({ a, on, sel }: { a: Epoca; on: () => void; sel?: boolean }) => (
  <button
    className={`am${sel ? ' sel' : ''}`}
    data-amb={a.k}
    style={estilo({
      '--h': String(a.h),
      '--sa': `${a.s}%`,
      '--ac': a.ac,
      '--ft': `'${a.tit}'`,
      '--ts': String(a.ts),
    })}
    onClick={on}
  >
    <span className="ami">
      <Figura n={a.ic} s={58} />
    </span>
    <span className="amt">
      <b className="fd">{a.n}</b>
      <small>{a.ano}</small>
      <span>{a.f}</span>
    </span>
  </button>
);

export function EscolhaDeEpoca() {
  const { s, hb, up, close, open } = useFicha();
  return (
    <Janela
      t="Ambientação"
      w={1000}
      foot={
        <button className="b mr-auto" onClick={() => open(<CriadorDeEpoca />)}>
          Criar a sua
        </button>
      }
    >
      <p className="dim mb-3">
        Trocar muda o visual, a lista de perícias, as ocupações, as armas e o dinheiro. Os seus
        pontos ficam guardados.
      </p>
      <div className="ams">
        {[...EPOCAS, ...hb.amb].map((epoca) => (
          <CartaoDaEpoca
            key={epoca.k}
            a={epoca}
            sel={s.amb === epoca.k}
            on={() => {
              up('ambientação', (antes) => ({
                ...antes,
                amb: epoca.k,
                op: {
                  ...antes.op,
                  pulp: epoca.k === 'pulp' ? true : antes.op.pulp && antes.amb !== 'pulp',
                },
              }));
              close();
            }}
          />
        ))}
      </div>
    </Janela>
  );
}

export function CriadorDeEpoca({ usa }: { usa?: (chave: string) => void }) {
  const { setHb, up, close } = useFicha();
  const [base, setBase] = useState('mod');
  const epoca = EPOCAS.find((epoca) => epoca.k === base) ?? EPOCAS[0];
  const [nome, setNome] = useState('');
  const [ano, setAno] = useState('');
  const [frase, setFrase] = useState('');
  const [cor, setCor] = useState(200);
  const [moeda, setMoeda] = useState('R$');
  const [valor, setValor] = useState(20);
  const [pericias, setPericias] = useState('');
  const [vida, setVida] = useState('');
  const guarda = () => {
    const chave = `h${novoId()}`;
    const novas = pericias
      .split(
        `
`,
      )
      .map((item) => /^(.+?)\s+(\d+)\s*%?$/.exec(item.trim()))
      .filter((item) => !!item)
      .map((item): [string, number] => [item[1], +item[2]]);
    const nova = {
      ...epoca,
      k: chave,
      n: nome.trim(),
      ano: ano || epoca.ano,
      f: frase || 'Criada na sua mesa.',
      h: cor,
      ac: `hsl(${(cor + 60) % 360} 70% 72%)`,
      mo: { s: moeda || epoca.mo.s, m: valor || 1 },
      poe: [...epoca.poe, ...novas],
      vida: vida.trim()
        ? vida
            .trim()
            .split(
              `
`,
            )
            .map((item, i): [string, string] => {
              const [assunto, ...texto] = item.split(':');
              if (texto.length) {
                return [assunto.trim(), texto.join(':').trim()];
              } else {
                return [`Nota ${i + 1}`, item.trim()];
              }
            })
        : epoca.vida,
      gan: [],
      mesa: 1,
    };
    setHb((mesa) => ({ ...mesa, amb: [...mesa.amb, { ...nova, base: base }] }));
    close();
    if (usa) {
      usa(chave);
    } else {
      up('ambientação', (antes) => ({ ...antes, amb: chave }));
    }
  };
  return (
    <Janela
      t="Criar ambientação"
      w={680}
      foot={
        <button className="b p" disabled={!nome.trim()} onClick={guarda}>
          Guardar e usar
        </button>
      }
    >
      <div className="grid sm:grid-cols-2 gap-2">
        <Campo l="Nome">
          <Texto v={nome} on={setNome} placeholder="Ex.: Himalaia, 1973" />
        </Campo>
        <Campo l="Parte de">
          <select
            value={base}
            onChange={(evento) => {
              const escolhida =
                EPOCAS.find((epoca) => epoca.k === evento.target.value) ?? EPOCAS[0];
              setBase(escolhida.k);
              setCor(escolhida.h);
              setMoeda(escolhida.mo.s);
              setValor(escolhida.mo.m);
            }}
          >
            {EPOCAS.map((epoca) => (
              <option key={epoca.k} value={epoca.k}>
                {epoca.n}
              </option>
            ))}
          </select>
        </Campo>
        <Campo l="Época">
          <Texto v={ano} on={setAno} />
        </Campo>
        <Campo l="Cor">
          <input
            type="range"
            aria-label="Cor"
            min={0}
            max={359}
            value={cor}
            onChange={(evento) => setCor(+evento.target.value)}
            style={{ accentColor: `hsl(${cor} 60% 50%)` }}
          />
        </Campo>
        <Campo l="Em uma frase" className="sm:col-span-2">
          <Texto v={frase} on={setFrase} />
        </Campo>
        <Campo l="Moeda">
          <Texto v={moeda} on={setMoeda} />
        </Campo>
        <Campo l="Valor (1 é o dólar de 1920)">
          <Numero v={valor} on={setValor} />
        </Campo>
        <Campo l="Perícias novas, uma por linha, com a base" className="sm:col-span-2">
          <Texto
            area
            rows={3}
            v={pericias}
            on={setPericias}
            placeholder={`Alpinismo 10
Costumes do Vale 1`}
          />
        </Campo>
        <Campo l="Como é viver aqui, uma linha por assunto" className="sm:col-span-2">
          <Texto
            area
            rows={4}
            v={vida}
            on={setVida}
            placeholder={`Clima: neve oito meses por ano
Lei: o monastério decide`}
          />
        </Campo>
      </div>
    </Janela>
  );
}

export function Mundo() {
  const { s, c, up, open, toast, setHb } = useFicha();
  const epoca = c.amb;
  const umDe = (b: string[]) => b[Math.floor(Math.random() * b.length)];
  const [nomes, setNomes] = useState<string[]>([]);
  const sorteia = () =>
    setNomes(
      Array.from({ length: 6 }, (_, i) => `${umDe(i % 2 ? epoca.nf : epoca.nm)} ${umDe(epoca.sn)}`),
    );
  const minha = !!epoca.mesa;
  return (
    <div className="g2">
      <div className="grid gap-4">
        <section className="pan mundo">
          <div className="flex items-start gap-4">
            <Figura n={epoca.ic} s={72} />
            <div className="min-w-0">
              <h1 className="fd">{epoca.n}</h1>
              <p className="lab">{epoca.ano}</p>
              <p className="mt-1">{epoca.f}</p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2 mt-4">
            <button className="b" onClick={() => open(<EscolhaDeEpoca />)}>
              Trocar ambientação
            </button>
            <button className="b" onClick={() => open(<Aparencia />)}>
              Aparência
            </button>
            {minha && (
              <button
                className="b g"
                onClick={async () => {
                  if (
                    await confirma({
                      title: `Apagar ${epoca.n}?`,
                      message: 'As fichas que usam voltam para os Anos 1920.',
                      confirmLabel: 'Apagar',
                      danger: true,
                    })
                  ) {
                    setHb((mesa) => ({
                      ...mesa,
                      amb: mesa.amb.filter((epoca2) => epoca2.k !== epoca.k),
                    }));
                    up('ambientação', (antes) => ({ ...antes, amb: 'a20' }));
                  }
                }}
              >
                Apagar
              </button>
            )}
          </div>
        </section>
        <Painel t="Como é viver aqui">
          <dl className="vd">
            {epoca.vida.map(([assunto, texto]) => (
              <div key={assunto}>
                <dt>{assunto}</dt>
                <dd>{texto}</dd>
              </div>
            ))}
          </dl>
        </Painel>
      </div>
      <div className="grid gap-4">
        {epoca.gan.length > 0 && (
          <Painel t="Ganchos">
            <div className="grid gap-2">
              {epoca.gan.map((gancho) => (
                <p key={gancho} className="cd">
                  {gancho}
                </p>
              ))}
            </div>
          </Painel>
        )}
        <Painel
          t="Nomes"
          end={
            <button className="b s" onClick={sorteia}>
              Sortear
            </button>
          }
        >
          {nomes.length ? (
            <div className="flex flex-wrap gap-1.5">
              {nomes.map((nome, i) => (
                <button
                  key={i}
                  className="b s"
                  title="Usar na ficha"
                  onClick={() => {
                    up('nome', (antes) => ({ ...antes, nome: nome }));
                    toast('Nome trocado');
                  }}
                >
                  {nome}
                </button>
              ))}
            </div>
          ) : (
            <p className="dim">Para personagem do Guardião ou para o seu.</p>
          )}
        </Painel>
        <Painel t="Dinheiro">
          <table className="tb">
            <thead>
              <tr>
                <th>{nomeNaEpoca(CREDITO, epoca)}</th>
                <th>Na mão</th>
                <th>Bens</th>
                <th>Por dia</th>
              </tr>
            </thead>
            <tbody>
              {[0, 5, 30, 70, 94, 99].map((item, i) => {
                const [nome, naMao, bens, porDia] = faixaDeCredito(item);
                const valor = epoca.mo.m;
                return (
                  <tr key={item}>
                    <td>
                      <b>{['0', '1 a 9', '10 a 49', '50 a 89', '90 a 98', '99'][i]}</b>{' '}
                      <span className="dim">{nome}</span>
                    </td>
                    <td>{emDinheiro(naMao * valor, epoca)}</td>
                    <td>{bens ? emDinheiro(bens * valor, epoca) : 'nada'}</td>
                    <td>{emDinheiro(porDia * valor, epoca)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <p className="dim text-[.86rem] mt-2">
            Exemplo no meio de cada faixa.
            {['a20', 'pulp', 'mod'].includes(epoca.k)
              ? ''
              : ' A conversão para esta época é aproximada.'}
          </p>
        </Painel>
        <Painel t="Opções da ficha">
          <div className="grid gap-1.5">
            {(
              [
                [
                  'gs',
                  'Gastar Sorte',
                  'Baixar o resultado gastando pontos e recuperar no fim da sessão.',
                ],
                ['pulp', 'Regras pulp', 'Dobro de Vida, dois talentos e recuperação mais rápida.'],
                [
                  'slots',
                  'Itens por espaço',
                  'O sistema de itens do Mysterium: carga por FOR, mochila que aumenta, armadura que gasta.',
                ],
              ] as const
            ).map(([chave, nome, extra]) => (
              <button
                key={chave}
                className={`opt${s.op[chave] ? ' sel' : ''}`}
                aria-pressed={s.op[chave]}
                onClick={() =>
                  up('opções', (antes) => ({
                    ...antes,
                    op: { ...antes.op, [chave]: !antes.op[chave] },
                  }))
                }
              >
                <span className="sw" />
                <span>
                  <b>{nome}</b>
                  <span className="block dim2 text-[.92rem]">{extra}</span>
                </span>
              </button>
            ))}
          </div>
        </Painel>
      </div>
    </div>
  );
}
