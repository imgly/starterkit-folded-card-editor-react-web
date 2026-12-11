/**
 * CE.SDK Folded Card Editor - Demo Cards
 *
 * The cards the demo offers, on the start screen and in a Cards library in the
 * editor's dock. Picking one in the library replaces the card on the canvas.
 *
 * @see https://img.ly/docs/cesdk/js/import-media/asset-library/customize-c9a4de/
 */

import type { EditorPlugin, EditorPluginContext } from '@cesdk/cesdk-js';

import { DEMO_ASSETS_BASE_URL } from '../imgly/demo-assets';

export const CARD_TEMPLATES_SOURCE_ID = 'folded-card.templates';

/**
 * A card users can start from: a scene archive with an outside and an inside
 * sheet, one page slice per panel, color variables and a value set per color
 * scheme.
 */
export interface CardTemplate {
  id: string;
  label: string;
  /** The folded size, as a print shop names it. */
  format: string;
  /** The URL of the scene archive. */
  archiveURL: string;
  /** The URL of a thumbnail of the outside sheet. */
  thumbnailURL: string;
}

/** A demo card, with its archive and thumbnail on the demo assets server. */
function demoCard(id: string, label: string, format: string): CardTemplate {
  return {
    id,
    label,
    format,
    archiveURL: `${DEMO_ASSETS_BASE_URL}/templates/${id}.imgly`,
    thumbnailURL: `${DEMO_ASSETS_BASE_URL}/templates/${id}.jpg`
  };
}

/**
 * The cards the editor offers by default. The archives are served from
 * `DEMO_ASSETS_BASE_URL`. Replace them with
 * archives you save from the editor, and keep the color variables to offer
 * color schemes.
 */
export const CARD_TEMPLATES: [CardTemplate, ...CardTemplate[]] = [
  demoCard('christmas', 'Christmas', 'A6 · 105 × 148 mm'),
  demoCard('wedding', 'Wedding Invitation', 'DL tri-fold · A4'),
  demoCard('birthday', 'Birthday', '5 × 7 in'),
  demoCard('thank-you', 'Thank You', '150 × 150 mm'),
  demoCard('thinking-of-you', 'Thinking of You', 'A6 top fold · 148 × 105 mm'),
  demoCard('anniversary', 'Anniversary', 'A6 · 105 × 148 mm'),
  demoCard('new-baby', 'New Baby', '150 × 150 mm'),
  demoCard('graduation', 'Graduation', '5 × 7 in'),
  demoCard('easter', 'Easter', 'A6 top fold · 148 × 105 mm'),
  demoCard('dinner-party', 'Dinner Party', 'DL tri-fold · A4')
];

export class CardTemplatesPlugin implements EditorPlugin {
  name = 'folded-card-templates';

  version = '1.0.0';

  private templates: CardTemplate[];

  constructor(templates: CardTemplate[]) {
    this.templates = templates;
  }

  async initialize({ cesdk, engine }: EditorPluginContext): Promise<void> {
    if (cesdk == null) {
      throw new Error('The card templates library needs the editor.');
    }

    engine.asset.addLocalSource(
      CARD_TEMPLATES_SOURCE_ID,
      undefined,
      async (asset) => {
        const template = this.templates.find(({ id }) => id === asset.id);
        if (template == null) {
          throw new Error(`The card template "${asset.id}" does not exist.`);
        }
        await cesdk.load(template.archiveURL);
        return undefined;
      }
    );
    for (const template of this.templates) {
      engine.asset.addAssetToSource(CARD_TEMPLATES_SOURCE_ID, {
        id: template.id,
        label: { en: template.label },
        // Search finds a card by its format too, such as "A6" or "tri-fold".
        tags: { en: [template.format] },
        meta: { thumbUri: template.thumbnailURL }
      });
    }

    cesdk.ui.addAssetLibraryEntry({
      id: CARD_TEMPLATES_SOURCE_ID,
      sourceIds: [CARD_TEMPLATES_SOURCE_ID],
      // Two columns of cards, each with its name inside the card.
      gridColumns: 2,
      gridItemHeight: 'auto',
      gridBackgroundType: 'contain',
      previewBackgroundType: 'contain',
      cardLabel: (asset) => asset.label,
      cardLabelPosition: () => 'inside',
      cardLabelTruncateLines: () => 'single'
    });

    // The first entry of the dock, after the spacer that centers the entries.
    cesdk.ui.insertOrderComponent(
      { in: 'ly.img.dock', after: 'ly.img.spacer' },
      {
        id: 'ly.img.assetLibrary.dock',
        key: CARD_TEMPLATES_SOURCE_ID,
        icon: '@imgly/Template',
        label: `libraries.${CARD_TEMPLATES_SOURCE_ID}.label`,
        entries: [CARD_TEMPLATES_SOURCE_ID]
      }
    );
    cesdk.i18n.setTranslations({
      en: { [`libraries.${CARD_TEMPLATES_SOURCE_ID}.label`]: 'Cards' },
      de: { [`libraries.${CARD_TEMPLATES_SOURCE_ID}.label`]: 'Karten' }
    });
  }
}
