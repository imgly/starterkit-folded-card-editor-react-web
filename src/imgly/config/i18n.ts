/**
 * Internationalization Configuration - Labels of the card editor
 *
 * @see https://img.ly/docs/cesdk/js/user-interface/localization-508e20/
 */

import type CreativeEditorSDK from '@cesdk/cesdk-js';

import { COLOR_SCHEMES_SOURCE_ID } from '../plugins/color-schemes';

/**
 * Configure the labels of the card editor.
 *
 * @param cesdk - The CreativeEditorSDK instance to configure
 */
export function setupTranslations(cesdk: CreativeEditorSDK): void {
  cesdk.i18n.setTranslations({
    en: {
      [`libraries.${COLOR_SCHEMES_SOURCE_ID}.label`]: 'Colors',
      'foldedCard.dock.photos.label': 'Photos',
      'foldedCard.dock.text.label': 'Add text',
      'foldedCard.dock.text.content': 'Your text',
      'foldedCard.sheet.outside': 'Outside',
      'foldedCard.sheet.inside': 'Inside',
      'foldedCard.navigationBar.download': 'Download PDF',
      'foldedCard.export.failed': 'The PDF could not be created.'
    },
    de: {
      [`libraries.${COLOR_SCHEMES_SOURCE_ID}.label`]: 'Farben',
      'foldedCard.dock.photos.label': 'Fotos',
      'foldedCard.dock.text.label': 'Text hinzufügen',
      'foldedCard.dock.text.content': 'Ihr Text',
      'foldedCard.sheet.outside': 'Außen',
      'foldedCard.sheet.inside': 'Innen',
      'foldedCard.navigationBar.download': 'PDF herunterladen',
      'foldedCard.export.failed': 'Das PDF konnte nicht erstellt werden.'
    }
  });
}
