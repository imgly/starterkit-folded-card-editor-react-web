/**
 * CE.SDK Folded Card Editor Starterkit - React Entry Point
 *
 * Users pick a folded card and its color scheme on the start screen, change
 * its text and photos, and download a print-ready PDF with bleed, crop and
 * fold marks.
 *
 * @see https://img.ly/docs/cesdk/js/get-started/overview-e18f40/
 */

import type { Configuration } from '@cesdk/cesdk-js';
import { createRoot } from 'react-dom/client';

import App from './app/App';


const config: Configuration = {
  userId: 'starterkit-folded-card-editor-user',
};

const container = document.getElementById('root');
if (!container) {
  throw new Error('Root container not found');
}

createRoot(container).render(<App config={config} />);
