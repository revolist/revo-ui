/** @jsxImportSource preact */
import { Input } from '../native-control';
import { clampCrop, type ImageCrop, type ImageSize } from './transform';
import type { ImageEditorText } from './translations';

const fields = ['x', 'y', 'width', 'height'] as const;

interface CropFieldsProps {
  crop: ImageCrop;
  size: ImageSize;
  text: ImageEditorText;
  onCrop: (crop: ImageCrop) => void;
}

export function CropFields({ crop, size, text, onCrop }: CropFieldsProps) {
  const limits = {
    x: size.width - 1,
    y: size.height - 1,
    width: size.width - crop.x,
    height: size.height - crop.y,
  };

  return (
    <fieldset class="rv-image-editor__fields">
      <legend>{text.crop}</legend>
      {fields.map((field) => (
        <label key={field}>
          {text[field]}
          <Input
            type="number"
            className="rv-control"
            min={field === 'width' || field === 'height' ? 1 : 0}
            max={limits[field]}
            value={crop[field]}
            onChange={({ currentTarget }) => {
              const value = currentTarget.valueAsNumber;
              const next = Number.isFinite(value)
                ? clampCrop(size, { ...crop, [field]: Math.round(value) })
                : crop;
              currentTarget.value = String(next[field]);
              onCrop(next);
            }}
          />
        </label>
      ))}
    </fieldset>
  );
}
