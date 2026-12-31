import type { CampoDaFicha } from './tipos';
import { EscolhaDeEpoca } from './TelaDeEpocas';
import { EscolhaDeOcupacao } from './TelaDeOcupacoes';
import { porque, escolheArquivo, leRetrato } from './arquivos';
import { Campo, Figura, Texto, useFicha } from './ui';

export function Cabecalho() {
  const { s, c, up, open, toast } = useFicha();
  const campo = (chave: CampoDaFicha, nome: string, classe = '') => (
    <Campo l={nome} className={classe}>
      <Texto
        v={s[chave]}
        on={(valor) => up(`campo ${chave}`, (antes) => ({ ...antes, [chave]: valor }))}
      />
    </Campo>
  );
  const trocaFoto = async () => {
    const arquivo = await escolheArquivo('image/*');
    if (arquivo) {
      try {
        const imagem = await leRetrato(arquivo);
        up('foto', (antes) => ({ ...antes, img: imagem }));
      } catch (erro) {
        toast(porque(erro));
      }
    }
  };
  return (
    <section className="dos">
      <button className="fot" onClick={trocaFoto} aria-label="Trocar a foto">
        <svg className="clip" viewBox="0 0 24 60" width="24" height="60" aria-hidden="true">
          <path
            d="M7 20V46a5 5 0 0010 0V12a7 7 0 00-14 0V44"
            fill="none"
            stroke="#c9d2cc"
            strokeWidth="2.200"
          />
        </svg>
        {s.img ? <img src={s.img} alt="" /> : <Figura n="perfil" s={78} />}
      </button>
      <div className="dcp">
        {campo('nome', 'Nome do agente', 'n1')}
        {campo('cod', 'Codinome', 'n2')}
        <Campo l="Profissão" className="n1">
          <button className="cmp" onClick={() => open(<EscolhaDeOcupacao />)}>
            {s.prof || 'Escolher'}
          </button>
        </Campo>
        {campo('emp', 'Para quem trabalha', 'n2')}
        {campo('jog', 'Jogador', 'n3')}
        {campo('idade', 'Idade', 'n4')}
        {campo('sexo', 'Gênero', 'n4')}
        {campo('nac', 'Nasceu em', 'n3')}
        {campo('edu', 'Formação', 'n3')}
      </div>
      <button className="car" onClick={() => open(<EscolhaDeEpoca />)} title="Trocar a época">
        <b>{s.tm.car || c.op.n}</b>
        <small>{c.op.ano}</small>
      </button>
    </section>
  );
}
