import type { ThreeElements } from "@react-three/fiber";
import { createContext, use } from "react";
import {
  BoxGeometry,
  type BufferGeometry,
  CanvasTexture,
  CylinderGeometry,
  DoubleSide,
  ExtrudeGeometry,
  MeshBasicMaterial,
  MeshLambertMaterial,
  PlaneGeometry,
  RingGeometry,
  Shape,
  ShapeGeometry,
  SphereGeometry,
  SRGBColorSpace,
  TorusGeometry,
} from "three";
import { mergeVertices } from "three/addons/utils/BufferGeometryUtils.js";

export { GROUND, LAPTOP_X, SERVER_X } from "./places";

const lambert = (color: number) => new MeshLambertMaterial({ color });

export const materials = {
  ink: lambert(0x2b1230),
  cream: lambert(0xfff1de),
  sand: lambert(0xffdcb8),
  rock: lambert(0xc9604f),
  rock2: lambert(0xb14c44),
  teal: lambert(0x17686f),
  teal2: lambert(0x2c8d92),
  sun: lambert(0xffcf33),
  red: lambert(0xc81d3c),
  leaf: lambert(0x3f8a5c),
  skin: lambert(0xf2b28c),
  white: lambert(0xffffff),
};
/** White, because every light has its own colour. */
export const ledMaterial = new MeshBasicMaterial();
export const tunnelMaterial = new MeshLambertMaterial({
  color: 0x2c8d92,
  transparent: true,
  opacity: 0.3,
  side: DoubleSide,
  depthWrite: false,
});
/** One for each phase, because they fade at different times. */
export const rippleMaterials = [0, 1, 2].map(
  () =>
    new MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.2 }),
);
export const cloudMaterial = new MeshLambertMaterial({
  color: 0xffffff,
  emissive: 0xffffff,
  emissiveIntensity: 0.18,
});
export const sailMaterial = new MeshLambertMaterial({
  color: 0xffffff,
  side: DoubleSide,
});

/** The impostor's own colours. Its trim is a little lighter. */
export const impostorMaterials = Object.fromEntries(
  Object.entries(materials).map(([paint, { color }]) => [
    paint,
    lambert((paint === "teal" ? materials.teal2.color : color).getHex()),
  ]),
) as typeof materials;

/** Every `Solid` inside takes its paint from here. */
export const Palette = createContext(materials);

type Paint = keyof typeof materials;
type Vec3 = [number, number, number];

export const unitBox = new BoxGeometry();
/** Radius 1. Scale it to size. */
export const ball = new SphereGeometry(1, 20, 14);
export const dome = new SphereGeometry(1, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2);
export const sailShape = new ShapeGeometry(
  new Shape().moveTo(0, 0).lineTo(1.05, 0).lineTo(0, 1.6),
);
export const screenPlane = new PlaneGeometry(3.16, 1.98);
export const signPlane = new PlaneGeometry(0.92, 0.46);
/** Half a tube, one unit long. */
export const tunnelShell = new CylinderGeometry(1.02, 1.02, 1, 24, 1, true, 0, Math.PI);
export const ringArch = new TorusGeometry(1.04, 0.075, 8, 20, Math.PI);
export const keyRing = new TorusGeometry(0.42, 0.13, 10, 24);
export const shackleArch = new TorusGeometry(0.37, 0.11, 10, 20, Math.PI);
export const rippleSquare = new RingGeometry(0.955, 1, 4, 1, Math.PI / 4);

const cache = new Map<string, BufferGeometry>();

function shared(key: string, make: () => BufferGeometry) {
  let geometry = cache.get(key);
  if (!geometry) cache.set(key, (geometry = make()));
  return geometry;
}

export const cylinder = (top: number, bottom: number, height: number, sides: number) =>
  shared(
    `cylinder ${top} ${bottom} ${height} ${sides}`,
    () => new CylinderGeometry(top, bottom, height, sides),
  );

/** A door shape with a round top. It stands on y = 0 and faces the bridge. */
export const arch = (width: number, height: number, depth: number) =>
  shared(`arch ${width} ${height} ${depth}`, () => {
    const radius = width / 2;
    const shape = new Shape();
    shape.moveTo(-radius, 0);
    shape.lineTo(radius, 0);
    shape.lineTo(radius, height - radius);
    shape.absarc(0, height - radius, radius, 0, Math.PI, false);
    shape.lineTo(-radius, 0);
    // Gives it an index, like the other shapes, so `Merged` can join them.
    return mergeVertices(
      new ExtrudeGeometry(shape, {
        depth,
        bevelEnabled: false,
        curveSegments: 14,
      }).rotateY(-Math.PI / 2),
    );
  });

/** A mesh that casts and catches shadows. */
export function Solid({
  paint,
  ...props
}: ThreeElements["mesh"] & { paint: Paint }) {
  return <mesh material={use(Palette)[paint]} castShadow receiveShadow {...props} />;
}

/** `at` is the middle of the bottom face. */
export function Box({ size, at, paint }: { size: Vec3; at: Vec3; paint: Paint }) {
  const [x, y, z] = at;
  return (
    <Solid
      geometry={unitBox}
      paint={paint}
      position={[x, y + size[1] / 2, z]}
      scale={size}
    />
  );
}

/** `at` is the middle of the bottom face. */
export function Cylinder({
  top,
  bottom = top,
  height,
  sides = 20,
  at: [x, y, z],
  paint,
}: {
  top: number;
  bottom?: number;
  height: number;
  sides?: number;
  at: Vec3;
  paint: Paint;
}) {
  return (
    <Solid
      geometry={cylinder(top, bottom, height, sides)}
      paint={paint}
      position={[x, y + height / 2, z]}
    />
  );
}

/** `at` is the centre. */
export function Ball({
  radius,
  at,
  paint,
}: {
  radius: number;
  at: Vec3;
  paint: Paint;
}) {
  return <Solid geometry={ball} paint={paint} position={at} scale={radius} />;
}

function picture(
  width: number,
  height: number,
  draw: (context: CanvasRenderingContext2D) => void,
) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  if (context) draw(context);
  const map = new CanvasTexture(canvas);
  map.colorSpace = SRGBColorSpace;
  map.anisotropy = 4;
  return new MeshBasicMaterial({ map });
}

const doorSign = (port: 22 | 80 | 443 | 8080, font: string) =>
  picture(160, 80, (context) => {
    context.fillStyle = "#fff1de";
    context.fillRect(0, 0, 160, 80);
    context.fillStyle = "#2b1230";
    context.font = font;
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.fillText(String(port), 80, 44);
  });

const laptopScreen = (font: string) =>
  picture(512, 320, (context) => {
    context.fillStyle = "#2b1230";
    context.fillRect(0, 0, 512, 320);
    context.font = font;
    context.fillStyle = "#ffcf33";
    context.fillText("$ ssh", 52, 140);
    context.fillStyle = "#fff1de";
    context.fillRect(300, 84, 40, 66);
    context.fillStyle = "#8fd6d0";
    context.fillRect(56, 206, 230, 16);
    context.fillRect(56, 244, 150, 16);
  });

async function drawPictures() {
  // next/font gives the fonts generated names, kept in these CSS variables.
  const style = getComputedStyle(document.documentElement);
  const signFont = `800 58px ${style.getPropertyValue("--font-unbounded")}, sans-serif`;
  const codeFont = `700 76px ${style.getPropertyValue("--font-jetbrains-mono")}, monospace`;
  // A canvas does not redraw when a font arrives, so wait. If one fails to
  // load, the system font is used.
  await Promise.allSettled([
    document.fonts.load(signFont),
    document.fonts.load(codeFont),
  ]);
  return {
    screen: laptopScreen(codeFont),
    22: doorSign(22, signFont),
    80: doorSign(80, signFont),
    443: doorSign(443, signFont),
    // Four numbers need smaller letters.
    8080: doorSign(8080, signFont.replace("58px", "42px")),
  };
}

/** Read with `use()` inside a Suspense boundary. */
export const pictures = drawPictures();
