/**
 * Panel Configuration - Where panels open
 *
 * @see https://img.ly/docs/cesdk/js/user-interface/ui-extensions/create-custom-panel-d87b83/
 */

import type CreativeEditorSDK from '@cesdk/cesdk-js';

/**
 * Configure the panel positions of the card editor.
 *
 * @param cesdk - The CreativeEditorSDK instance to configure
 */
export function setupPanels(cesdk: CreativeEditorSDK): void {
  // A library opens next to the dock and stays open while users browse it. On
  // a small screen it opens at the bottom.
  cesdk.panels.configure('ly.img.panel.assetLibrary', {
    slot: ({ layout }) =>
      layout === 'compact' ? 'ly.img.panels.bottom' : 'ly.img.panels.start',
    floating: false,
    pinned: true
  });
}
