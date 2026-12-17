/**
 * Dock Configuration - The color and photo libraries, and a Text button
 *
 * @see https://img.ly/docs/cesdk/js/user-interface/customization/dock-cb916c/
 */

import type CreativeEditorSDK from '@cesdk/cesdk-js';

import { COLOR_SCHEMES_SOURCE_ID } from '../../plugins/color-schemes';

const ADD_TEXT_COMPONENT = 'folded-card.addText.dock';

// The variables the template texts bind to.
const TEXT_COLOR_VARIABLE = 'Color/Text';
const TEXT_TYPEFACE_VARIABLE = 'Text/Primary';

/** In points, the font size unit of the templates. */
const TEXT_FONT_SIZE = 12;

/** The share of the panel width a new text takes. */
const TEXT_WIDTH_SHARE = 0.8;

/**
 * Configure the dock of the card editor: the color schemes of the card on
 * the canvas, photos, and a button that adds a text to the selected panel.
 * The spacers center the entries vertically.
 *
 * @param cesdk - The CreativeEditorSDK instance to configure
 */
export function setupDock(cesdk: CreativeEditorSDK): void {
  cesdk.features.configure({
    'ly.img.dock': { hideLabels: false, iconSize: 'normal' }
  });

  cesdk.ui.registerComponent(ADD_TEXT_COMPONENT, ({ builder, engine }) => {
    builder.Button(ADD_TEXT_COMPONENT, {
      label: 'foldedCard.dock.text.label',
      icon: '@imgly/Text',
      // Disabled while the replace panel is open, as the library entries are.
      isDisabled:
        cesdk.panels.getState('ly.img.panel.replace').status !== 'closed',
      // The text takes the card's text color and main typeface from the
      // template variables, so a color scheme and a typeface change reach it.
      onClick: () => {
        // The panel of the selected block, else the last panel of the sheet in
        // view, which is the cover on the outside sheet.
        const [selected] = engine.block.findAllSelected();
        const sheet = engine.scene.getCurrentPage();
        const panel =
          (selected != null
            ? engine.block.getOwningPageSlice(selected)
            : null) ??
          (sheet != null ? engine.block.getPageSlices(sheet).at(-1) : null);
        const parent = panel != null ? engine.block.getParent(panel) : null;
        if (panel == null || parent == null) return;

        const text = engine.block.create('text');
        engine.block.appendChild(parent, text);
        engine.block.replaceText(
          text,
          cesdk.i18n.translate('foldedCard.dock.text.content')
        );
        engine.block.setTextFontSize(text, TEXT_FONT_SIZE);
        engine.block.setEnum(text, 'text/horizontalAlignment', 'Center');
        engine.block.setWidthMode(text, 'Absolute');
        engine.block.setHeightMode(text, 'Auto');
        const panelWidth = engine.block.getWidth(panel);
        const width = panelWidth * TEXT_WIDTH_SHARE;
        engine.block.setWidth(text, width);
        if (
          engine.variable.findAllOfType('Color').includes(TEXT_COLOR_VARIABLE)
        ) {
          engine.block.setVariableBinding(
            text,
            'fill/solid/color',
            TEXT_COLOR_VARIABLE
          );
        }
        if (
          engine.variable
            .findAllOfType('Typeface')
            .includes(TEXT_TYPEFACE_VARIABLE)
        ) {
          engine.block.setVariableBinding(
            text,
            'text/typeface',
            TEXT_TYPEFACE_VARIABLE
          );
        }

        // The height follows the text, so it is known only after the layout.
        const height = engine.block.getFrameHeight(text);
        engine.block.setPositionX(
          text,
          engine.block.getPositionX(panel) + (panelWidth - width) / 2
        );
        engine.block.setPositionY(
          text,
          engine.block.getPositionY(panel) +
            (engine.block.getHeight(panel) - height) / 2
        );
        engine.block.select(text);
        engine.editor.addUndoStep();
      }
    });
  });

  cesdk.ui.setComponentOrder({ in: 'ly.img.dock' }, [
    'ly.img.spacer',
    {
      id: 'ly.img.assetLibrary.dock',
      key: COLOR_SCHEMES_SOURCE_ID,
      icon: '@imgly/ColorFill',
      label: `libraries.${COLOR_SCHEMES_SOURCE_ID}.label`,
      entries: [COLOR_SCHEMES_SOURCE_ID]
    },
    {
      id: 'ly.img.assetLibrary.dock',
      key: 'folded-card.photos',
      icon: '@imgly/Image',
      label: 'foldedCard.dock.photos.label',
      // The photos users upload, in one grid.
      entries: ['ly.img.upload']
    },
    ADD_TEXT_COMPONENT,
    'ly.img.spacer'
  ]);
}
