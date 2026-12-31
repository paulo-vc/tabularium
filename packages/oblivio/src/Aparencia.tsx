/* Os temas e o que dá para mudar neles. */
import { leFundo, porque, escolheArquivo } from './arquivos';
import { desenhoDoTema, LETRAS, TEMAS, temaDe } from './temas';
import type { Ajuste } from './tipos';
import { Campo, Janela, useFicha, usePalco } from './ui';

export const Temas = ({ tema, on }: { tema: string; on: (chave: string) => void }) => (
  <>
    {TEMAS.map(([grupo, temas]) => (
      <div key={grupo}>
        <div className="sub">{grupo}</div>
        <div className="temas">
          {temas.map((cada) => {
            const desenho = desenhoDoTema(cada);
            return (
              <button
                key={cada.k}
                className={`tema${tema === cada.k ? ' on' : ''}`}
                aria-pressed={tema === cada.k}
                style={{ borderColor: tema === cada.k ? cada.cor : undefined }}
                onClick={() => on(cada.k)}
              >
                {desenho ? <img src={desenho} alt="" /> : <i style={{ background: cada.cor }} />}
                <span style={{ fontFamily: `'${cada.ft}'` }}>{cada.n}</span>
              </button>
            );
          })}
        </div>
      </div>
    ))}
  </>
);

export function Aparencia() {
  const { s, up } = useFicha();
  const { toast } = usePalco();
  const { aj } = s;
  const ajusta = (parte: Partial<Ajuste>) =>
    up('campo aj', (antes) => ({ ...antes, aj: { ...antes.aj, ...parte } }));
  const letra = (chave: 'ft' | 'fb', nome: string) => (
    <Campo l={nome}>
      <select
        value={aj[chave] ?? ''}
        onChange={(evento) => ajusta({ [chave]: evento.target.value || undefined })}
      >
        <option value="">A do tema</option>
        {LETRAS.map((cada) => (
          <option key={cada} style={{ fontFamily: `'${cada}'` }}>
            {cada}
          </option>
        ))}
      </select>
    </Campo>
  );
  const chave = (qual: 'par' | 'fx', nome: string) => (
    <label className="mlchk">
      <input
        type="checkbox"
        checked={!!aj[qual]}
        onChange={(evento) => ajusta({ [qual]: evento.target.checked || undefined })}
      />
      {nome}
    </label>
  );
  return (
    <Janela t="Aparência" w={760}>
      <Temas tema={s.tema} on={(tema) => up('tema', (antes) => ({ ...antes, tema }))} />
      <div className="sub">Do seu jeito</div>
      <div className="grid g2">
        {letra('ft', 'Letra dos títulos')}
        {letra('fb', 'Letra do texto')}
        <Campo l={`Tamanho: ${aj.tam ?? 100}%`}>
          <input
            type="range"
            min={80}
            max={130}
            step={5}
            value={aj.tam ?? 100}
            onChange={(evento) => ajusta({ tam: Number(evento.target.value) })}
          />
        </Campo>
        <Campo l="Cor de destaque">
          <input
            type="color"
            value={s.acc || temaDe(s.tema).cor}
            onChange={(evento) => {
              const { value } = evento.target;
              up('campo acc', (antes) => ({ ...antes, acc: value }));
            }}
          />
        </Campo>
      </div>
      <div className="linha">
        {chave('fx', 'Esconder as faixas')}
        {chave('par', 'Sem animação')}
      </div>
      <div className="linha">
        <button
          className="tbtn"
          onClick={async () => {
            const foto = await escolheArquivo('image/*');
            if (!foto) return;
            try {
              ajusta({ fun: await leFundo(foto) });
            } catch (erro) {
              toast(porque(erro));
            }
          }}
        >
          Foto de fundo
        </button>
        {aj.fun && (
          <button className="tbtn" onClick={() => ajusta({ fun: undefined })}>
            Tirar a foto
          </button>
        )}
        <button
          className="tbtn"
          disabled={!s.acc && !Object.keys(aj).length}
          onClick={() => up('aj', (antes) => ({ ...antes, acc: '', aj: {} }))}
        >
          Voltar ao tema puro
        </button>
      </div>
    </Janela>
  );
}
