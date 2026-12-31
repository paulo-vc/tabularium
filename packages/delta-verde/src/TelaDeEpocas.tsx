import type { Epoca } from './tipos';
import { useState } from 'react';
import { EPOCAS } from './epocas';
import { nomeSorteado, novoId } from './regras';
import { Figura, Campo, Janela, Texto, estilo, useFicha } from './ui';

export const CartaoDaEpoca = ({ a, on, sel }: { a: Epoca; on: () => void; sel?: boolean }) => (
  <button
    className={`am${sel ? ' sel' : ''}`}
    data-amb={a.k}
    style={estilo({ '--h': String(a.h), '--sa': `${a.s}%`, '--ac': a.ac })}
    onClick={on}
  >
    <span className="ami">
      <Figura n={a.ic} s={52} />
    </span>
    <span className="amt">
      <b className="fd" style={{ fontFamily: `'${a.tit}'`, ...estilo({ '--ts': String(a.ts) }) }}>
        {a.n}
      </b>
      <small>{a.ano}</small>
      <span>{a.f}</span>
    </span>
  </button>
);

export function EscolhaDeEpoca() {
  const { s, hb, up, close, open } = useFicha();
  return (
    <Janela
      t="Época"
      w={900}
      foot={
        <button className="b mr-auto" onClick={() => open(<CriadorDeEpoca />)}>
          Criar uma
        </button>
      }
    >
      <div className="ams">
        {[...EPOCAS, ...hb.op].map((epoca) => (
          <CartaoDaEpoca
            key={epoca.k}
            a={epoca}
            sel={s.amb === epoca.k}
            on={() => {
              up('época', (antes) => ({ ...antes, amb: epoca.k }));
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
  const [base, setBase] = useState('hoje');
  const [nome, setNome] = useState('');
  const [ano, setAno] = useState('');
  const [frase, setFrase] = useState('');
  const [cor, setCor] = useState(280);
  const [vida, setVida] = useState('');
  const epoca = EPOCAS.find(({ k }) => k === base) ?? EPOCAS[0];
  return (
    <Janela
      t="Criar época"
      w={620}
      foot={
        <button
          className="b p"
          disabled={!nome.trim()}
          onClick={() => {
            const chave = `h${novoId()}`;
            const novas = vida.trim().split('\n').filter(Boolean);
            setHb((item) => ({
              ...item,
              op: [
                ...item.op,
                {
                  ...epoca,
                  k: chave,
                  base: base,
                  n: nome.trim(),
                  ano: ano || epoca.ano,
                  f: frase || 'Criada na sua mesa.',
                  h: cor,
                  ac: `#${[0, 8, 4]
                    .map((cor2) => {
                      const w = (cor2 + ((cor + 50) % 360) / 30) % 12;
                      return Math.round(
                        (0.74 - Math.max(-1, Math.min(w - 3, 9 - w, 1)) * 0.24) * 255,
                      )
                        .toString(16)
                        .padStart(2, '0');
                    })
                    .join('')}`,
                  vida: novas.length
                    ? novas.map((linha, i): [string, string] => {
                        const [assunto, ...texto] = linha.split(':');
                        return texto.length
                          ? [assunto.trim(), texto.join(':').trim()]
                          : [`Nota ${i + 1}`, linha];
                      })
                    : epoca.vida,
                  mis: [],
                  mesa: 1,
                },
              ],
            }));
            close();
            if (usa) {
              usa(chave);
            } else {
              up('época', (antes) => ({ ...antes, amb: chave }));
            }
          }}
        >
          Guardar e usar
        </button>
      }
    >
      <div className="grid sm:grid-cols-2 gap-2">
        <Campo l="Nome">
          <Texto v={nome} on={setNome} placeholder="Ex.: Antártida, 1983" />
        </Campo>
        <Campo l="Parte de">
          <select value={base} onChange={(evento) => setBase(evento.target.value)}>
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
        <Campo l="Como é trabalhar aqui, uma linha por assunto" className="sm:col-span-2">
          <Texto
            area
            rows={4}
            v={vida}
            on={setVida}
            placeholder={`Clima: seis meses de noite
Rádio: só às terças`}
          />
        </Campo>
      </div>
    </Janela>
  );
}

export function Mundo() {
  const { c, open, up, toast } = useFicha();
  const f = c.op;
  const [v, setV] = useState<string[]>([]);
  return (
    <div className="grid gap-4">
      <div className="flex items-start gap-4">
        <span className="ac">
          <Figura n={f.ic} s={64} />
        </span>
        <div>
          <h3 className="fd text-[1.7rem]">{f.n}</h3>
          <p className="lab">{f.ano}</p>
          <p>{f.f}</p>
          <button className="b s mt-2" onClick={() => open(<EscolhaDeEpoca />)}>
            Trocar época
          </button>
        </div>
      </div>
      <dl className="vd">
        {f.vida.map(([assunto, texto]) => (
          <div key={assunto}>
            <dt>{assunto}</dt>
            <dd>{texto}</dd>
          </div>
        ))}
      </dl>
      {f.mis.length > 0 && (
        <div>
          <h3 className="fd text-[1.2rem] mb-2">Ganchos</h3>
          <div className="grid gap-2">
            {f.mis.map((item) => (
              <p key={item} className="cd">
                {item}
              </p>
            ))}
          </div>
        </div>
      )}
      <div>
        <div className="flex items-center gap-2 mb-2">
          <h3 className="fd text-[1.2rem] flex-1">Nomes</h3>
          <button
            className="b s"
            onClick={() => setV(Array.from({ length: 6 }, () => nomeSorteado(f)))}
          >
            Sortear
          </button>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {v.map((item, i) => (
            <button
              key={i}
              className="b s"
              onClick={() => {
                up('nome', (antes) => ({ ...antes, nome: item }));
                toast('Nome trocado');
              }}
            >
              {item}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
