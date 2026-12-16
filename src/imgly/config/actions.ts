/**
 * Actions Configuration - What the editor's buttons and shortcuts run
 *
 * @see https://img.ly/docs/cesdk/js/actions-6ch24x/
 */

import type CreativeEditorSDK from '@cesdk/cesdk-js';

/**
 * Register the actions of the card editor.
 *
 * @param cesdk - The CreativeEditorSDK instance to configure
 */
export function setupActions(cesdk: CreativeEditorSDK): void {
  // Every export of the card is the print PDF: one page per printed side,
  // with the bleed, crop marks and fold marks.
  cesdk.actions.register('exportDesign', async () => {
    const scene = cesdk.engine.scene.get();
    if (scene == null) {
      throw new Error('There is no card to export.');
    }
    const pdf = await cesdk.engine.block.export(scene, {
      mimeType: 'application/pdf',
      exportPdfWithCropMarks: true,
      exportPdfWithFoldMarks: true,
      // The marks start at the edge of the 3 mm bleed, in design units.
      printMarkOffset: 3
    });
    await cesdk.utils.downloadFile(pdf, 'application/pdf');
  });

  cesdk.actions.register('exportScene', async ({ format = 'scene' }) => {
    await cesdk.utils.downloadFile(
      format === 'archive'
        ? await cesdk.engine.scene.saveToArchive()
        : await cesdk.engine.scene.saveToString(),
      format === 'archive' ? 'application/zip' : 'text/plain;charset=UTF-8'
    );
  });

  // Photos users upload stay in the browser. The upload renders its thumbnail
  // with the engine, which an unlicensed editor covers with a watermark, so a
  // photo shows itself in the library instead.
  cesdk.actions.register('uploadFile', async (file, _onProgress, context) => {
    const asset = await cesdk.utils.localUpload(file, context);
    if (!file.type.startsWith('image/')) return asset;
    const photoURL = URL.createObjectURL(file);
    return {
      ...asset,
      meta: { ...asset.meta, thumbUri: photoURL, previewUri: photoURL }
    };
  });
}
