/**
 * CE.SDK Folded Card Editor - Text Variables
 *
 * Each template binds the color and the typeface of its texts to variables: a
 * color scheme sets the colors, and the texts that share a typeface share a
 * font variable. A bound property refuses a direct change, so the color and
 * font pickers cannot change it. The kit releases the selected text from its
 * variables while it stays selected:
 * - A color the user picks stays on that text. A text that still has its
 *   variable's color is bound again when the selection moves on.
 * - A typeface the user picks goes into the font variable, so every text of
 *   that typeface follows. The text is bound again when the selection moves on.
 *
 * @see https://img.ly/docs/cesdk/js/create-templates/add-dynamic-content/variable-bindings-faa12f/
 */

import type CreativeEditorSDK from '@cesdk/cesdk-js';
import type CreativeEngine from '@cesdk/engine';
import type { Color, DesignBlockId } from '@cesdk/engine';

import { ACTIVATE_COLOR_SCHEME_ACTION } from './plugins/color-schemes';

/**
 * Runs a save, given as a function, with the selected text bound to its
 * variables. Run your own save of the scene through it.
 */
export const SAVE_WITH_TEXT_VARIABLES_ACTION =
  'foldedCard.saveWithTextVariables';

const COLOR_PROPERTY = 'fill/solid/color';
const TYPEFACE_PROPERTY = 'text/typeface';
const TEXT_TYPE = '//ly.img.ubq/text';

/** The selected text and the variables it was released from. */
interface Released {
  block: DesignBlockId;
  color: string | null;
  typeface: string | null;
}

function sameColor(a: Color, b: Color): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}

/**
 * The one color of all runs of a text, or null for a mixed text. The color
 * picker writes the runs, not the block fill.
 */
function textColor(engine: CreativeEngine, block: DesignBlockId): Color | null {
  const colors = engine.block.getTextColors(block);
  const [color] = colors;
  return colors.length === 1 && color != null ? color : null;
}

/** The color variable that holds the color of a text, if any. */
function variableOfColor(
  engine: CreativeEngine,
  block: DesignBlockId
): string | null {
  const color = textColor(engine, block);
  if (color == null) return null;
  return (
    engine.variable
      .findAllOfType('Color')
      .find((key) => sameColor(engine.variable.getColor(key), color)) ?? null
  );
}

/** The font variable that holds the typeface of a text, if any. */
function variableOfTypeface(
  engine: CreativeEngine,
  block: DesignBlockId
): string | null {
  const { name } = engine.block.getTypeface(block);
  return (
    engine.variable
      .findAllOfType('Typeface')
      .find((key) => engine.variable.getTypeface(key).name === name) ?? null
  );
}

/**
 * Lets users change the color and the typeface of a text whose variables the
 * template binds, and registers the action that activates a color scheme.
 *
 * @param cesdk - The CreativeEditorSDK instance to configure
 */
export function setupTextVariables(cesdk: CreativeEditorSDK): void {
  const { engine } = cesdk;
  let released: Released | null = null;

  const bindAgain = () => {
    if (released == null) return;
    const { block, color, typeface } = released;
    released = null;
    if (
      !engine.block.isValid(block) ||
      engine.block.getType(block) !== TEXT_TYPE
    ) {
      return;
    }
    // Compared with the variable, not with the color at the release, so an
    // undo that brings back an older scheme still binds the text.
    const current = textColor(engine, block);
    if (
      color != null &&
      engine.variable.findAllOfType('Color').includes(color) &&
      current != null &&
      sameColor(current, engine.variable.getColor(color))
    ) {
      engine.block.setVariableBinding(block, COLOR_PROPERTY, color);
    }
    // A font picked for part of the text stays: the binding would set the
    // typeface of the whole text.
    if (
      typeface != null &&
      engine.variable.findAllOfType('Typeface').includes(typeface)
    ) {
      const { name } = engine.variable.getTypeface(typeface);
      const runs = engine.block.getTypefaces(block);
      if (runs.every((run) => run.name === name)) {
        engine.block.setVariableBinding(block, TYPEFACE_PROPERTY, typeface);
      }
    }
  };

  const releaseSelectedText = () => {
    const selection = engine.block.findAllSelected();
    const [block] = selection;
    if (selection.length !== 1 || block == null) return;
    if (engine.block.getType(block) !== TEXT_TYPE) return;
    let color = engine.block.getVariableBinding(block, COLOR_PROPERTY);
    if (color != null && textColor(engine, block) == null) color = null;
    const typeface = engine.block.getVariableBinding(block, TYPEFACE_PROPERTY);
    if (color != null) {
      engine.block.removeVariableBinding(block, COLOR_PROPERTY);
    }
    if (typeface != null) {
      engine.block.removeVariableBinding(block, TYPEFACE_PROPERTY);
    }
    if (color != null || typeface != null) {
      released = { block, color, typeface };
    }
  };

  engine.block.onSelectionChanged(() => {
    bindAgain();
    releaseSelectedText();
  });

  // A loaded card reuses block ids, so the released text of the last card is
  // gone even when its id is valid. The load creates every block of the card
  // in the first event batch after this, with the template's own bindings.
  let loadedCard = false;
  engine.scene.onActiveChanged(() => {
    released = null;
    loadedCard = true;
  });

  /**
   * Binds a new text, such as a duplicate or a pasted text, to the variables
   * of its color and its typeface. A text that is the only selection is
   * released from them instead.
   */
  const linkNewText = (block: DesignBlockId) => {
    if (
      engine.block.getType(block) !== TEXT_TYPE ||
      released?.block === block
    ) {
      return;
    }
    const color =
      engine.block.getVariableBinding(block, COLOR_PROPERTY) == null
        ? variableOfColor(engine, block)
        : null;
    const typeface =
      engine.block.getVariableBinding(block, TYPEFACE_PROPERTY) == null
        ? variableOfTypeface(engine, block)
        : null;
    if (color == null && typeface == null) return;
    const selection = engine.block.findAllSelected();
    if (selection.length === 1 && selection[0] === block) {
      bindAgain();
      released = { block, color, typeface };
      return;
    }
    if (color != null) {
      engine.block.setVariableBinding(block, COLOR_PROPERTY, color);
    }
    if (typeface != null) {
      engine.block.setVariableBinding(block, TYPEFACE_PROPERTY, typeface);
    }
  };

  engine.event.subscribe([], (events) => {
    const loaded = loadedCard;
    loadedCard = false;
    for (const event of events) {
      if (
        !loaded &&
        event.type === 'Created' &&
        engine.block.isValid(event.block)
      ) {
        linkNewText(event.block);
      }
    }

    // A new typeface on the released text goes into its variable. The
    // variable changes every other text bound to it.
    if (released?.typeface == null) return;
    const { block, typeface } = released;
    const changed = events.some(
      (event) => event.type === 'Updated' && event.block === block
    );
    if (!changed || !engine.block.isValid(block)) return;
    const picked = engine.block.getTypeface(block);
    if (picked.name === engine.variable.getTypeface(typeface).name) return;
    engine.variable.setTypeface(typeface, picked);
    // The font picker's undo step is taken before this event, so replace it
    // with one that holds the variable too. Otherwise one undo reverts only
    // the variable, and this handler writes the new typeface back at once.
    engine.editor.removeUndoStep();
    engine.editor.addUndoStep();
  });

  // The selected text stays released while the user picks a scheme in the
  // open Colors library, so the scheme recolors it here.
  cesdk.actions.register(ACTIVATE_COLOR_SCHEME_ACTION, (valueSet: string) => {
    bindAgain();
    engine.variable.setActiveValueSet(valueSet);
    releaseSelectedText();
  });

  // The selected text has no bindings, so a save would write it without them.
  // A save runs with the text bound again, and the text is released after.
  const saveWithTextBound = async <T>(save: () => T | Promise<T>) => {
    bindAgain();
    try {
      return await save();
    } finally {
      releaseSelectedText();
    }
  };
  cesdk.actions.register(SAVE_WITH_TEXT_VARIABLES_ACTION, saveWithTextBound);
  const exportScene = cesdk.actions.get('exportScene');
  if (exportScene != null) {
    cesdk.actions.register('exportScene', (options) =>
      saveWithTextBound(() => exportScene(options))
    );
  }
}
