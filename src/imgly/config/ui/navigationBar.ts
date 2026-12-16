/**
 * Navigation Bar Configuration - The top bar
 *
 * @see https://img.ly/docs/cesdk/js/user-interface/customization/navigation-bar-4e5d39/
 */

import type CreativeEditorSDK from '@cesdk/cesdk-js';

/**
 * Configure the navigation bar of the card editor: undo and redo, then zoom
 * and the download of the print PDF.
 *
 * @param cesdk - The CreativeEditorSDK instance to configure
 */
export function setupNavigationBar(cesdk: CreativeEditorSDK): void {
  cesdk.ui.setComponentOrder({ in: 'ly.img.navigation.bar' }, [
    'ly.img.undoRedo.navigationBar',
    'ly.img.spacer',
    'ly.img.zoom.navigationBar',
    {
      id: 'ly.img.action.navigationBar',
      key: 'folded-card-download',
      label: 'foldedCard.navigationBar.download',
      icon: '@imgly/Download',
      color: 'accent',
      onClick: async () => {
        try {
          await cesdk.actions.run('exportDesign', {
            mimeType: 'application/pdf'
          });
        } catch (error) {
          console.error('Exporting the card failed:', error);
          cesdk.ui.showNotification({
            type: 'error',
            message: 'foldedCard.export.failed'
          });
        }
      }
    }
  ]);
}
