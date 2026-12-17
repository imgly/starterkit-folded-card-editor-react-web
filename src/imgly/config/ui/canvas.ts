/**
 * Canvas Configuration - The sheet switch and the menu next to a selected block
 *
 * @see https://img.ly/docs/cesdk/js/user-interface/customization/canvas-menu-0d2b5b/
 */

import type CreativeEditorSDK from '@cesdk/cesdk-js';

const SHEETS_COMPONENT = 'folded-card.sheets.canvasBar';

/** The labels of the sheets, in the order of the pages. */
const SHEET_LABELS = ['foldedCard.sheet.outside', 'foldedCard.sheet.inside'];

/**
 * Configure the canvas of the card editor. Two buttons below the canvas switch
 * between the outside and the inside sheet. The canvas menu replaces a photo,
 * edits a text, and duplicates or deletes a block where its scopes allow.
 *
 * @param cesdk - The CreativeEditorSDK instance to configure
 */
export function setupCanvas(cesdk: CreativeEditorSDK): void {
  // A card opens on its outside sheet, also when another card replaces it.
  cesdk.engine.scene.onActiveChanged(() => {
    const [outside] = cesdk.engine.scene.getPages();
    if (outside == null) return;
    cesdk.engine.scene.setCurrentPages([outside]);
    void cesdk.actions.run('zoom.toPage', { page: 0, padding: 40 });
  });

  cesdk.ui.registerComponent(SHEETS_COMPONENT, ({ builder, engine }) => {
    const sheets = engine.scene.getPages();
    const current = engine.scene.getCurrentPage();
    // A ButtonGroup of `isActive` buttons is CE.SDK's segmented control.
    builder.ButtonGroup(SHEETS_COMPONENT, {
      children: () => {
        sheets.forEach((sheet, index) => {
          builder.Button(`${SHEETS_COMPONENT}.${index}`, {
            label: SHEET_LABELS[index] ?? engine.block.getName(sheet),
            isActive: sheet === current,
            onClick: () => {
              engine.scene.setCurrentPages([sheet]);
              void cesdk.actions.run('zoom.toPage', {
                page: index,
                padding: 40
              });
            }
          });
        });
      }
    });
  });

  cesdk.ui.setComponentOrder({ in: 'ly.img.canvas.bar', at: 'bottom' }, [
    'ly.img.spacer',
    SHEETS_COMPONENT,
    'ly.img.spacer'
  ]);

  cesdk.ui.setComponentOrder(
    { in: 'ly.img.canvas.menu', when: { editMode: 'Transform' } },
    [
      'ly.img.replace.canvasMenu',
      'ly.img.text.edit.canvasMenu',
      'ly.img.separator',
      // Each block's scopes decide: the template texts allow both.
      'ly.img.duplicate.canvasMenu',
      'ly.img.delete.canvasMenu'
    ]
  );

  cesdk.ui.setComponentOrder(
    { in: 'ly.img.canvas.menu', when: { editMode: 'Text' } },
    ['ly.img.text.bold.canvasMenu', 'ly.img.text.italic.canvasMenu']
  );
}
