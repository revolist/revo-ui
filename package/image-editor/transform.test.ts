import { describe, expect, it } from 'vitest';
import {
  clampCrop,
  hasImageEdits,
  initialDraft,
  orientedSize,
  rotateDraft,
} from './transform';

const size = { width: 120, height: 80 };

describe('image crop geometry', () => {
  it('keeps the selected pixels when rotating in either direction', () => {
    const draft = {
      turn: 0 as const,
      crop: { x: 10, y: 15, width: 50, height: 30 },
    };
    const clockwise = rotateDraft(size, draft, 1);
    expect(orientedSize(size, clockwise.turn)).toEqual({
      width: 80,
      height: 120,
    });
    expect(clockwise.crop).toEqual({ x: 35, y: 10, width: 30, height: 50 });
    expect(rotateDraft(size, clockwise, -1)).toEqual(draft);
    expect(rotateDraft(size, draft, -1).crop).toEqual({
      x: 15,
      y: 60,
      width: 30,
      height: 50,
    });
  });

  it('keeps at least one pixel and clamps to the available bounds', () => {
    expect(clampCrop(size, { x: -40, y: 80, width: 500, height: 0 })).toEqual({
      x: 0,
      y: 79,
      width: 120,
      height: 1,
    });
  });

  it('recognizes a full rotation as unchanged', () => {
    let draft = initialDraft(size);
    for (let turn = 0; turn < 4; turn++) {
      draft = rotateDraft(size, draft, 1);
    }
    expect(hasImageEdits(size, draft)).toBe(false);
  });
});
