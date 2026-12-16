/**
 * CE.SDK Folded Card Editor - Initialization Module
 *
 * Import and call `initFoldedCardEditor()` to configure a CE.SDK instance for
 * folded cards and open a card scene.
 *
 * @see https://img.ly/docs/cesdk/js/create-composition/folded-cards-452148/
 */

import type CreativeEditorSDK from '@cesdk/cesdk-js';
import {
  TypefaceAssetSource,
  UploadAssetSources
} from '@cesdk/cesdk-js/plugins';

import { FoldedCardEditorConfig } from './config/plugin';
import { ColorSchemesPlugin } from './plugins/color-schemes';

export { FoldedCardEditorConfig } from './config/plugin';
export { COLOR_SCHEMES_SOURCE_ID } from './plugins/color-schemes';

/** The card `initFoldedCardEditor` opens. */
export interface FoldedCardEditorOptions {
  /** A scene string, or the URL of a scene or archive file. */
  scene: string;
  /** The value set of the color scheme, by default the card's own. */
  scheme?: string;
}

/**
 * Configures a CE.SDK instance for folded cards and opens a card.
 *
 * @param cesdk - The instance to configure
 * @param options - The card to open, and its color scheme
 */
export async function initFoldedCardEditor(
  cesdk: CreativeEditorSDK,
  { scene, scheme }: FoldedCardEditorOptions
): Promise<void> {
  await cesdk.addPlugin(new FoldedCardEditorConfig());

  await Promise.all([
    // Typefaces for the font picker
    cesdk.addPlugin(new TypefaceAssetSource()),
    // Photos users upload, for the Photos library
    cesdk.addPlugin(
      new UploadAssetSources({ include: ['ly.img.image.upload'] })
    ),
    // The color schemes of the card on the canvas
    cesdk.addPlugin(new ColorSchemesPlugin())
  ]);

  await cesdk.load(scene);
  if (scheme != null) cesdk.engine.variable.setActiveValueSet(scheme);
}
