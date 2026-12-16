/**
 * Engine Settings - How the canvas behaves
 *
 * Only the settings that differ from the engine defaults.
 *
 * @see https://img.ly/docs/cesdk/js/settings-970c98/
 */

import type CreativeEditorSDK from '@cesdk/cesdk-js';
import type { CreativeEngine, RGBAColor, Scope } from '@cesdk/cesdk-js';

const TRANSPARENT = { r: 0, g: 0, b: 0, a: 0 };

/**
 * The scopes that each template block decides for itself. The editor denies
 * every other scope for all blocks. A duplicate or a new photo starts with
 * every scope on, so the editor also limits them.
 */
const TEMPLATE_SCOPES: Scope[] = [
  'editor/select',
  'text/edit',
  'text/character',
  'fill/change',
  'layer/crop',
  'layer/move',
  'layer/resize',
  'lifecycle/duplicate',
  'lifecycle/destroy'
];

const rgb = (r: number, g: number, b: number): RGBAColor => ({
  r: r / 255,
  g: g / 255,
  b: b / 255,
  a: 1
});

/**
 * The canvas color of each built-in theme, its `--ubq-canvas` token. The
 * engine clears the canvas to transparent and the editor paints this color
 * behind it. A custom theme with its own canvas color needs an entry here.
 */
const LIGHT_CANVAS = rgb(247, 247, 248); // hsl(240 8% 97%)
const CANVAS_COLORS: Record<string, RGBAColor> = {
  light: LIGHT_CANVAS,
  dark: rgb(21, 26, 30), // hsl(207 18% 10%)
  'light-high-contrast': rgb(252, 252, 253), // hsl(240 20% 99%)
  'dark-high-contrast': rgb(8, 10, 13) // hsl(210 25% 4%)
};

/**
 * Configure the engine settings of the card editor.
 *
 * @param engine - The CreativeEngine instance to configure
 */
export function setupSettings(engine: CreativeEngine): void {
  engine.editor.setRole('Adopter');
  for (const scope of engine.editor.findAllScopes()) {
    engine.editor.setGlobalScope(
      scope,
      TEMPLATE_SCOPES.includes(scope) ? 'Defer' : 'Deny'
    );
  }
  // The templates lock their pages, so adding a photo from the
  // dock needs this scope for the whole editor.
  engine.editor.setGlobalScope('editor/add', 'Allow');

  // The bleed has no frame; `fillBleedWithCanvas` paints over it.
  engine.editor.setSetting('page/marginFrameColor', TRANSPARENT);

  // A double click on a photo opens crop mode, to move the photo in its frame.
  engine.editor.setSetting('doubleClickToCropEnabled', true);
  engine.editor.setSetting('controlGizmo/showCropHandles', true);
  engine.editor.setSetting('controlGizmo/showCropScaleHandles', true);

  // Each panel shows its own name above it, such as "Cover" or "Inside
  // Left", so users know which part of the card they edit. The editor starts
  // with page titles off.
  engine.editor.setSetting('page/title/show', true);
  engine.editor.setSetting('page/title/showOnSinglePage', true);
  engine.editor.setSetting('page/title/showOnPageSlices', true);
  engine.editor.setSetting('page/title/showPageTitleTemplate', false);
  engine.editor.setSetting('page/title/appendPageName', true);

  // The folds between the panels.
  engine.editor.setSetting('page/pageSliceGuideColor', {
    r: 0.13,
    g: 0.45,
    b: 0.85,
    a: 0.9
  });

  // The canvas shows one sheet at a time; the canvas bar switches between them.
  engine.editor.setSetting('features/singlePageModeEnabled', true);

  // The template photos are placeholders. The editor draws a pattern and a
  // replace button on each until the user replaces its photo.
  engine.editor.setSetting('placeholderControls/showOverlay', true);
  engine.editor.setSetting('placeholderControls/showButton', true);

  engine.editor.setSetting('page/selectWhenNoBlocksSelected', false);
}

/**
 * Paints the bleed in the canvas color of the editor's theme, now and after
 * each theme change. The bleed stays on the page, so blocks can still reach
 * 3 mm past the card edge and the PDF prints it, but users see only the card.
 *
 * @param cesdk - The CreativeEditorSDK instance to configure
 */
export function fillBleedWithCanvas(cesdk: CreativeEditorSDK): void {
  const fill = () =>
    cesdk.engine.editor.setSetting(
      'page/marginFillColor',
      CANVAS_COLORS[cesdk.ui.getTheme()] ?? LIGHT_CANVAS
    );
  fill();
  // The editor marks its theme on this element for customers' CSS, see
  // https://img.ly/docs/cesdk/js/user-interface/appearance/theming-4b0938/
  const themed = document.querySelector('.ubq-public');
  if (themed != null) {
    new MutationObserver(fill).observe(themed, {
      attributeFilter: ['data-ubq-theme']
    });
  }
}
