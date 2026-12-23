import { Box3, BoxGeometry, Group, Mesh, MeshBasicMaterial, SphereGeometry } from "three";
import { expect, test } from "vitest";
import { mergeMeshes } from "./merged";

const unitBox = new BoxGeometry();

test("makes one mesh per material and keeps every shape in place", () => {
  const red = new MeshBasicMaterial();
  const blue = new MeshBasicMaterial();
  const place = new Group();
  place.position.x = 10;
  const source = new Group();
  const inner = new Group();
  inner.position.y = 5;
  const box = new Mesh(unitBox, red);
  box.scale.set(2, 4, 2);
  box.castShadow = true;
  inner.add(box, new Mesh(unitBox, blue));
  source.add(inner, new Mesh(new SphereGeometry(0.5), red));
  place.add(source);

  const meshes = mergeMeshes(source);
  expect(meshes.map(({ material }) => material)).toEqual([red, blue]);
  expect(meshes.map(({ castShadow }) => castShadow)).toEqual([true, false]);

  const { min, max } = new Box3().setFromObject(meshes[0]);
  expect(min.y).toBeCloseTo(-0.5);
  expect(max.y).toBeCloseTo(7);
  expect(max.x).toBeCloseTo(1);
});
