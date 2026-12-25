import { useEffect, useState } from 'react';
import { obsSettings, openObsChannel, type ObsScene } from '@/lib/obs';
import { ObsStage } from './ObsStage';

/** A janela do OBS inteira: só desenha o que o app manda. */
export function ObsWindow() {
  const [scene, setScene] = useState<ObsScene>(() => ({
    background: obsSettings().background,
    group: [],
    turns: [],
    roll: null,
  }));
  useEffect(() => {
    const channel = openObsChannel((message) => {
      if (message.type === 'cena') setScene(message.scene);
      if (message.type === 'ola') channel.send({ type: 'pronta' });
    });
    const leave = () => channel.send({ type: 'fechada' });
    channel.send({ type: 'pronta' });
    window.addEventListener('pagehide', leave);
    return () => {
      window.removeEventListener('pagehide', leave);
      channel.close();
    };
  }, []);
  return <ObsStage scene={scene} className="fixed inset-0" />;
}
