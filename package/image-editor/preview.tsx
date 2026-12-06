/** @jsxImportSource preact */
import type { JSX } from 'preact';
import { useLayoutEffect, useRef } from 'preact/hooks';
import {
  clampCrop,
  drawImageDraft,
  type ImageCrop,
  type ImageDraft,
  type ImageSize,
} from './transform';

type PreviewPointer = JSX.TargetedPointerEvent<HTMLDivElement>;

function imagePoint(event: PreviewPointer, size: ImageSize) {
  const bounds = event.currentTarget.getBoundingClientRect();
  const x = Math.round(
    ((event.clientX - bounds.left) / bounds.width) * size.width,
  );
  const y = Math.round(
    ((event.clientY - bounds.top) / bounds.height) * size.height,
  );
  // Pointer capture continues outside the preview. Crop endpoints can reach
  // the far image edge because the rectangle uses exclusive end coordinates.
  return {
    x: Math.max(0, Math.min(x, size.width)),
    y: Math.max(0, Math.min(y, size.height)),
  };
}

interface ImagePreviewProps {
  image: HTMLImageElement;
  draft: ImageDraft;
  size: ImageSize;
  label: string;
  onCrop: (crop: ImageCrop) => void;
  onError: () => void;
}

export function ImagePreview({
  image,
  draft,
  size,
  label,
  onCrop,
  onError,
}: ImagePreviewProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const { turn, crop } = draft;
  const { width, height } = size;
  const cropDrag = useCropDrag(size, crop, onCrop);

  useLayoutEffect(() => {
    const scale = Math.min(380 / width, 220 / height);
    try {
      drawImageDraft(
        canvas.current!,
        image,
        { turn, crop: { x: 0, y: 0, width, height } },
        scale,
      );
    } catch {
      onError();
    }
  }, [image, turn, width, height, onError]);

  return (
    <div class="rv-image-editor__preview" {...cropDrag}>
      <canvas ref={canvas} role="img" aria-label={label} />
      <div
        class="rv-image-editor__crop"
        aria-hidden="true"
        style={{
          left: `${(crop.x / width) * 100}%`,
          top: `${(crop.y / height) * 100}%`,
          width: `${(crop.width / width) * 100}%`,
          height: `${(crop.height / height) * 100}%`,
        }}
      />
    </div>
  );
}

function useCropDrag(
  size: ImageSize,
  crop: ImageCrop,
  onCrop: (crop: ImageCrop) => void,
) {
  const drag = useRef<{ id: number; x: number; y: number; crop: ImageCrop }>();

  function move(event: PreviewPointer) {
    const start = drag.current;
    if (start?.id !== event.pointerId) {
      return;
    }
    const point = imagePoint(event, size);
    if (point.x === start.x && point.y === start.y) {
      onCrop(start.crop);
      return;
    }
    onCrop(
      clampCrop(size, {
        x: Math.min(start.x, point.x),
        y: Math.min(start.y, point.y),
        width: Math.abs(start.x - point.x),
        height: Math.abs(start.y - point.y),
      }),
    );
  }

  return {
    onPointerDown(event: PreviewPointer) {
      if (event.button !== 0 || drag.current) {
        return;
      }
      drag.current = { id: event.pointerId, ...imagePoint(event, size), crop };
      event.currentTarget.setPointerCapture(event.pointerId);
    },
    onPointerMove: move,
    onPointerUp(event: PreviewPointer) {
      if (drag.current?.id === event.pointerId) {
        move(event);
        drag.current = undefined;
      }
    },
    onLostPointerCapture(event: PreviewPointer) {
      if (drag.current?.id === event.pointerId) {
        onCrop(drag.current.crop);
        drag.current = undefined;
      }
    },
  };
}
