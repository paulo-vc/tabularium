import { expect, it } from 'vitest';
import { pictureOf } from './picture';

it('abre a imagem guardada em texto, e só ela', () => {
  const image = pictureOf('data:image/webp;base64,AAEC');
  expect(image?.type).toBe('image/webp');
  expect(image?.size).toBe(3);
  expect(pictureOf('')).toBeNull();
  expect(pictureOf('https://exemplo.com/a.png')).toBeNull();
  expect(pictureOf('data:image/png;base64,@@@')).toBeNull();
});
