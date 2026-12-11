/**
 * CE.SDK Folded Card Editor - Main Application Component
 *
 * Shows the start screen first. The editor opens once the user picks a card
 * and its color scheme there. The Preview button in the editor's top bar opens
 * the 3D preview of the card.
 */

import { useCallback, useRef, useState } from 'react';
import CreativeEditor from '@cesdk/cesdk-js/react';
import type CreativeEditorSDK from '@cesdk/cesdk-js';
import type { Configuration } from '@cesdk/cesdk-js';

import { initFoldedCardEditor } from '../imgly';
import { CARD_TEMPLATES, CardTemplatesPlugin } from './card-templates';
import { CardPreview } from './CardPreview/CardPreview';
import { StartScreen, type StartChoice } from './StartScreen/StartScreen';


interface AppProps {
  config: Configuration;
}

/** The labels of the 3D preview, which the app adds to the editor. */
const PREVIEW_TRANSLATIONS = {
  en: {
    'foldedCard.navigationBar.preview': 'Preview',
    'foldedCard.preview.close': 'Close',
    'foldedCard.preview.building': 'Building the card…',
    'foldedCard.preview.failed': 'The preview could not be built.',
    'foldedCard.preview.open': 'Open'
  },
  de: {
    'foldedCard.navigationBar.preview': 'Vorschau',
    'foldedCard.preview.close': 'Schließen',
    'foldedCard.preview.building': 'Die Karte wird erstellt …',
    'foldedCard.preview.failed': 'Die Vorschau konnte nicht erstellt werden.',
    'foldedCard.preview.open': 'Öffnen'
  }
};

export default function App({ config }: AppProps) {
  const [choice, setChoice] = useState<StartChoice | null>(null);
  const [previewOpen, setPreviewOpen] = useState(false);
  const editor = useRef<CreativeEditorSDK | null>(null);
  const closePreview = useCallback(() => setPreviewOpen(false), []);

  const init = useCallback(
    async (cesdk: CreativeEditorSDK) => {
      if (choice == null) return;
      try {
        await initFoldedCardEditor(cesdk, {
          scene: choice.template.archiveURL,
          scheme: choice.scheme
        });
        await cesdk.addPlugin(new CardTemplatesPlugin(CARD_TEMPLATES));
        editor.current = cesdk;
        cesdk.i18n.setTranslations(PREVIEW_TRANSLATIONS);
        cesdk.actions.register('previewCard', () => setPreviewOpen(true));
        // A second spacer keeps the Preview button in the middle of the bar.
        cesdk.ui.insertOrderComponent(
          { in: 'ly.img.navigation.bar', after: 'ly.img.spacer' },
          [
            {
              id: 'ly.img.action.navigationBar',
              key: 'folded-card-preview',
              label: 'foldedCard.navigationBar.preview',
              icon: '@imgly/EyeOpen',
              variant: 'regular',
              onClick: () => cesdk.actions.run('previewCard')
            },
            'ly.img.spacer'
          ]
        );
      } catch (error) {
        console.error('Failed to initialize CE.SDK:', error);
      }
    },
    [choice]
  );

  if (choice == null) {
    return <StartScreen templates={CARD_TEMPLATES} onStart={setChoice} />;
  }

  return (
    <div id="cesdk_container">
      <CreativeEditor config={config} init={init} />
      {previewOpen && editor.current != null && (
        <CardPreview
          cesdk={editor.current}
          config={config}
          onClose={closePreview}
        />
      )}
    </div>
  );
}
