import { describe, expect, it } from 'vitest';
import { StageActionSchema, StagePictureSchema, StageSchema, STAGE_PLACES } from './stage';

const figure = { id: 'a', name: 'Ana', side: 0, icon: 'x', color: '#aa0011', marks: [] };
const stage = { round: 1, activeId: 'a', backdrop: '', figures: [figure] };

describe('o palco que passa pela rede', () => {
  it('aceita quem está num lugar e quem espera na reserva', () => {
    expect(StageSchema.safeParse(stage).success).toBe(true);
    const placed = { ...stage, figures: [{ ...figure, place: STAGE_PLACES }] };
    expect(StageSchema.safeParse(placed).success).toBe(true);
  });
  it('recusa lugar que não existe, cor que não é cor e imagem de fora', () => {
    for (const wrong of [{ place: STAGE_PLACES + 1 }, { place: 0 }, { color: 'url(x)' }]) {
      const figures = [{ ...figure, ...wrong }];
      expect(StageSchema.safeParse({ ...stage, figures }).success).toBe(false);
    }
    expect(StagePictureSchema.safeParse({ id: 'a', src: 'https://x.y/z.png' }).success).toBe(false);
    expect(StagePictureSchema.safeParse({ id: 'a', src: null }).success).toBe(true);
  });
  it('recusa jogada com número fora do limite', () => {
    expect(StageActionSchema.safeParse({ kind: 'mover', place: 2 }).success).toBe(true);
    expect(StageActionSchema.safeParse({ kind: 'mover', place: 9 }).success).toBe(false);
    const hit = { kind: 'ferir', to: 'r', armor: 1, damage: -3 };
    expect(StageActionSchema.safeParse(hit).success).toBe(false);
  });
});
