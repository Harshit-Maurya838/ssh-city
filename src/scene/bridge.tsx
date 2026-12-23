import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import { type Group, type InstancedMesh, Matrix4, type Mesh, Vector3 } from "three";
import type { Pose } from "./driver";
import { ringSize, SLABS, slabHeight } from "./motion";
import {
  GROUND,
  LAPTOP_X,
  materials,
  ringArch,
  rippleMaterials,
  rippleSquare,
  SERVER_X,
  tunnelMaterial,
  tunnelShell,
  unitBox,
} from "./parts";

const START = LAPTOP_X + 2.62;
const END = SERVER_X - 2.98;
const STEP = (END - START) / SLABS;
const LENGTH = END - START;

const slabs = Array.from({ length: SLABS }, (_, index) => index);
const rings = Array.from({ length: SLABS + 1 }, (_, index) => index);

/** The repeated boxes of the bridge. `slab` is the one each box moves with. */
const BOXES = [
  {
    paint: "cream",
    size: [STEP - 0.06, 0.26, 1.9],
    at: slabs.map((slab) => ({ slab, y: GROUND - 0.13, z: 0 })),
  },
  {
    paint: "teal",
    size: [STEP - 0.06, 0.24, 0.16],
    at: slabs.flatMap((slab) =>
      [-0.85, 0.85].map((z) => ({ slab, y: GROUND + 0.12, z })),
    ),
  },
  {
    paint: "rock2",
    size: [0.5, 1.6, 1.3],
    at: slabs
      .filter((slab) => slab % 2 === 1)
      .map((slab) => ({ slab, y: GROUND - 1.06, z: 0 })),
  },
] as const;

const matrix = new Matrix4();
const scale = new Vector3();

/** The bridge is the connection. */
export function Bridge({ pose }: { pose: Pose }) {
  const bridge = useRef<Group>(null);
  const meshes = useRef<(InstancedMesh | null)[]>([]);

  useFrame(() => {
    if (!bridge.current) return;
    // Lowered, it is under the sea, where nobody can see it.
    bridge.current.visible = pose.bridge > 0;
    if (!bridge.current.visible) return;
    BOXES.forEach(({ size: [width, height, depth], at }, part) => {
      const mesh = meshes.current[part];
      if (!mesh) return;
      at.forEach(({ slab, y, z }, index) => {
        const lift = slabHeight(slab, pose.bridge, pose.rising);
        matrix
          .makeScale(width, height, depth)
          .setPosition(START + STEP * (slab + 0.5), y + lift, z);
        mesh.setMatrixAt(index, matrix);
      });
      mesh.instanceMatrix.needsUpdate = true;
    });
  });

  return (
    <group ref={bridge}>
      {BOXES.map(({ paint, at }, part) => (
        <instancedMesh
          key={paint}
          ref={(mesh) => {
            meshes.current[part] = mesh;
          }}
          args={[unitBox, materials[paint], at.length]}
          // The boxes move, but three.js measures them only once.
          frustumCulled={false}
          castShadow
          receiveShadow
        />
      ))}
    </group>
  );
}

/** The tunnel is encryption. */
export function Tunnel({ pose }: { pose: Pose }) {
  const tunnel = useRef<Group>(null);
  const glass = useRef<Mesh<typeof tunnelShell, typeof tunnelMaterial>>(null);
  const arches = useRef<InstancedMesh>(null);

  useFrame(() => {
    if (!tunnel.current || !glass.current || !arches.current) return;
    tunnel.current.visible = pose.tunnel > 0;
    if (!tunnel.current.visible) return;
    glass.current.material.opacity = 0.3 * pose.tunnel;
    for (const index of rings) {
      // A size of exactly 0 can't be turned into a valid matrix.
      const size = Math.max(0.001, ringSize(index, pose.tunnel, pose.sealing));
      matrix
        .makeRotationY(Math.PI / 2)
        .scale(scale.setScalar(size))
        .setPosition(STEP * index - LENGTH / 2, 0, 0);
      arches.current.setMatrixAt(index, matrix);
    }
    arches.current.instanceMatrix.needsUpdate = true;
  });

  return (
    <group
      ref={tunnel}
      position={[(START + END) / 2, GROUND, 0]}
      scale-y={1.75}
    >
      <mesh
        ref={glass}
        geometry={tunnelShell}
        material={tunnelMaterial}
        rotation-z={Math.PI / 2}
        scale-y={LENGTH}
      />
      <instancedMesh
        ref={arches}
        args={[ringArch, materials.teal, rings.length]}
        // The rings grow, but three.js measures them only once.
        frustumCulled={false}
        castShadow
        receiveShadow
      />
    </group>
  );
}

/** Three pale squares that spread on the water around an island. */
export function Ripples({
  x,
  size,
  pose,
}: {
  x: number;
  size: number;
  pose: Pose;
}) {
  const squares = useRef<
    (Mesh<typeof rippleSquare, (typeof rippleMaterials)[number]> | null)[]
  >([]);

  useFrame(() => {
    squares.current.forEach((square, index) => {
      if (!square) return;
      const spread = (pose.time * 0.16 + index / 3) % 1;
      square.scale.setScalar(size * 0.7072 * (1.04 + spread * 0.22));
      // Standing still, all three stay visible.
      square.material.opacity =
        pose.time === 0
          ? 0.2
          : 0.42 * (1 - spread) * Math.min(1, spread * 6);
    });
  });

  return rippleMaterials.map((material, index) => (
    <mesh
      key={index}
      ref={(square: (typeof squares.current)[number]) => {
        squares.current[index] = square;
      }}
      geometry={rippleSquare}
      material={material}
      position={[x, 0.03, 0]}
      rotation-x={-Math.PI / 2}
    />
  ));
}
