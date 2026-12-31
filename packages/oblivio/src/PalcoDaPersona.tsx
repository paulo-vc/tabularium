/* O palco na folha de quem joga: a cena que Quem Narra mostra, e a vez dele. */
import { useState } from 'react';
import { leToken, porque } from './arquivos';
import { ArmasDaPersona, faltaPa, ImagemDoPalco, PA_DE_MOVER, type Golpe } from './Golpes';
import { custoEmPa } from './automacao';
import { arteDe } from './imagens';
import { confirma } from './Confirmacao';
import { atira } from './itens';
import { Palco, Passos } from './Palco';
import { comDanoFeito, PA_DO_ATAQUE } from './regras';
import type { PalcoDaFicha } from './ponte';
import { useRolagem } from './Rolagem';
import type { Figurante } from './tipos';
import {
  Depois,
  HabilidadesDaPersona,
  NoCombate,
  useNoPalco,
  type Causado,
  type QuemUsa,
} from './HabilidadesNoPalco';
import { BotoesDoCorpo } from './Vida';
import { Dobra, Numero, useFicha, usePalco } from './ui';

export function PalcoDaPersona({ palco, abre }: { palco: PalcoDaFicha; abre?: number }) {
  const { cena, eu, joga, passa } = palco;
  const { s, c, up } = useFicha();
  const { toast } = usePalco();
  const { combate, solta, fechaDados } = useRolagem();
  const [sel, setSel] = useState('');
  const [golpe, setGolpe] = useState<Golpe | null>(null);
  /** O dano que espera a Proteção do alvo cair. */
  const [espera, setEspera] = useState<{ golpe: Golpe; para: string } | null>(null);
  const [causado, setCausado] = useState<Causado | null>(null);
  const usa = useNoPalco();
  const meu = cena.quem.find(({ ficha }) => ficha === eu);
  const visto = cena.quem.find(({ id }) => id === sel);
  const gasta = (quanto: number) =>
    up('pa', (antes) => ({
      ...antes,
      pa: { ...antes.pa, c: Math.max(0, antes.pa.c - custoEmPa(antes, quanto)) },
    }));
  const dobrou = () => up('usos', (antes) => comDanoFeito(antes, true));
  const fere = (com: Golpe, para: string, prot: number) => {
    const pe = solta(`Dano, ${com.n}`, com.d);
    dobrou();
    joga({ t: 'ferir', para, prot, pe, g: com.jeito?.n ?? com.n });
    setEspera(null);
    setCausado({ para, pe });
  };
  /** Na mão: em quem o golpe cai. */
  const [naMao, setNaMao] = useState('');
  const alvoNaMao = cena.quem.find(({ id }) => id === naMao);
  const quem: QuemUsa | null = meu ? { meu, cena, s, up, joga } : null;
  const nosso = golpe?.hab?.em === 'nosso';
  /** Em quem dá para tocar: a cura cai do nosso lado, e o resto do outro. */
  const vale = (um: Figurante) =>
    nosso ? um.lado === meu?.lado : !um.ficha && (!golpe?.hab || um.lado !== meu?.lado);
  const mira = (um: Figurante, perto: boolean) => {
    if (!golpe || !quem) return;
    if (nosso !== (um.lado === quem.meu.lado) && golpe.hab) {
      toast(nosso ? 'Essa é para quem está do seu lado.' : 'Essa é para quem está do outro lado.');
      return;
    }
    if (um.ficha && !nosso) {
      toast('Em quem joga, só Quem Narra causa PE.');
      return;
    }
    if (!perto) {
      toast('Fora do alcance: o lugar do alvo conta da frente da fila dele.');
      return;
    }
    setGolpe(null);
    if (golpe.hab) return usa(quem, golpe.hab, um);
    if (cena.mao) return setNaMao(um.id);
    const { risco, item, jeito, casas = 0 } = golpe;
    if (!risco) return;
    gasta(golpe.pa ?? PA_DO_ATAQUE);
    if (casas) joga({ t: 'mover', lugar: quem.meu.lugar - casas });
    if (item !== undefined) up('pa', (antes) => atira(antes, item));
    const { ariete } = jeito ?? {};
    if (jeito?.dupla) toast('Quem ataca junto também ataca agora, com “Sem gastar PA”.');
    if (jeito?.dupla && um.aberto) return fere(golpe, um.id, 0);
    combate(
      risco.regioes,
      risco.esp,
      { s, up },
      {
        n: um.n,
        acerta: (prot) => {
          if (!prot) return;
          if (um.aberto) return fere(golpe, um.id, prot);
          joga({
            t: 'ferir',
            para: um.id,
            prot,
            pe: 0,
            g: jeito?.n ?? golpe.n,
            ...(ariete ? { ariete } : {}),
          });
          // Na Estocada, acabar com a Proteção soma as Casas.
          setEspera({ golpe: casas ? { ...golpe, d: `${golpe.d}+${casas}` } : golpe, para: um.id });
        },
      },
    );
  };
  const quebrado =
    espera && cena.quem.find(({ id, aberto, caiu }) => id === espera.para && aberto && !caiu);
  const trava = s.maz.semfolego ? 'Sem Fôlego: não pode se mover.' : faltaPa(s.pa.c, PA_DE_MOVER);
  const arma = (novo: Golpe | null) => {
    setGolpe(novo);
    if (novo) fechaDados?.();
  };
  const comoAparece = (
    <div className="linha" role="group" aria-label="Como você aparece no palco">
      <span className="fraco">Você aparece como:</span>
      <button
        className={`espb largo${s.corpo ? '' : ' on'}`}
        aria-pressed={!s.corpo}
        onClick={() => up('corpo', ({ corpo: _, ...resto }) => resto)}
      >
        Figura do Papel
      </button>
      <button
        className="espb largo"
        onClick={() => {
          leToken(s.portrait || arteDe(s.papel), c.papel.cor)
            .then((corpo) => up('corpo', (antes) => ({ ...antes, corpo })))
            .catch((erro: unknown) => toast(porque(erro)));
        }}
      >
        Token {s.portrait ? 'da foto de perfil' : 'do Papel'}
      </button>
      <ImagemDoPalco
        tem={s.corpo}
        retrato={s.portrait}
        arte={s.papel}
        cor={c.papel.cor}
        on={(corpo) => up('corpo', (antes) => ({ ...antes, corpo }))}
      />
    </div>
  );
  const entrar = (
    <div className="recebe linha">
      <b className="tit cresce">Sua Persona está fora da cena.</b>
      <button className="tbtn forte" onClick={() => joga({ t: 'entrar' })}>
        Entrar na cena
      </button>
    </div>
  );
  if (!cena.quem.length) {
    return (
      <div className="entrada">
        {entrar}
        {comoAparece}
      </div>
    );
  }
  return (
    <Palco
      abre={abre}
      cena={cena}
      sel={sel || meu?.id || ''}
      aoEscolher={(id) => {
        setSel(id === meu?.id ? '' : id);
        setGolpe(null);
      }}
      mira={golpe}
      aoMirar={mira}
      vale={vale}
    >
      {causado && quem && !cena.mao && (
        <Depois quem={quem} causado={causado} fim={() => setCausado(null)} />
      )}
      {alvoNaMao && (
        <NaMao
          key={naMao}
          n={alvoNaMao.n}
          aplica={(prot, pe) => {
            joga({ t: 'ferir', para: naMao, prot, pe, g: 'Golpe' });
            setNaMao('');
          }}
          desiste={() => setNaMao('')}
        />
      )}
      {quebrado && !cena.mao && (
        <div className="recebe linha">
          <b className="tit cresce">A Proteção de {quebrado.n} acabou!</b>
          <button
            className="tbtn forte"
            onClick={() => {
              fere(espera.golpe, quebrado.id, 0);
            }}
          >
            Rolar {espera.golpe.d} PE
          </button>
          <button className="x" aria-label="Deixar para lá" onClick={() => setEspera(null)}>
            ✕
          </button>
        </div>
      )}
      {visto && visto !== meu && (
        <p className="texto">
          <b>{visto.n}</b>, lugar {visto.lugar || 'na reserva'}
          {visto.estado ? `. ${visto.estado.x}` : ''}
          {visto.maz.length ? `. ${visto.maz.join(', ')}` : ''}.
        </p>
      )}
      {!meu ? (
        <>
          {entrar}
          {comoAparece}
        </>
      ) : (
        <Dobra
          // Na vez dela, já abre.
          key={String(cena.vez === meu.id)}
          comeca={cena.vez === meu.id}
          t={cena.vez === meu.id ? 'É a sua vez: agir pelo palco' : 'Agir pelo palco'}
          className="solta"
        >
          <div className="ficante">
            {cena.mao ? (
              <div>
                <div className="sub">O seu Estresse</div>
                <BotoesDoCorpo />
                <div className="linha">
                  <button
                    className={`tbtn${golpe ? ' on' : ''}`}
                    aria-pressed={!!golpe}
                    onClick={() =>
                      setGolpe(golpe ? null : { de: meu.id, n: 'Golpe', d: '', al: '' })
                    }
                  >
                    Atacar alguém
                  </button>
                </div>
                <p className="fraco miudo">
                  Só representação: role como quiser e marque os números à mão.
                </p>
              </div>
            ) : (
              <div>
                <ArmasDaPersona id={meu.id} f={s} lugar={meu.lugar} golpe={golpe} arma={arma} />
                <NoCombate s={s} up={up}>
                  <HabilidadesDaPersona
                    quem={{ meu, cena, s, up, joga }}
                    golpe={golpe}
                    arma={arma}
                    naVez={cena.vez === meu.id}
                  />
                </NoCombate>
              </div>
            )}
            <div>
              <div className="sub">
                {cena.mao
                  ? 'Andar'
                  : `Andar (${PA_DE_MOVER} PA) · você tem ${s.pa.c} de ${s.pa.m} PA`}
              </div>
              <div className="linha">
                <Passos
                  um={meu}
                  cena={cena}
                  trava={cena.mao ? undefined : trava}
                  move={(lugar) => {
                    if (!cena.mao) gasta(PA_DE_MOVER);
                    joga({ t: 'mover', lugar });
                  }}
                />
                {passa && cena.vez === meu.id && (
                  <button className="tbtn forte" onClick={passa}>
                    Terminar a minha vez
                  </button>
                )}
              </div>
              {comoAparece}
              <div className="linha">
                <button
                  className="espb largo perigo"
                  onClick={async () => {
                    if (
                      await confirma({
                        title: 'Sair da cena?',
                        message: 'Sua Persona sai do combate. Dá para entrar de novo.',
                        confirmLabel: 'Sair',
                      })
                    )
                      joga({ t: 'sair' });
                  }}
                >
                  Sair da cena
                </button>
              </div>
            </div>
          </div>
        </Dobra>
      )}
    </Palco>
  );
}

/** Só representação: quem ataca escreve o que tirou. */
function NaMao({
  n,
  aplica,
  desiste,
}: {
  n: string;
  aplica: (prot: number, pe: number) => void;
  desiste: () => void;
}) {
  const [prot, setProt] = useState(0);
  const [pe, setPe] = useState(0);
  return (
    <div className="recebe linha" role="group" aria-label={`Golpe em ${n}`}>
      <b className="tit">Golpe em {n}</b>
      <span>Proteção −</span>
      <Numero
        className="curtinho"
        aria-label="Quanta Proteção tira"
        v={prot}
        max={99}
        on={setProt}
      />
      <span>PE +</span>
      <Numero className="curtinho" aria-label="Quanto PE causa" v={pe} max={999} on={setPe} />
      <button className="tbtn forte" onClick={() => aplica(prot, pe)}>
        {prot || pe ? 'Marcar' : 'Só mostrar'}
      </button>
      <button className="tbtn" onClick={desiste}>
        Cancelar
      </button>
    </div>
  );
}
