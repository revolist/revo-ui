export interface ImageSize {
  width: number;
  height: number;
}

export interface ImageCrop extends ImageSize {
  x: number;
  y: number;
}

export type QuarterTurn = 0 | 1 | 2 | 3;

export interface ImageDraft {
  turn: QuarterTurn;
  crop: ImageCrop;
}

export function orientedSize(size: ImageSize, turn: QuarterTurn): ImageSize {
  return turn % 2 ? { width: size.height, height: size.width } : size;
}

export function initialDraft(size: ImageSize): ImageDraft {
  return { turn: 0, crop: { x: 0, y: 0, ...size } };
}

export function hasImageEdits(size: ImageSize, draft: ImageDraft): boolean {
  const { x, y, width, height } = draft.crop;
  return (
    !!draft.turn ||
    x !== 0 ||
    y !== 0 ||
    width !== size.width ||
    height !== size.height
  );
}

export function rotateDraft(
  size: ImageSize,
  draft: ImageDraft,
  direction: -1 | 1,
): ImageDraft {
  const { width, height } = orientedSize(size, draft.turn);
  const crop = draft.crop;
  return {
    turn: ((draft.turn + direction + 4) % 4) as QuarterTurn,
    crop: {
      x: direction === 1 ? height - crop.y - crop.height : crop.y,
      y: direction === 1 ? crop.x : width - crop.x - crop.width,
      width: crop.height,
      height: crop.width,
    },
  };
}

export function clampCrop(size: ImageSize, crop: ImageCrop): ImageCrop {
  const x = Math.min(Math.max(0, crop.x), size.width - 1);
  const y = Math.min(Math.max(0, crop.y), size.height - 1);
  return {
    x,
    y,
    width: Math.min(Math.max(1, crop.width), size.width - x),
    height: Math.min(Math.max(1, crop.height), size.height - y),
  };
}

const rotations = [
  [1, 0],
  [0, 1],
  [-1, 0],
  [0, -1],
] as const;

export function drawImageDraft(
  canvas: HTMLCanvasElement,
  image: HTMLImageElement,
  draft: ImageDraft,
  scale = 1,
): void {
  const { crop, turn } = draft;
  const source = { width: image.naturalWidth, height: image.naturalHeight };
  const size = orientedSize(source, turn);
  canvas.width = Math.max(1, Math.round(crop.width * scale));
  canvas.height = Math.max(1, Math.round(crop.height * scale));
  const context = canvas.getContext('2d');
  if (!context) {
    throw new Error('Canvas 2D context is unavailable');
  }

  context.scale(canvas.width / crop.width, canvas.height / crop.height);
  context.translate(size.width / 2 - crop.x, size.height / 2 - crop.y);
  const [cos, sin] = rotations[turn];
  context.transform(cos, sin, -sin, cos, 0, 0);
  context.drawImage(image, -source.width / 2, -source.height / 2);
}

export function encodeImageDraft(
  image: HTMLImageElement,
  draft: ImageDraft,
): string | undefined {
  const canvas = image.ownerDocument.createElement('canvas');
  try {
    drawImageDraft(canvas, image, draft);
    const png = canvas.toDataURL('image/png');
    return png === 'data:,' ? undefined : png;
  } catch {
    return undefined;
  }
}
