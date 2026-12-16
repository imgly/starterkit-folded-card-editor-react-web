/**
 * CE.SDK Folded Card Editor - Color Schemes Library
 *
 * Offers the color schemes of the card on the canvas in an asset library.
 * A template binds its paper, text and accent colors to color variables, and
 * holds one value set per scheme. Picking a scheme activates its value set,
 * so every bound color changes at once. The editor configuration registers
 * an action that also recolors the selected text, and the library runs it.
 *
 * @see https://img.ly/docs/cesdk/js/create-templates/add-dynamic-content/variable-bindings-faa12f/
 */

import type { EditorPlugin, EditorPluginContext } from '@cesdk/cesdk-js';
import type CreativeEngine from '@cesdk/engine';
import type { Color } from '@cesdk/engine';

export const COLOR_SCHEMES_SOURCE_ID = 'folded-card.color-schemes';

/**
 * The action the library runs to activate a scheme, when the editor registers
 * one. Without it, the library activates the value set itself.
 */
export const ACTIVATE_COLOR_SCHEME_ACTION = 'foldedCard.activateColorScheme';

/** Side of a swatch, in SVG units. The library shows it in a square tile. */
const SWATCH_SIZE = 40;

function cssColor(color: Color): string {
  // Only RGB colors have a screen value. A CMYK or spot color shows as gray.
  if (!('r' in color)) return 'rgb(204,204,204)';
  const channel = (value: number) => Math.round(value * 255);
  return `rgb(${channel(color.r)},${channel(color.g)},${channel(color.b)})`;
}

/** A square SVG image with one vertical stripe per color, as a data URI. */
export function swatchURI(colors: Color[]): string {
  const stripe = SWATCH_SIZE / Math.max(colors.length, 1);
  const stripes = colors
    .map(
      (color, index) =>
        `<rect x="${index * stripe}" width="${stripe}" height="${SWATCH_SIZE}" fill="${cssColor(color)}"/>`
    )
    .join('');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${SWATCH_SIZE} ${SWATCH_SIZE}">${stripes}</svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

/** The colors a value set gives the card, in the order of the variables. */
function schemeColors(engine: CreativeEngine, set: string): Color[] {
  return engine.variable
    .findAllOfType('Color')
    .map((key) => engine.variable.getColor(key, { target: { valueSet: set } }));
}

export class ColorSchemesPlugin implements EditorPlugin {
  name = 'folded-card-color-schemes';

  version = '1.0.0';

  async initialize({ cesdk, engine }: EditorPluginContext): Promise<void> {
    if (cesdk == null) {
      throw new Error('The color schemes library needs the editor.');
    }

    engine.asset.addSource({
      id: COLOR_SCHEMES_SOURCE_ID,
      findAssets: async () => {
        const active = engine.variable.getActiveValueSet();
        const assets = engine.variable.findAllValueSets().map((set) => ({
          id: set,
          label: engine.variable.getValueSetName(set),
          active: set === active,
          meta: { thumbUri: swatchURI(schemeColors(engine, set)) }
        }));
        return { assets, total: assets.length, currentPage: 0 };
      },
      applyAsset: async (asset) => {
        const activate = cesdk.actions.get(ACTIVATE_COLOR_SCHEME_ACTION);
        if (activate != null) activate(asset.id);
        else engine.variable.setActiveValueSet(asset.id);
        engine.editor.addUndoStep();
        engine.asset.assetSourceContentsChanged(COLOR_SCHEMES_SOURCE_ID);
        return undefined;
      }
    });

    // Each card has its own schemes.
    engine.scene.onActiveChanged(() => {
      engine.asset.assetSourceContentsChanged(COLOR_SCHEMES_SOURCE_ID);
    });

    cesdk.ui.addAssetLibraryEntry({
      id: COLOR_SCHEMES_SOURCE_ID,
      sourceIds: [COLOR_SCHEMES_SOURCE_ID],
      gridColumns: 3,
      gridItemHeight: 'square',
      gridBackgroundType: 'cover',
      previewBackgroundType: 'cover'
    });
  }
}
