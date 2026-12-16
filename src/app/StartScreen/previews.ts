/**
 * CE.SDK Folded Card Editor - Start Screen Previews
 *
 * The 3D stills of the cards on the start screen, rendered with CE.SDK and
 * served from `DEMO_ASSETS_BASE_URL`, and the manifest that lists them.
 */

import type { CardTemplate } from '../card-templates';
import { DEMO_ASSETS_BASE_URL } from '../../imgly/demo-assets';

/** A view of a template's 3D previews, such as the card standing folded. */
export type PreviewView = 'folded' | 'front' | 'lying' | 'standing' | 'detail';

/** A color scheme of a template: its value set, and its paper and accent colors. */
export interface PreviewScheme {
  id: string;
  name: string;
  paper: string;
  accent: string;
}

/**
 * The 3D previews of the templates, rendered with CE.SDK: the views in the
 * order to show them, and each template's color schemes, whose index names its
 * stills.
 */
export interface CardPreviews {
  views: PreviewView[];
  cards: Record<string, { schemes: PreviewScheme[] }>;
}

/** The URL of the previews manifest. */
export function previewsURL(): string {
  return `${DEMO_ASSETS_BASE_URL}/templates/previews.json`;
}

/** The URL of a template's still in a color scheme, by its index, and a view. */
export function templatePreviewURL(
  template: CardTemplate,
  scheme: number,
  view: PreviewView
): string {
  return `${DEMO_ASSETS_BASE_URL}/templates/previews/${template.id}/${scheme}-${view}.webp`;
}
