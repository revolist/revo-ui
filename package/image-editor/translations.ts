import { defaultEditorActionText } from '../editor-actions';

export interface ImageEditorText {
  title: string;
  preview: string;
  loading: string;
  empty: string;
  loadError: string;
  saveError: string;
  rotateLeft: string;
  rotateRight: string;
  reset: string;
  crop: string;
  x: string;
  y: string;
  width: string;
  height: string;
  apply: string;
  cancel: string;
}

export const imageEditorText: ImageEditorText = {
  title: 'Edit image',
  preview: 'Image preview',
  loading: 'Loading image…',
  empty: 'This cell has no image.',
  loadError: 'The image could not be loaded for editing.',
  saveError: 'The edited image could not be saved.',
  rotateLeft: 'Rotate left',
  rotateRight: 'Rotate right',
  reset: 'Reset',
  crop: 'Crop (pixels)',
  x: 'Left',
  y: 'Top',
  width: 'Width',
  height: 'Height',
  apply: defaultEditorActionText.apply,
  cancel: defaultEditorActionText.cancel,
};
