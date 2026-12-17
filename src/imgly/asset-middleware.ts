/**
 * CE.SDK Folded Card Editor - Asset Application Middleware
 *
 * A photo from a library lands in the middle of the sheet, which is the fold
 * of a card with two panels. The templates hold each block on its panel only
 * while users drag it, so this middleware puts a new block on one panel.
 *
 * @see https://img.ly/docs/cesdk/js/create-composition/folded-cards-452148/
 */

import type CreativeEditorSDK from '@cesdk/cesdk-js';
import type CreativeEngine from '@cesdk/engine';
import type { DesignBlockId } from '@cesdk/engine';

/** The share of a panel a new photo takes at most, on each axis. */
const NEW_PHOTO_MAX_SHARE = 0.8;

/**
 * Moves a block that sticks out of its panel onto the middle of that panel. A
 * block belongs to the panel that holds its center. A photo also shrinks to
 * fit. A block that already fits, such as one dropped on a panel, stays where
 * it is.
 */
export function placeOnPanel(
  engine: CreativeEngine,
  block: DesignBlockId
): void {
  const panel = engine.block.getOwningPageSlice(block);
  if (panel == null) return;
  const panelX = engine.block.getPositionX(panel);
  const panelY = engine.block.getPositionY(panel);
  const panelWidth = engine.block.getWidth(panel);
  const panelHeight = engine.block.getHeight(panel);

  let width = engine.block.getWidth(block);
  let height = engine.block.getHeight(block);
  const x = engine.block.getPositionX(block);
  const y = engine.block.getPositionY(block);
  const fits =
    x >= panelX &&
    y >= panelY &&
    x + width <= panelX + panelWidth &&
    y + height <= panelY + panelHeight;
  if (fits) return;

  if (engine.block.getType(block) === '//ly.img.ubq/graphic') {
    const scale = Math.min(
      1,
      (panelWidth * NEW_PHOTO_MAX_SHARE) / width,
      (panelHeight * NEW_PHOTO_MAX_SHARE) / height
    );
    width *= scale;
    height *= scale;
    engine.block.setWidth(block, width, true);
    engine.block.setHeight(block, height, true);
  }
  engine.block.setPositionX(block, panelX + (panelWidth - width) / 2);
  engine.block.setPositionY(block, panelY + (panelHeight - height) / 2);
}

/**
 * Puts every block that users add from a library on one panel.
 *
 * @param cesdk - The CreativeEditorSDK instance to configure
 * @returns A function that removes the middleware
 */
export function setupAssetMiddleware(cesdk: CreativeEditorSDK): VoidFunction {
  const { engine } = cesdk;
  return engine.asset.registerApplyMiddleware(
    async (sourceId, asset, apply, context) => {
      const block = await apply(sourceId, asset, context);
      if (block != null && engine.block.isValid(block)) {
        placeOnPanel(engine, block);
      }
      return block;
    }
  );
}
