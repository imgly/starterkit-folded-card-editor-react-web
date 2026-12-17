/**
 * CE.SDK Folded Card Editor - 3D Card Preview
 *
 * The Preview button in the top bar shows the card as designed, as a 3D model
 * in a second engine: the outside and, behind each panel, the inside, hinged at
 * the folds. Users switch between the outside and the open inside, open and
 * close the card with a slider, and drag to turn it.
 */

import { useEffect, useRef, useState, type PointerEvent } from 'react';
import { createPortal } from 'react-dom';
import type CreativeEditorSDK from '@cesdk/cesdk-js';
import type { Configuration } from '@cesdk/cesdk-js';
import type CreativeEngine from '@cesdk/engine';

import {
  CardModel,
  exportCardShape,
  foldsFor,
  releaseCardShape,
  type CardPose,
  type CardShape
} from './model';

import styles from './CardPreview.module.css';

/** The size of the model's page, in pixels. The canvas fits it into the window. */
const PAGE_WIDTH = 1600;
const PAGE_HEIGHT = 1000;

/** The views: how far the card is open and where the camera looks from. */
const VIEWS = {
  Outside: { openness: 0.12, yaw: -0.5, pitch: 0.16 },
  Inside: { openness: 0.9, yaw: Math.PI, pitch: 0.28 }
} as const;
type View = keyof typeof VIEWS;
const VIEW_LABELS: Record<View, string> = {
  Outside: 'foldedCard.sheet.outside',
  Inside: 'foldedCard.sheet.inside'
};

/** The model on the stage, and the pose it shows. */
interface Shown {
  model: CardModel;
  shape: CardShape;
  pose: CardPose;
}

interface CardPreviewProps {
  /** The editor whose card to show. */
  cesdk: CreativeEditorSDK;
  /** The editor's configuration; the preview's engine takes its license and user ID from it. */
  config: Configuration;
  onClose: () => void;
}

export function CardPreview({ cesdk, config, onClose }: CardPreviewProps) {
  const t = (key: string) => cesdk.i18n.translate(key);
  const [status, setStatus] = useState<'building' | 'ready' | 'failed'>(
    'building'
  );
  const [view, setView] = useState<View | null>(null);
  const [openness, setOpenness] = useState(0);
  const overlayRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const shown = useRef<Shown | null>(null);
  const drag = useRef<{ id: number; x: number; y: number } | null>(null);

  // The page behind is inert while the dialog is open, so focus and keys stay
  // in the dialog.
  useEffect(() => {
    const opener =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    const held = Array.from(document.body.children).filter(
      (node) => node !== overlayRef.current && !node.hasAttribute('inert')
    );
    held.forEach((node) => node.setAttribute('inert', ''));
    closeRef.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      held.forEach((node) => node.removeAttribute('inert'));
      opener?.focus();
    };
  }, [onClose]);

  const render = (next: number) => {
    const current = shown.current;
    if (current == null) return;
    current.pose.folds = foldsFor(current.shape, next);
    current.model.pose(current.pose);
  };

  const show = (next: View) => {
    const current = shown.current;
    if (current == null) return;
    const { shape, pose } = current;
    let nextOpenness: number;
    ({
      openness: nextOpenness,
      yaw: pose.yaw,
      pitch: pose.pitch
    } = VIEWS[next]);
    // A tri-fold opens at the cover over the first half of the slider, so it
    // needs half the openness to stand as far open as a card with one fold.
    if (next !== 'Inside' && shape.panels.length > 2) nextOpenness /= 2;
    // A top-fold card is opened by lifting its cover, so its inside stands on
    // the back panel, the right way up.
    const lifted = next === 'Inside' && shape.axis === 'Vertical';
    pose.base = lifted ? (shape.base > 0 ? shape.base - 1 : 1) : shape.base;
    pose.upsideDown = lifted;
    setView(next);
    setOpenness(nextOpenness);
    render(nextOpenness);
  };

  useEffect(() => {
    let closed = false;
    let engine: CreativeEngine | null = null;
    let shape: CardShape | null = null;

    const build = async () => {
      try {
        const exported = await exportCardShape(cesdk.engine);
        if (closed) {
          releaseCardShape(exported);
          return;
        }
        shape = exported;
        // Loaded on the first preview, so the editor's bundle carries no
        // second copy of the engine.
        const { default: Engine } = await import('@cesdk/engine');
        const created = await Engine.init({
          license: config.license,
          userId: config.userId,
          baseURL: cesdk.getBaseURL()
        });
        if (closed) {
          created.dispose();
          return;
        }
        engine = created;
        // A view only: no page title, and nothing to select.
        created.editor.setSetting('page/title/show', false);
        created.editor.setGlobalScope('editor/select', 'Deny');
        const model = new CardModel(created, exported, PAGE_WIDTH, PAGE_HEIGHT);
        await model.load();
        if (closed) return;
        stageRef.current?.append(created.element!);
        shown.current = {
          model,
          shape: exported,
          pose: { folds: [], yaw: 0, pitch: 0 }
        };
        setStatus('ready');
        show('Outside');
        await created.scene.zoomToBlock(model.pageId, { padding: 0 });
      } catch (error) {
        if (closed) return;
        console.error('Building the card preview failed:', error);
        engine?.dispose();
        engine = null;
        shown.current = null;
        setStatus('failed');
      }
    };
    void build();

    return () => {
      closed = true;
      engine?.dispose();
      if (shape != null) releaseCardShape(shape);
    };
    // The preview builds once, for the card on the canvas when it opens.
  }, []);

  // Dragging turns the camera around the card. Only the first pointer drags,
  // so a second finger of a pinch does not spin the card.
  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (drag.current != null) return;
    drag.current = { id: event.pointerId, x: event.clientX, y: event.clientY };
    event.currentTarget.setPointerCapture(event.pointerId);
  };
  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const current = drag.current;
    const model = shown.current;
    if (current == null || model == null || current.id !== event.pointerId) {
      return;
    }
    model.pose.yaw -= (event.clientX - current.x) * 0.008;
    model.pose.pitch = Math.min(
      1.2,
      Math.max(-0.4, model.pose.pitch + (event.clientY - current.y) * 0.006)
    );
    drag.current = { id: current.id, x: event.clientX, y: event.clientY };
    setView(null);
    render(openness);
  };
  const endDrag = (event: PointerEvent<HTMLDivElement>) => {
    if (drag.current?.id === event.pointerId) drag.current = null;
  };

  return createPortal(
    <div
      ref={overlayRef}
      className={styles.overlay}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        className={styles.dialog}
        role="dialog"
        aria-modal="true"
        aria-label={t('foldedCard.navigationBar.preview')}
      >
        <div className={styles.header}>
          <h2 className={styles.title}>
            {t('foldedCard.navigationBar.preview')}
          </h2>
          <button
            ref={closeRef}
            type="button"
            className={styles.close}
            aria-label={t('foldedCard.preview.close')}
            onClick={onClose}
          >
            ×
          </button>
        </div>
        <div
          ref={stageRef}
          className={styles.stage}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
        >
          {status !== 'ready' && (
            <p className={styles.status}>
              {t(
                status === 'failed'
                  ? 'foldedCard.preview.failed'
                  : 'foldedCard.preview.building'
              )}
            </p>
          )}
        </div>
        {status !== 'failed' && (
          <div className={styles.controls}>
            <div className={styles.views}>
              {status === 'ready' &&
                (Object.keys(VIEWS) as View[]).map((key) => (
                  <button
                    key={key}
                    type="button"
                    className={styles.view}
                    aria-pressed={key === view}
                    onClick={() => show(key)}
                  >
                    {t(VIEW_LABELS[key])}
                  </button>
                ))}
            </div>
            <label className={styles.open}>
              {t('foldedCard.preview.open')}
              <input
                className={styles.slider}
                type="range"
                min="0"
                max="1"
                step="0.01"
                value={openness}
                aria-label={t('foldedCard.preview.open')}
                onChange={(event) => {
                  const next = Number(event.target.value);
                  setOpenness(next);
                  render(next);
                }}
              />
            </label>
          </div>
        )}
      </div>
    </div>,
    document.body
  );
}
