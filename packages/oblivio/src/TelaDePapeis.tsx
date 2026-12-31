import type { CSSProperties } from 'react';
import { arteDe } from './imagens';
import { MOTIVACOES, PAPEIS } from './papeis';
import type { Papel } from './tipos';
import { Desenho, Dobra, useFicha } from './ui';

export const CartaoDoPapel = ({
  papel,
  sel,
  on,
}: {
  papel: Papel;
  sel: boolean;
  on: () => void;
}) => (
  <button
    className={`prole${sel ? ' sel' : ''}`}
    style={{ '--rc': papel.cor } as CSSProperties}
    aria-pressed={sel}
    onClick={on}
  >
    <Desenho n={papel.img} />
    <span className="pbody">
      <span className="pn" style={{ color: papel.cor }}>
        {papel.n}
      </span>
      <span className="pa">{papel.at}</span>
      <span className="pd">{papel.x}</span>
      <span className="pm">
        Limite: {papel.lim} + Carne/Det · {papel.ini[0]}
      </span>
    </span>
  </button>
);

export const SobreOPapel = ({ papel }: { papel: Papel }) => (
  <>
    <img className="arteDoPapel" src={arteDe(papel.k)} alt={papel.n} />
    <div className="pk">
      <b>Especializados</b> — escolha 3 entre: <span className="spec">{papel.esp.join(', ')}</span>{' '}
      (+ ½ Mente da lista toda).
    </div>
    <div className="pk">
      <b>Inicial · {papel.ini[0]}:</b> {papel.ini[1]}
    </div>
    {papel.nota && <div className="pk">{papel.nota}</div>}
    <div className="pk">
      <b>Habilidades Únicas:</b>
    </div>
    {papel.un.map(([nome, texto]) => (
      <div key={nome} className="phab">
        <b>{nome}</b> — {texto}
      </div>
    ))}
  </>
);

export function TelaDePapeis() {
  const { s, up } = useFicha();
  return (
    <>
      {PAPEIS.map((papel) => (
        <div key={papel.k}>
          <CartaoDoPapel
            papel={papel}
            sel={s.papel === papel.k}
            on={() => up('papel', (antes) => ({ ...antes, papel: papel.k }))}
          />
          <Dobra t="Habilidades & Conhecimentos">
            <SobreOPapel papel={papel} />
          </Dobra>
        </div>
      ))}
      <div className="sub">Motivações (1d? livre — até 3 Coragem por partida)</div>
      {MOTIVACOES.map(([nome, texto]) => (
        <div key={nome} className="mref">
          <b>{nome}:</b> {texto}
        </div>
      ))}
    </>
  );
}
