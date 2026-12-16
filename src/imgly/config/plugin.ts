/**
 * Folded Card Editor Plugin - Editor configuration for adapting card templates
 *
 * Users pick a card, edit its texts and photos, and add a text or a photo. Each
 * block stays on its panel, and the template locks everything else, so every
 * card stays printable.
 *
 * @see https://img.ly/docs/cesdk/js/user-interface/customization/disable-or-enable-f058e2/
 * @see https://img.ly/docs/cesdk/js/configuration-2c1c3d/
 */

import type { EditorPlugin, EditorPluginContext } from '@cesdk/cesdk-js';
import CreativeEditorSDK from '@cesdk/cesdk-js';

import { setupAssetMiddleware } from '../asset-middleware';
import { setupTextVariables } from '../text-variables';
import { setupActions } from './actions';
import { setupFeatures } from './features';
import { setupTranslations } from './i18n';
import { setupKeyboardShortcuts } from './keyboard/keyboard';
import { fillBleedWithCanvas, setupSettings } from './settings';
import { setupUI } from './ui';

/**
 * The editor configuration of the folded card kit.
 *
 * @public
 */
export class FoldedCardEditorConfig implements EditorPlugin {
  name = 'cesdk-folded-card-editor';

  version = CreativeEditorSDK.version;

  async initialize({ cesdk, engine }: EditorPluginContext) {
    if (cesdk == null) return;

    // Start from a clean editor, so this configuration decides everything.
    cesdk.resetEditor();

    // The CE.SDK generation the calls below were written for. Pinned to a
    // literal at publish time, so upgrading CE.SDK in a copy of this kit
    // keeps the editor behaving as it did when the kit was taken.
    cesdk.setEditorCompatibilityVersion('1.89.0-rc.1');

    setupFeatures(cesdk);
    setupUI(cesdk);
    setupActions(cesdk);
    setupKeyboardShortcuts(cesdk);
    setupTranslations(cesdk);
    setupTextVariables(cesdk);
    setupAssetMiddleware(cesdk);
    setupSettings(engine);
    fillBleedWithCanvas(cesdk);

    // Re-applies deprecated configuration options (e.g. callbacks,
    // ui.elements.*, locale, i18n) that were cleared by resetEditor() above.
    // If you have already migrated to the respective API calls, you can
    // safely remove this line.
    // eslint-disable-next-line -- Intentional backward-compat shim for pre-migration user configurations. Remove once all deprecated configuration paths are dropped.
    cesdk.reapplyLegacyUserConfiguration();
  }
}
