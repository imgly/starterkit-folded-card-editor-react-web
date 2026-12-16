/**
 * CE.SDK Folded Card Editor - 3D Card Model
 *
 * Builds the designed card as a 3D model in an engine: each surface is a block
 * on a page with a perspective camera, turned and pushed into depth with its
 * 3D transform. Each panel of the card is paper with two faces: its outside,
 * and on its reverse the inside panel printed behind it. The panels hinge at
 * the folds, so the card opens.
 */

import type CreativeEngine from '@cesdk/engine';
import type { DesignBlockId } from '@cesdk/engine';

type Vec = [number, number, number];

/** One panel of the card: its size in mm and the images of its two faces. */
export interface ModelPanel {
  width: number;
  height: number;
  /** The image URI of the panel on the outside sheet. */
  outside: string;
  /** The image URI of the panel printed behind it, on the inside sheet. */
  inside: string;
}

/** A card: its panels in the order of the outside sheet, and where they fold. */
export interface CardShape {
  /** `Horizontal` for panels side by side, `Vertical` for panels on top of each other. */
  axis: 'Horizontal' | 'Vertical';
  panels: ModelPanel[];
  /** The panel that stays put while the others fold around it: the cover. */
  base: number;
}

/** How the card is shown: the fold angles and the camera's orbit. */
export interface CardPose {
  /** One angle per fold, in radians: 0 is flat, π is closed. */
  folds: number[];
  /** Turn of the camera around the card, in radians. */
  yaw: number;
  /** Tilt of the camera from above, in radians. */
  pitch: number;
  /** The panel that stands still, by default the cover. */
  base?: number;
  /** Stands the base panel on its head, as a top-fold card opened by its cover. */
  upsideDown?: boolean;
}

/** Where one panel is in space: its top-left corner and the directions of its width and height. */
export interface PanelFrame {
  P: Vec;
  u: Vec;
  v: Vec;
}

/** Paper thickness in mm: the gap between the two faces of a panel. */
const PAPER = 0.3;
/** The focal length of the camera, in pixels. */
const FOCAL = 2900;
/** The light, in camera space: from the upper left, behind the viewer. */
const LIGHT = unit([-0.45, -0.6, -1]);

const add = (a: Vec, b: Vec, k = 1): Vec => [
  a[0] + b[0] * k,
  a[1] + b[1] * k,
  a[2] + b[2] * k
];
const dot = (a: Vec, b: Vec) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: Vec, b: Vec): Vec => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0]
];
function unit(a: Vec): Vec {
  const l = Math.hypot(...a);
  return [a[0] / l, a[1] / l, a[2] / l];
}
/** Turns `a` around the unit `axis` by `angle`, right-handed. */
function rotate(a: Vec, axis: Vec, angle: number): Vec {
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  const k = cross(axis, a);
  const d = dot(axis, a) * (1 - c);
  return [
    a[0] * c + k[0] * s + axis[0] * d,
    a[1] * c + k[1] * s + axis[1] * d,
    a[2] * c + k[2] * s + axis[2] * d
  ];
}
type Mat = [Vec, Vec, Vec];
const mul = (A: Mat, B: Mat): Mat =>
  A.map(([x, y, z]) =>
    add(add(add([0, 0, 0], B[0], x), B[1], y), B[2], z)
  ) as Mat;
const apply = (A: Mat, v: Vec): Vec => A.map((r) => dot(r, v)) as Vec;
const Rx = (a: number): Mat => [
  [1, 0, 0],
  [0, Math.cos(a), -Math.sin(a)],
  [0, Math.sin(a), Math.cos(a)]
];
const Ry = (a: number): Mat => [
  [Math.cos(a), 0, Math.sin(a)],
  [0, 1, 0],
  [-Math.sin(a), 0, Math.cos(a)]
];

/**
 * Places the panels in space. The base panel stands at the origin with its
 * outside towards the viewer, who looks along +z. Each fold turns the next
 * panel towards the inside of the card, which faces +z.
 */
export function panelFrames(
  shape: CardShape,
  folds: number[],
  baseIndex = shape.base,
  upsideDown = false
): PanelFrame[] {
  const horizontal = shape.axis === 'Horizontal';
  const base = shape.panels[baseIndex];
  if (base == null) throw new Error(`The card has no panel ${baseIndex}.`);
  const foldAt = (k: number) => {
    const fold = folds[k];
    if (fold == null) throw new Error(`The pose has no angle for fold ${k}.`);
    return fold;
  };
  const baseFrame: PanelFrame = upsideDown
    ? { P: [base.width / 2, base.height / 2, 0], u: [-1, 0, 0], v: [0, -1, 0] }
    : { P: [-base.width / 2, -base.height / 2, 0], u: [1, 0, 0], v: [0, 1, 0] };
  // A fold axis runs along the panels' height when they lie side by side, and
  // along their width when they lie on top of each other.
  const after: PanelFrame[] = [];
  let prev = baseFrame;
  let size = base;
  for (const [i, panel] of shape.panels.slice(baseIndex + 1).entries()) {
    const fold = foldAt(baseIndex + i);
    prev = horizontal
      ? {
          P: add(prev.P, prev.u, size.width),
          u: rotate(prev.u, prev.v, -fold),
          v: prev.v
        }
      : {
          P: add(prev.P, prev.v, size.height),
          u: prev.u,
          v: rotate(prev.v, prev.u, fold)
        };
    after.push(prev);
    size = panel;
  }
  const before: PanelFrame[] = [];
  let next = baseFrame;
  for (const [k, panel] of [
    ...shape.panels.slice(0, baseIndex).entries()
  ].reverse()) {
    const fold = foldAt(k);
    const u = horizontal ? rotate(next.u, next.v, fold) : next.u;
    const v = horizontal ? next.v : rotate(next.v, next.u, -fold);
    next = {
      P: horizontal
        ? add(next.P, u, -panel.width)
        : add(next.P, v, -panel.height),
      u,
      v
    };
    before.unshift(next);
  }
  return [...before, baseFrame, ...after];
}

/**
 * The frame of the reverse of a panel, the inside face. It reads correctly
 * from the inside of the card, so it runs the other way along the fold axis's
 * normal: mirrored across the height for side-by-side panels, and across the
 * width for panels on top of each other.
 */
export function reverseFrame(
  frame: PanelFrame,
  panel: Pick<ModelPanel, 'width' | 'height'>,
  horizontal: boolean
): PanelFrame {
  const n = cross(frame.u, frame.v);
  const P = add(frame.P, n, PAPER);
  return horizontal
    ? {
        P: add(P, frame.u, panel.width),
        u: [-frame.u[0], -frame.u[1], -frame.u[2]],
        v: frame.v
      }
    : {
        P: add(P, frame.v, panel.height),
        u: frame.u,
        v: [-frame.v[0], -frame.v[1], -frame.v[2]]
      };
}

interface Face {
  image: DesignBlockId;
  shade: DesignBlockId;
  width: number;
  height: number;
}

/** A card model in an engine, posed again whenever the pose changes. */
export class CardModel {
  private engine: CreativeEngine;
  private shape: CardShape;
  private page: DesignBlockId;
  private shadow: DesignBlockId;
  private faces: { outside: Face; inside: Face }[];
  private width: number;
  private height: number;

  /**
   * Builds the model on a new scene of `width` × `height` pixels in `engine`.
   */
  constructor(
    engine: CreativeEngine,
    shape: CardShape,
    width: number,
    height: number
  ) {
    this.engine = engine;
    this.shape = shape;
    this.width = width;
    this.height = height;
    const { block } = engine;
    engine.scene.create();
    engine.scene.setDesignUnit('Pixel');
    this.page = block.create('page');
    block.appendChild(engine.scene.get()!, this.page);
    block.setWidth(this.page, width);
    block.setHeight(this.page, height);
    block.setFloat(this.page, 'camera/perspective', FOCAL);
    block.setBool(this.page, 'camera/sortByDepth', true);
    // The page's own fill is the backdrop, so it stays behind the sorted blocks.
    const gradient = block.createFill('gradient/linear');
    block.setGradientColorStops(gradient, 'fill/gradient/colors', [
      { color: { r: 0.95, g: 0.95, b: 0.95, a: 1 }, stop: 0 },
      { color: { r: 0.86, g: 0.86, b: 0.86, a: 1 }, stop: 1 }
    ]);
    block.setFloat(gradient, 'fill/gradient/linear/startPointX', 0);
    block.setFloat(gradient, 'fill/gradient/linear/startPointY', 0);
    block.setFloat(gradient, 'fill/gradient/linear/endPointX', 0);
    block.setFloat(gradient, 'fill/gradient/linear/endPointY', 1);
    block.setFill(this.page, gradient);

    this.shadow = this.rect('shadow', 1, 1, {
      r: 0.08,
      g: 0.08,
      b: 0.08,
      a: 0.28
    });
    const blur = block.createBlur('uniform');
    block.setFloat(blur, 'blur/uniform/intensity', 0.6);
    block.setEnum(blur, 'blur/uniform/mode', 'Block');
    block.setBlur(this.shadow, blur);
    block.setBlurEnabled(this.shadow, true);

    this.faces = shape.panels.map((panel, index) => ({
      outside: this.face(`panel ${index} outside`, panel.outside, panel),
      inside: this.face(`panel ${index} inside`, panel.inside, panel)
    }));
  }

  /** The page that shows the model. */
  get pageId(): DesignBlockId {
    return this.page;
  }

  private rect(
    name: string,
    width: number,
    height: number,
    color?: { r: number; g: number; b: number; a: number }
  ): DesignBlockId {
    const { block } = this.engine;
    const id = block.create('graphic');
    block.setShape(id, block.createShape('rect'));
    block.setName(id, name);
    block.setWidth(id, width);
    block.setHeight(id, height);
    if (color != null) {
      const fill = block.createFill('color');
      block.setColor(fill, 'fill/color/value', color);
      block.setFill(id, fill);
    }
    block.appendChild(this.page, id);
    return id;
  }

  private face(name: string, uri: string, panel: ModelPanel): Face {
    const { block } = this.engine;
    const image = this.rect(name, panel.width, panel.height);
    const fill = block.createFill('image');
    block.setString(fill, 'fill/image/imageFileURI', uri);
    block.setFill(image, fill);
    block.setContentFillMode(image, 'Cover');
    const shade = this.rect(`${name} shade`, panel.width, panel.height, {
      r: 0,
      g: 0,
      b: 0,
      a: 1
    });
    return { image, shade, width: panel.width, height: panel.height };
  }

  /** Waits until the images of every face are loaded. */
  async load(): Promise<void> {
    await this.engine.block.forceLoadResources(
      this.faces.flatMap((f) => [f.outside.image, f.inside.image])
    );
  }

  /** Poses the card and the camera. */
  pose(pose: CardPose): void {
    const { block } = this.engine;
    const horizontal = this.shape.axis === 'Horizontal';
    const frames = panelFrames(
      this.shape,
      pose.folds,
      pose.base,
      pose.upsideDown
    );
    const panels = this.faces.map((face, i) => {
      const frame = frames[i];
      if (frame == null)
        throw new Error(`The card has no frame for panel ${i}.`);
      return {
        face,
        frame,
        reverse: reverseFrame(frame, face.outside, horizontal)
      };
    });

    // The camera orbits the middle of the card at a distance that fits it into the page.
    const corners = panels.flatMap(({ face, frame: f }) => {
      const { width, height } = face.outside;
      return [
        f.P,
        add(f.P, f.u, width),
        add(f.P, f.v, height),
        add(add(f.P, f.u, width), f.v, height)
      ];
    });
    const AXES = [0, 1, 2] as const;
    const lo = AXES.map((a) => Math.min(...corners.map((c) => c[a]))) as Vec;
    const hi = AXES.map((a) => Math.max(...corners.map((c) => c[a]))) as Vec;
    const target: Vec = [
      (lo[0] + hi[0]) / 2,
      (lo[1] + hi[1]) / 2,
      (lo[2] + hi[2]) / 2
    ];
    const size = Math.max(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]);
    const scale = (0.62 * Math.min(this.width, this.height)) / size;
    const D = FOCAL / scale;
    const R = mul(Rx(pose.pitch), Ry(pose.yaw));
    const toCamera = (p: Vec): Vec =>
      add(apply(R, add(p, target, -1)), [0, 0, D]);

    // Each face pivots on its center: the engine sorts the faces by the depth
    // of their pivots, and corner pivots on a shared fold would tie.
    const place = (
      id: DesignBlockId,
      P: Vec,
      u: Vec,
      v: Vec,
      width: number,
      height: number,
      lift = 0
    ) => {
      const n = cross(u, v);
      const M = mul(R, [
        [u[0], v[0], n[0]],
        [u[1], v[1], n[1]],
        [u[2], v[2], n[2]]
      ]);
      const center = add(add(add(P, u, width / 2), v, height / 2), n, -lift);
      const q = toCamera(center).map((x) => x * scale) as Vec;
      const w = width * scale;
      const h = height * scale;
      block.setWidth(id, w);
      block.setHeight(id, h);
      block.setFloat(id, 'transform/anchor/x', w / 2);
      block.setFloat(id, 'transform/anchor/y', h / 2);
      block.setFloat(id, 'transform/rotation/x', Math.atan2(-M[1][2], M[2][2]));
      block.setFloat(
        id,
        'transform/rotation/y',
        Math.asin(Math.max(-1, Math.min(1, M[0][2])))
      );
      block.setFloat(id, 'transform/z', q[2] - FOCAL);
      block.setRotation(id, Math.atan2(-M[0][1], M[0][0]));
      block.setPositionX(id, this.width / 2 + q[0] - w / 2);
      block.setPositionY(id, this.height / 2 + q[1] - h / 2);
      // A face shows from the side its normal points away from: the camera sees
      // it when the normal points along the view.
      const normal = apply(R, n);
      return { visible: dot(normal, q) > 0, normal };
    };

    panels.forEach(({ face, frame: outsideFrame, reverse }) => {
      for (const [side, frame] of [
        [face.outside, outsideFrame],
        [face.inside, reverse]
      ] as const) {
        const { visible, normal } = place(
          side.image,
          frame.P,
          frame.u,
          frame.v,
          side.width,
          side.height
        );
        place(
          side.shade,
          frame.P,
          frame.u,
          frame.v,
          side.width,
          side.height,
          0.05
        );
        block.setVisible(side.image, visible);
        block.setVisible(side.shade, visible);
        // A face turned towards the light is lit; one turned away darkens.
        const light = Math.max(0, -dot(normal, LIGHT));
        block.setOpacity(side.shade, 0.38 * (1 - light));
      }
    });

    // A soft shadow on the floor under the card.
    const floor = hi[1] + 1;
    place(
      this.shadow,
      [lo[0] - 4, floor, hi[2] + 4],
      [1, 0, 0],
      [0, 0, -1],
      hi[0] - lo[0] + 8,
      hi[2] - lo[2] + 8 + size * 0.08
    );
  }
}

/** The resolution of the exported faces. */
const FACE_PX_PER_MM = 8;

/**
 * Exports the card on the canvas as a model shape: each panel of the outside
 * sheet with the panel printed behind it, without bleed. A sheet is printed on
 * both sides, so the reverse of outside panel k is inside panel n − 1 − k: the
 * cover's reverse is Inside Left, or Inside Top for a top fold. The caller
 * revokes the face URLs with `releaseCardShape`.
 */
export async function exportCardShape(
  engine: CreativeEngine
): Promise<CardShape> {
  const { block } = engine;
  const [outside, inside] = engine.scene.getPages();
  if (outside == null || inside == null) {
    throw new Error('The card has no outside and inside sheet.');
  }
  const axis = block.getEnum(
    outside,
    'page/pageSliceAxis'
  ) as CardShape['axis'];
  const outsidePanels = block.getPageSlices(outside);
  const insidePanels = block.getPageSlices(inside);
  const faceURLs: string[] = [];
  const exportFace = async (panel: DesignBlockId) => {
    const blob = await block.export(panel, {
      mimeType: 'image/jpeg',
      jpegQuality: 0.92,
      targetWidth: Math.round(block.getWidth(panel) * FACE_PX_PER_MM),
      targetHeight: Math.round(block.getHeight(panel) * FACE_PX_PER_MM),
      // The bleed is not part of the folded card.
      includeBleed: false
    });
    const url = URL.createObjectURL(blob);
    faceURLs.push(url);
    return url;
  };
  try {
    const n = outsidePanels.length;
    const panels: ModelPanel[] = [];
    for (const [k, panel] of outsidePanels.entries()) {
      const behind = insidePanels[n - 1 - k];
      if (behind == null) {
        throw new Error('The inside sheet has fewer panels than the outside.');
      }
      panels.push({
        width: block.getWidth(panel),
        height: block.getHeight(panel),
        outside: await exportFace(panel),
        inside: await exportFace(behind)
      });
    }
    const cover = outsidePanels.findIndex(
      (panel) => block.getName(panel) === 'Cover'
    );
    return { axis, panels, base: cover >= 0 ? cover : n - 1 };
  } catch (error) {
    faceURLs.forEach((url) => URL.revokeObjectURL(url));
    throw error;
  }
}

/** Revokes the face URLs of a shape from `exportCardShape`. */
export function releaseCardShape(shape: CardShape): void {
  for (const panel of shape.panels) {
    URL.revokeObjectURL(panel.outside);
    URL.revokeObjectURL(panel.inside);
  }
}

/**
 * The fold angles of a card opened by `openness`, from 0, closed, to 1, flat.
 * A card that is closed all the way would lay its panels into one plane, so
 * the folds stop just short of it. A tri-fold opens as one is opened by hand:
 * the fold at the cover first, then the flap, which lies on the back until
 * then, so it never cuts through the cover.
 */
export function foldsFor(shape: CardShape, openness: number): number[] {
  const angle = (progress: number, closed: number) =>
    closed - (closed - 0.02) * Math.min(1, Math.max(0, progress));
  return shape.panels.slice(1).map((_, fold) => {
    if (shape.panels.length <= 2) return angle(openness, Math.PI - 0.06);
    const atCover = fold === shape.base - 1 || fold === shape.base;
    return atCover
      ? angle(openness / 0.5, Math.PI - 0.06)
      : angle((openness - 0.5) / 0.5, Math.PI - 0.03);
  });
}
