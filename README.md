# Folded Card Editor Starter Kit

Let users adapt folded greeting cards in your web app: pick a card and a color scheme, change its text and photos, and download a print-ready PDF with bleed, crop marks and fold marks. Built with [CE.SDK](https://img.ly/creative-sdk) by [IMG.LY](https://img.ly).

<p>
  <a href="https://img.ly/docs/cesdk/js/starterkits/folded-card-editor-fldcrd/">Documentation</a>
</p>

![Folded Card Editor starter kit showing a Christmas card with its Outside and Inside buttons](./hero.webp)

## Getting Started

### Clone the Repository

```bash
git clone https://github.com/imgly/starterkit-folded-card-editor-react-web.git
cd starterkit-folded-card-editor-react-web
```

### Install Dependencies

```bash
npm install
```

### Download Assets

CE.SDK requires engine assets (fonts, icons, UI elements) served from your `public/` directory.

```bash
curl -O https://cdn.img.ly/packages/imgly/cesdk-js/1.89.0-rc.0/imgly-assets.zip
unzip imgly-assets.zip -d public/
rm imgly-assets.zip
```

Then set `baseURL: '/assets'` in the editor configuration in `src/index.tsx`. The 3D preview's engine takes the same value from the editor.

### Add Your License

Add your license key to the editor configuration in `src/index.tsx`. The 3D preview's engine takes the key from the same object:

```typescript
const config: Configuration = {
  userId: 'starterkit-folded-card-editor-user',
  license: 'YOUR_CESDK_LICENSE_KEY'
  // ...
};
```

Request a license at [img.ly/forms/contact-sales/](https://img.ly/forms/contact-sales/). Without a license, the editor and the exported PDF show a watermark.

### Run the Development Server

```bash
npm run dev
```

Open `http://localhost:5173` in your browser.

## What the Kit Shows

- A start screen that offers the cards in a grid of 3D previews: the card standing folded first, and on hover the bars and the pointer step through its front, lying, standing and detail views. The dots below each card pick a color scheme. Users pick a card and press **Start designing** to open it in that scheme. The **Cards** library in the dock switches the card later.
- Ten card templates in common formats:

  | Card               | Format                             | Fold                 |
  | ------------------ | ---------------------------------- | -------------------- |
  | Christmas          | A6, 105 × 148 mm, from an A5 sheet | Side fold            |
  | Wedding Invitation | DL, 100 × 210 mm, from an A4 sheet | Tri-fold (two folds) |
  | Birthday           | 5 × 7 in, 127 × 178 mm             | Side fold            |
  | Thank You          | 150 × 150 mm                       | Side fold            |
  | Thinking of You    | A6 landscape, 148 × 105 mm         | Top fold             |
  | Anniversary        | A6, 105 × 148 mm, from an A5 sheet | Side fold            |
  | New Baby           | 150 × 150 mm                       | Side fold            |
  | Graduation         | 5 × 7 in, 127 × 178 mm             | Side fold            |
  | Easter             | A6 landscape, 148 × 105 mm         | Top fold             |
  | Dinner Party       | DL, 100 × 210 mm, from an A4 sheet | Tri-fold (two folds) |

- Each card has two pages, the outside and the inside sheet. The canvas shows one sheet at a time, and the **Outside** and **Inside** buttons below the canvas switch between them. The PDF holds both. Each panel of a sheet is a page slice named after its place on the card: Cover, Back, Inside Left and so on. The panels are clipped at the folds, and the photos run into the 3 mm bleed at the outer edges.
- Each template binds its paper, text and accent colors to color variables, and holds one value set per color scheme. The **Colors** library in the dock lists the schemes of the card on the canvas and switches between them.
- A text has these controls: typeface, bold, italic, size, alignment, advanced options and color. A color picked for one text stays on it; the other texts keep following the color scheme.
- Each template binds every text to the font variable of its typeface. Choosing another typeface for one text in the inspector changes every text of that typeface.
- The **Add text** button in the dock adds a text to the middle of the panel that holds the selected text or photo. With nothing selected, it uses the last panel of the sheet in view, such as the cover. The text takes the card's text color and main typeface.
- Every template photo is a placeholder: the editor draws a striped pattern and a replace button on it until the user replaces the photo. Four cards hold a 2 × 2 photo grid.
- Users rewrite and restyle text, move, resize, duplicate and delete text and photos, and replace and crop photos. Everything else is locked by the template's block scopes. A duplicate, a pasted block and a photo from the library get the same scopes as the template's texts and photos.
- A **Preview** button in the top bar shows the card as designed as a 3D model: each panel is paper with the outside on one face and the inside panel printed behind it on the other, hinged at the folds. Two views show the outside and the open inside; a slider opens and closes the card, and dragging turns it. The model runs in a second engine and uses the engine's 3D transforms and perspective camera.
- The download is one PDF with both sheets, a 3 mm bleed, crop marks and fold marks.

## Configuration

The kit has two layers. `src/imgly/` is the editor: copy it into your app and call `initFoldedCardEditor(cesdk, { scene })` with the card to open. `src/app/` is the demo app around it, a React app with a start screen, a card library and a 3D preview.

| File                                 | What it holds                                                                                      |
| ------------------------------------ | -------------------------------------------------------------------------------------------------- |
| `src/index.tsx`                      | The editor configuration: user ID, license and asset URL                                           |
| `src/app/App.tsx`                    | The demo app: the start screen, then the editor with the Cards library and the Preview button      |
| `src/app/StartScreen/`               | The start screen, a grid of the cards with their 3D previews                                       |
| `src/app/card-templates.ts`          | The ten demo cards and the Cards library in the dock                                               |
| `src/app/CardPreview/`               | The 3D preview: the dialog, and the card model in a second engine                                  |
| `src/imgly/index.ts`                 | `initFoldedCardEditor`: configures the editor and opens a card scene                               |
| `src/imgly/plugins/color-schemes.ts` | The Colors library in the dock                                                                     |
| `src/imgly/text-variables.ts`        | Changing the color or the typeface of a text whose variables the template binds                    |
| `src/imgly/asset-middleware.ts`      | Putting a photo from a library on one panel                                                        |
| `src/imgly/demo-assets.ts`           | Where the demo assets load from                                                                    |
| `src/imgly/config/`                  | The editor configuration: settings, features, actions, dock, inspector bar, navigation bar, canvas |

### Add a Template

Design the card in CE.SDK: one page per printed side, one page slice per panel, a 3 mm bleed. Bind the colors to color variables and each text to the font variable of its typeface, add one value set per color scheme, and set the block scopes of what users may change. Name the text color `Color/Text` and the main typeface `Text/Primary`: the **Add text** button binds a new text to these two variables. Set an overshoot of 0 on each sheet and each panel with `engine.editor.setMovementConstraint`, so blocks stay on their panels. Save it as an archive and a thumbnail of its outside sheet into `templates/` of your demo assets, and add an entry to `CARD_TEMPLATES` in `src/app/card-templates.ts`. The start screen shows a card's 3D previews from `templates/previews/<id>/`. See [Add a Card Template](https://img.ly/docs/cesdk/js/starterkits/folded-card-editor-fldcrd/#add-a-card-template) for the files each card needs.

## Prerequisites

- **Node.js v22+** with npm – [Download](https://nodejs.org/)
- **Supported browsers** – Chrome 114+, Edge 114+, Firefox 115+, Safari 15.6+

## Documentation

For complete integration guides and API reference, visit the [Folded Card Editor Documentation](https://img.ly/docs/cesdk/js/starterkits/folded-card-editor-fldcrd/).

- [Folded Cards](https://img.ly/docs/cesdk/js/create-composition/folded-cards-452148/)
- [Variable Bindings](https://img.ly/docs/cesdk/js/create-templates/add-dynamic-content/variable-bindings-faa12f/)
- [Export to PDF](https://img.ly/docs/cesdk/js/export-save-publish/export/to-pdf-95e04b/)

## License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

---

<p align="center">Built with <a href="https://img.ly/creative-sdk?utm_source=github&utm_medium=project&utm_campaign=starterkit-folded-card-editor">CE.SDK</a> by <a href="https://img.ly?utm_source=github&utm_medium=project&utm_campaign=starterkit-folded-card-editor">IMG.LY</a></p>
