import { type ReactNode, useLayoutEffect, useRef } from "react";
import { type BufferGeometry, type Group, type Material, Mesh } from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

/** One mesh for each material in `source`. The first mesh decides the shadows. */
export function mergeMeshes(source: Group) {
  const parts = new Map<Material, { first: Mesh; shapes: BufferGeometry[] }>();
  // Without a parent, `matrixWorld` is the place inside `source`.
  source.removeFromParent();
  source.updateMatrixWorld(true);
  source.traverse((object) => {
    if (!(object instanceof Mesh)) return;
    const shape = object.geometry.clone().applyMatrix4(object.matrixWorld);
    const part = parts.get(object.material);
    if (part) part.shapes.push(shape);
    else parts.set(object.material, { first: object, shapes: [shape] });
  });
  return [...parts].map(([material, { first, shapes }]) => {
    const mesh = new Mesh(mergeGeometries(shapes), material);
    mesh.castShadow = first.castShadow;
    mesh.receiveShadow = first.receiveShadow;
    return mesh;
  });
}

/**
 * Draws its children with one draw call per material. They are read once, so
 * nothing inside may move, change or load later. The whole group may move.
 */
export function Merged({ children }: { children: ReactNode }) {
  const target = useRef<Group>(null);
  const source = useRef<Group>(null);

  useLayoutEffect(() => {
    const group = target.current;
    if (!group || !source.current) return;
    const meshes = mergeMeshes(source.current);
    group.add(...meshes);
    return () => {
      group.remove(...meshes);
      for (const { geometry } of meshes) geometry.dispose();
    };
  }, []);

  return (
    <group ref={target}>
      <group ref={source}>{children}</group>
    </group>
  );
}
