/** @jsxImportSource preact */
import resetIcon from '@fortawesome/fontawesome-free/svgs/solid/arrows-rotate.svg?raw';
import rotateLeftIcon from '@fortawesome/fontawesome-free/svgs/solid/rotate-left.svg?raw';
import rotateRightIcon from '@fortawesome/fontawesome-free/svgs/solid/rotate-right.svg?raw';
import { Alert } from '../controls';
import { EditorActions } from '../editor-actions';
import { IconToolbar } from '../icon-toolbar';
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'preact/hooks';
import { CropFields } from './crop-fields';
import { ImagePreview } from './preview';
import {
  encodeImageDraft,
  hasImageEdits,
  initialDraft,
  orientedSize,
  rotateDraft,
  type ImageSize,
} from './transform';
import { imageEditorText, type ImageEditorText } from './translations';

export { imageEditorText, type ImageEditorText } from './translations';

export interface ImageEditorPanelProps {
  source: string;
  ownerDocument?: Document;
  text?: Partial<ImageEditorText>;
  /** Receives the edited image as a PNG data URL. */
  onApply: (source: string) => void;
  onCancel: () => void;
}

interface ImageEditSessionProps {
  source: string;
  ownerDocument?: Document;
  text: ImageEditorText;
  onApply: (source: string) => void;
  onCancel: () => void;
}

type ImageLoad =
  | { status: 'loading' | 'error' }
  | { status: 'ready'; image: HTMLImageElement };

/** Crop and rotate an existing image with pointer or numeric input. */
export function ImageEditorPanel({ text, ...props }: ImageEditorPanelProps) {
  return (
    <ImageEditSession
      key={props.source}
      {...props}
      text={{ ...imageEditorText, ...text }}
    />
  );
}

function ImageEditSession({
  source,
  ownerDocument,
  text,
  onApply,
  onCancel,
}: ImageEditSessionProps) {
  const [load, setLoad] = useState<ImageLoad>({ status: 'loading' });
  useEffect(() => {
    if (!source) {
      return;
    }
    const image = (ownerDocument ?? document).createElement('img');
    image.crossOrigin = 'anonymous';
    image.src = source;
    let active = true;
    void image.decode().then(
      () => {
        if (active) {
          const hasPixels = image.naturalWidth > 0 && image.naturalHeight > 0;
          setLoad(hasPixels ? { status: 'ready', image } : { status: 'error' });
        }
      },
      () => {
        if (active) {
          setLoad({ status: 'error' });
        }
      },
    );
    return () => {
      active = false;
      image.removeAttribute('src');
    };
  }, [source, ownerDocument]);

  if (load.status === 'ready') {
    return (
      <ImageDraftContent
        image={load.image}
        text={text}
        apply={onApply}
        cancel={onCancel}
      />
    );
  }

  const message = source ? loadMessage(load.status, text) : text.empty;
  return <ImageStatus message={message} text={text} cancel={onCancel} />;
}

function loadMessage(status: 'loading' | 'error', text: ImageEditorText) {
  return status === 'loading' ? text.loading : text.loadError;
}

function ImageHeader({ title, size }: { title: string; size?: ImageSize }) {
  const heading = useRef<HTMLHeadingElement>(null);
  useLayoutEffect(() => {
    heading.current?.focus({ preventScroll: true });
  }, []);

  return (
    <header class="rv-image-editor__header">
      <h2 ref={heading} tabIndex={-1}>
        {title}
      </h2>
      {size && (
        <span class="rv-image-editor__dimensions">
          {size.width} × {size.height}
        </span>
      )}
    </header>
  );
}

function ImageStatus({
  message,
  text,
  cancel,
}: {
  message: string;
  text: ImageEditorText;
  cancel: () => void;
}) {
  return (
    <div class="rv-image-editor">
      <ImageHeader title={text.title} />
      <p class="rv-image-editor__status" role="status">
        {message}
      </p>
      <EditorActions apply={cancel} cancel={cancel} text={text} disabled />
    </div>
  );
}

interface ImageDraftContentProps {
  image: HTMLImageElement;
  text: ImageEditorText;
  apply: (source: string) => void;
  cancel: () => void;
}

function ImageDraftContent(props: ImageDraftContentProps) {
  const { image, text, apply, cancel } = props;
  const original = { width: image.naturalWidth, height: image.naturalHeight };
  const [draft, setDraft] = useState(() => initialDraft(original));
  const [previewFailed, setPreviewFailed] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);
  const onPreviewError = useCallback(() => setPreviewFailed(true), []);
  const size = orientedSize(original, draft.turn);
  const changed = hasImageEdits(original, draft);
  const onCrop = (crop: typeof draft.crop) =>
    setDraft((current) => ({ ...current, crop }));

  if (previewFailed) {
    return <ImageStatus message={text.loadError} text={text} cancel={cancel} />;
  }

  return (
    <div class="rv-image-editor">
      <ImageHeader title={text.title} size={draft.crop} />
      <ImageTools
        text={text}
        changed={changed}
        rotate={(direction) =>
          setDraft((current) => rotateDraft(original, current, direction))
        }
        reset={() => {
          setDraft(initialDraft(original));
          setSaveFailed(false);
        }}
      />
      <div class="rv-image-editor__stage">
        <ImagePreview
          image={image}
          draft={draft}
          size={size}
          label={text.preview}
          onCrop={onCrop}
          onError={onPreviewError}
        />
      </div>
      <CropFields crop={draft.crop} size={size} text={text} onCrop={onCrop} />
      {saveFailed && <Alert tone="danger">{text.saveError}</Alert>}
      <EditorActions
        apply={() => {
          const png = encodeImageDraft(image, draft);
          if (png) {
            apply(png);
            return;
          }
          setSaveFailed(true);
        }}
        cancel={cancel}
        text={text}
        disabled={!changed}
      />
    </div>
  );
}

interface ImageToolsProps {
  text: ImageEditorText;
  changed: boolean;
  rotate: (direction: -1 | 1) => void;
  reset: () => void;
}

function ImageTools({ text, changed, rotate, reset }: ImageToolsProps) {
  return (
    <div>
      <IconToolbar
        label={text.title}
        actions={[
          { id: 'rotate-left', label: text.rotateLeft, icon: rotateLeftIcon },
          {
            id: 'rotate-right',
            label: text.rotateRight,
            icon: rotateRightIcon,
          },
          {
            id: 'reset',
            label: text.reset,
            icon: resetIcon,
            disabled: !changed,
          },
        ]}
        onAction={(action) => {
          if (action === 'reset') {
            reset();
            return;
          }
          rotate(action === 'rotate-left' ? -1 : 1);
        }}
      />
    </div>
  );
}
