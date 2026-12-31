/* Os geradores de Quem Narra: uma Ameaça, ou um NPC com ficha. */
import { useState } from 'react';
import { COR_DO_GRAU, GRAUS, TIPOS_DE_AMEACA } from './ameacas';
import { CriadorDeAmeaca } from './Bestiario';
import { geraAmeaca, geraPersona, NIVEIS_DE_PERSONA, type NivelDePersona } from './gerador';
import ICONES from './icones';
import { arteDe } from './imagens';
import { PAPEIS } from './papeis';
import { ATRIBUTOS, contas, novoId } from './regras';
import { CONHECIMENTOS } from './textos';
import type { Ameaca, Ficha } from './tipos';
import { Figura, Janela, usePalco } from './ui';

export function GeradorDeAmeaca({ cena }: { cena: (ameaca: Ameaca) => void }) {
  const { open, close, setHb, toast } = usePalco();
  const [grau, setGrau] = useState(1);
  const [tipo, setTipo] = useState('');
  const [b, setB] = useState(() => geraAmeaca({ g: 1 }));
  const gera = (g: number, tp: string) => {
    setGrau(g);
    setTipo(tp);
    setB(geraAmeaca({ ...(g ? { g } : {}), ...(tp ? { tp } : {}) }));
  };
  const guarda = () => {
    const pronta = { ...b, meu: true };
    setHb((antes) => ({ ...antes, am: [...antes.am, pronta] }));
    return pronta;
  };
  return (
    <Janela
      t="Gerar Ameaça"
      w={720}
      pe={
        <>
          <button className="tbtn" onClick={() => gera(grau, tipo)}>
            Outra
          </button>
          <button className="tbtn" onClick={() => open(<CriadorDeAmeaca b={b} cena={cena} />)}>
            Mudar antes
          </button>
          <button
            className="tbtn"
            onClick={() => {
              toast(`${guarda().n} guardada`);
              setB(geraAmeaca({ ...(grau ? { g: grau } : {}), ...(tipo ? { tp: tipo } : {}) }));
            }}
          >
            Guardar
          </button>
          <button
            className="tbtn forte"
            onClick={() => {
              const pronta = guarda();
              cena(pronta);
              toast(`${pronta.n} na cena`);
              close();
            }}
          >
            Guardar e pôr na cena
          </button>
        </>
      }
    >
      <div className="linha" role="group" aria-label="Nível">
        {[0, ...GRAUS].map((g) => (
          <button
            key={g}
            className={`espb largo${grau === g ? ' on' : ''}`}
            aria-pressed={grau === g}
            style={g ? { color: COR_DO_GRAU[g - 1] } : undefined}
            onClick={() => gera(g, tipo)}
          >
            {g ? `Nível ${g}` : 'Qualquer Nível'}
          </button>
        ))}
      </div>
      <div className="linha" role="group" aria-label="Tipo">
        {['', ...TIPOS_DE_AMEACA].map((tp) => (
          <button
            key={tp}
            className={`espb largo${tipo === tp ? ' on' : ''}`}
            aria-pressed={tipo === tp}
            onClick={() => gera(grau, tp)}
          >
            {tp || 'Qualquer tipo'}
          </button>
        ))}
      </div>
      <div className="gerado" style={{ '--gc': COR_DO_GRAU[b.g - 1] } as React.CSSProperties}>
        <span className="foto">
          <Figura n={ICONES[b.ic] ? b.ic : 'bicho'} s={110} />
        </span>
        <div>
          <b className="tit">{b.n}</b>
          <p className="grau">
            Nível {b.g} · {b.tp}
          </p>
          <p className="texto">{b.x}</p>
          <p className="texto">
            Estresse {b.lim} · Proteção {b.prot} · Velocidade {b.vel} · PA {b.pa}
            <br />
            {ATRIBUTOS.map(([chave, , curto]) => `${curto} ${b.a[chave]}`).join(' · ')}
          </p>
          {b.ac.map((acao, i) => (
            <p key={i} className="texto miudo">
              <b>{acao.n}</b> ({acao.t}
              {acao.d && `, ${acao.d} PE`}
              {acao.al && `, alcance ${acao.al}`}
              {acao.te && `, testa ${acao.te}`}). {acao.x}
            </p>
          ))}
        </div>
      </div>
    </Janela>
  );
}

export function GeradorDePersona({
  abre,
  poe,
}: {
  abre: (id: string) => void;
  poe: (id: string, f: Ficha) => void;
}) {
  const { close, setHb, toast } = usePalco();
  const [papel, setPapel] = useState('');
  const [nivel, setNivel] = useState<NivelDePersona>('novata');
  const [f, setF] = useState(() => geraPersona());
  const gera = (qual: string, quanto: NivelDePersona) => {
    setPapel(qual);
    setNivel(quanto);
    setF(geraPersona({ ...(qual ? { papel: qual } : {}), nivel: quanto }));
  };
  const c = contas(f);
  const guarda = () => {
    const id = novoId();
    setHb((antes) => ({ ...antes, fi: [...antes.fi, { id, f }] }));
    toast(`${f.nome} guardada em Personas`);
    return id;
  };
  return (
    <Janela
      t="Gerar NPC"
      w={720}
      pe={
        <>
          <button className="tbtn" onClick={() => gera(papel, nivel)}>
            Outro
          </button>
          <button
            className="tbtn"
            onClick={() => {
              const id = guarda();
              close();
              abre(id);
            }}
          >
            Guardar e abrir
          </button>
          <button
            className="tbtn forte"
            onClick={() => {
              poe(guarda(), f);
              close();
            }}
          >
            Guardar e pôr na cena
          </button>
        </>
      }
    >
      <div className="linha" role="group" aria-label="Papel">
        {[{ k: '', n: 'Qualquer Papel', cor: '' }, ...PAPEIS].map(({ k, n, cor }) => (
          <button
            key={k}
            className={`espb largo${papel === k ? ' on' : ''}`}
            aria-pressed={papel === k}
            style={cor ? { color: cor } : undefined}
            onClick={() => gera(k, nivel)}
          >
            {n}
          </button>
        ))}
      </div>
      <div className="linha" role="group" aria-label="Experiência">
        {NIVEIS_DE_PERSONA.map(([chave, n, x]) => (
          <button
            key={chave}
            className={`espb largo${nivel === chave ? ' on' : ''}`}
            aria-pressed={nivel === chave}
            title={x}
            onClick={() => gera(papel, chave)}
          >
            {n}
          </button>
        ))}
      </div>
      <div className="gerado" style={{ '--gc': c.papel.cor } as React.CSSProperties}>
        <span className="foto">
          <img src={arteDe(f.papel)} alt="" />
        </span>
        <div>
          <b className="tit">{f.nome}</b>
          <p className="grau">
            {c.papel.n} · {f.motivacao}
          </p>
          <p className="texto">{f.descricao}</p>
          <p className="texto">
            Estresse {c.limite} · Proteção {c.protecao} · Dor {c.dor} · Velocidade {c.velocidade} ·
            Coragem {c.coragem}
            <br />
            {ATRIBUTOS.map(([chave, , curto]) => `${curto} ${f[chave]}`).join(' · ')}
          </p>
          <p className="texto miudo">
            <b>Sabe:</b>{' '}
            {CONHECIMENTOS.filter(({ k }) => f.conh[k])
              .map(({ n }) => n)
              .join(', ')}
            . <b>Faz:</b> {[...Object.keys(f.habsel), ...f.habil.map(({ n }) => n)].join(', ')}.{' '}
            <b>Leva:</b> {f.inv.map(({ n }) => n).join(', ')}.
          </p>
        </div>
      </div>
    </Janela>
  );
}
