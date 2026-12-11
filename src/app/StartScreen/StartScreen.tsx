/**
 * CE.SDK Folded Card Editor - Start Screen
 *
 * The kit opens on a grid of the card templates. Each card shows 3D previews
 * rendered with CE.SDK: the card standing folded first, and on hover the bars
 * and the pointer step through its other views. The dots below, each a
 * scheme's main color, pick a color scheme, which the editor opens the card
 * in. The Cards library in the dock still switches the card later.
 */

import { useEffect, useState, type PointerEvent } from 'react';

import type { CardTemplate } from '../card-templates';
import {
  previewsURL,
  templatePreviewURL,
  type CardPreviews,
  type PreviewScheme,
  type PreviewView
} from './previews';

import styles from './StartScreen.module.css';

/** The card and color scheme the user starts with. */
export interface StartChoice {
  template: CardTemplate;
  /** The value set of the color scheme, or none for the template's own. */
  scheme?: string;
}

const VIEW_LABELS: Record<PreviewView, string> = {
  folded: 'Folded',
  front: 'Front',
  lying: 'Lying',
  standing: 'Standing',
  detail: 'Detail'
};

/**
 * The main color of a scheme, as the card applies it: its accent, or its paper
 * when the paper is dark and the accent only highlights it.
 */
function mainColor({ paper, accent }: PreviewScheme): string {
  const [r = 0, g = 0, b = 0] = [1, 3, 5].map((i) =>
    parseInt(paper.slice(i, i + 2), 16)
  );
  const darkPaper = 0.2126 * r + 0.7152 * g + 0.0722 * b < 128;
  return darkPaper ? paper : accent;
}

interface StartScreenProps {
  templates: CardTemplate[];
  /** Called with the card and scheme once the user starts designing. */
  onStart: (choice: StartChoice) => void;
}

/**
 * Shows the card templates in a grid. The first card starts selected, each
 * card in its first scheme. Without its previews the screen opens the first
 * card at once.
 */
export function StartScreen({ templates, onStart }: StartScreenProps) {
  const [previews, setPreviews] = useState<CardPreviews | null>(null);
  const [selected, setSelected] = useState(templates[0]);
  const [schemes, setSchemes] = useState<Record<string, number>>({});

  useEffect(() => {
    let cancelled = false;
    fetch(previewsURL())
      .then((response) => {
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        return response.json() as Promise<CardPreviews>;
      })
      .then((loaded) => {
        if (!cancelled) setPreviews(loaded);
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        // The Cards library in the dock still switches the card.
        console.error('The card previews did not load:', error);
        const [first] = templates;
        if (first != null) onStart({ template: first });
      });
    return () => {
      cancelled = true;
    };
  }, [templates, onStart]);

  if (previews == null || selected == null) return null;

  const start = () => {
    const scheme = schemes[selected.id] ?? 0;
    onStart({
      template: selected,
      scheme: previews.cards[selected.id]?.schemes[scheme]?.id
    });
  };

  return (
    <div className={styles.screen}>
      <div className={styles.content}>
        <div className={styles.panel}>
          <h1 className={styles.title}>Choose a Card</h1>
          <div className={styles.grid}>
            {templates.map((template) => (
              <CardTile
                key={template.id}
                template={template}
                previews={previews}
                scheme={schemes[template.id] ?? 0}
                isSelected={template === selected}
                onSelect={() => setSelected(template)}
                onScheme={(index) => {
                  setSchemes((current) => ({
                    ...current,
                    [template.id]: index
                  }));
                  setSelected(template);
                }}
              />
            ))}
          </div>
        </div>
        <button type="button" className={styles.start} onClick={start}>
          Start designing
        </button>
      </div>
    </div>
  );
}

interface CardTileProps {
  template: CardTemplate;
  previews: CardPreviews;
  scheme: number;
  isSelected: boolean;
  onSelect: () => void;
  onScheme: (index: number) => void;
}

function CardTile({
  template,
  previews,
  scheme,
  isSelected,
  onSelect,
  onScheme
}: CardTileProps) {
  const { views } = previews;
  const [firstView = 'folded'] = views;
  const [view, setView] = useState<PreviewView>(firstView);
  const cardSchemes = previews.cards[template.id]?.schemes ?? [];

  // The pointer's place across the picture picks the view, as the bars split it.
  const followPointer = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType !== 'mouse') return;
    const box = event.currentTarget.getBoundingClientRect();
    const index = Math.min(
      views.length - 1,
      Math.max(
        0,
        Math.floor(((event.clientX - box.x) / box.width) * views.length)
      )
    );
    setView(views[index] ?? firstView);
  };
  const preloadViews = () => {
    for (const v of views) {
      new Image().src = templatePreviewURL(template, scheme, v);
    }
  };

  return (
    <article
      className={styles.card}
      aria-label={template.label}
      data-selected={isSelected ? '' : undefined}
    >
      <div
        className={styles.picture}
        onClick={(event) => {
          if (!(event.target as Element).closest('button')) onSelect();
        }}
        onPointerMove={followPointer}
        onPointerEnter={preloadViews}
        onPointerLeave={(event) => {
          if (event.pointerType === 'mouse') setView(firstView);
        }}
      >
        <img
          className={styles.image}
          src={templatePreviewURL(template, scheme, view)}
          alt=""
          decoding="async"
        />
        <div className={styles.bars}>
          {views.map((v) => (
            <button
              key={v}
              type="button"
              className={styles.bar}
              aria-label={VIEW_LABELS[v]}
              aria-pressed={v === view}
              onClick={() => {
                setView(v);
                onSelect();
              }}
              onFocus={() => setView(v)}
            />
          ))}
        </div>
      </div>
      <div className={styles.row}>
        <button
          type="button"
          className={styles.name}
          title={template.label}
          aria-pressed={isSelected}
          onClick={onSelect}
        >
          {template.label}
        </button>
        <div className={styles.schemes}>
          {cardSchemes.map((cardScheme, index) => (
            <button
              key={cardScheme.id}
              type="button"
              className={styles.scheme}
              title={cardScheme.name}
              aria-label={`Color: ${cardScheme.name}`}
              aria-pressed={index === scheme}
              onClick={() => onScheme(index)}
            >
              <i style={{ background: mainColor(cardScheme) }} />
            </button>
          ))}
        </div>
      </div>
      <div className={styles.details}>
        {[template.format, cardSchemes[scheme]?.name]
          .filter(Boolean)
          .join(' · ')}
      </div>
    </article>
  );
}
