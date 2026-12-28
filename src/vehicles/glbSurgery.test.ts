import test from 'node:test';
import assert from 'node:assert/strict';
import {
  detectWheelsFromNormalizedPositions,
  filterBakedGeometryIndices,
} from './glbSurgery';

function makeCylinderVerts(
  cx: number,
  cy: number,
  cz: number,
  radius: number,
  width: number,
  steps = 20
): number[] {
  const out: number[] = [];
  for (let i = 0; i < steps; i++) {
    const a = (i / steps) * Math.PI * 2;
    const y = cy + Math.sin(a) * radius;
    const z = cz + Math.cos(a) * radius;
    out.push(cx - width * 0.5, y, z);
    out.push(cx + width * 0.5, y, z);
  }
  return out;
}

test('detectWheelsFromNormalizedPositions recovers exact 4-wheel centers and radii', () => {
  const r = 0.34;
  const verts = [
    ...makeCylinderVerts(-0.82, r, -1.36, r, 0.22, 24),
    ...makeCylinderVerts(0.82, r, -1.36, r, 0.22, 24),
    ...makeCylinderVerts(-0.82, r, 1.32, r, 0.22, 24),
    ...makeCylinderVerts(0.82, r, 1.32, r, 0.22, 24),
    // Elevated body box corners (must not confuse ground tire clusters)
    -0.85, 0.5, -2.2,
    0.85, 0.5, -2.2,
    -0.85, 1.4, 2.2,
    0.85, 1.4, 2.2,
  ];
  const wheels = detectWheelsFromNormalizedPositions(verts, verts.length / 3, 'sedan', 1.9, 4.5, 1.45);
  assert.equal(wheels.length, 4);
  const fronts = wheels.filter((w) => w.isFront);
  const rears = wheels.filter((w) => !w.isFront);
  assert.equal(fronts.length, 2);
  assert.equal(rears.length, 2);
  assert.ok(Math.abs(fronts[0].centerZ - -1.36) < 0.14);
  assert.ok(Math.abs(rears[0].centerZ - 1.32) < 0.14);
  assert.ok(wheels[0].radiusM >= 0.26 && wheels[0].radiusM <= 0.44);
});

test('detectWheelsFromNormalizedPositions detects 3 wheels for auto-rickshaw', () => {
  const r = 0.23;
  const verts = [
    ...makeCylinderVerts(0, r, -1.02, r, 0.14, 20),
    ...makeCylinderVerts(-0.56, r, 0.92, r, 0.14, 20),
    ...makeCylinderVerts(0.56, r, 0.92, r, 0.14, 20),
  ];
  const wheels = detectWheelsFromNormalizedPositions(verts, verts.length / 3, 'auto', 1.35, 2.75, 2.04);
  assert.equal(wheels.length, 3);
  assert.equal(wheels.filter((w) => w.isCenter && w.isFront).length, 1);
  assert.equal(wheels.filter((w) => !w.isCenter && !w.isFront).length, 2);
});

test('filterBakedGeometryIndices removes baked tire triangles & windshield while keeping bodywork', () => {
  // Tri 0: inside tire cylinder (should be removed)
  // Tri 1: body door panel (must stay)
  // Tri 2: front windshield glass facing -Z (must be removed)
  // Tri 3: side pillar facing +X (must stay even inside Z/Y range!)
  const positions = new Float32Array([
    0.82, 0.34, 1.32, 0.84, 0.36, 1.35, 0.81, 0.31, 1.30, // Tri 0 (tire)
    0.82, 0.95, 0.0, 0.82, 1.0, 0.1, 0.82, 0.92, 0.08, // Tri 1 (body)
    -0.2, 1.25, -0.95, 0.2, 1.25, -0.95, 0.0, 1.45, -0.9, // Tri 2 (windshield)
    0.4, 1.25, -0.95, 0.4, 1.45, -0.95, 0.4, 1.35, -0.85, // Tri 3 (side pillar)
  ]);
  const normals = new Float32Array([
    1, 0, 0, 1, 0, 0, 1, 0, 0,
    1, 0, 0, 1, 0, 0, 1, 0, 0,
    0, 0, -1, 0, 0, -1, 0, 0, -1,
    1, 0, 0, 1, 0, 0, 1, 0, 0,
  ]);
  const indices = new Uint16Array([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]);

  const res = filterBakedGeometryIndices(
    indices,
    positions,
    normals,
    [{ innerX: 0.7, outerX: 0.95, centerY: 0.34, centerZ: 1.32, radiusM: 0.34 }],
    { minX: -0.45, maxX: 0.45, minY: 1.05, maxY: 1.62, minZ: -1.15, maxZ: -0.65, minAbsNormalZ: 0.45 }
  );

  assert.equal(res.removedTriangles, 1);
  assert.equal(res.removedWindshieldTriangles, 1);
  assert.equal(res.keptIndices.length, 6);
  assert.deepEqual(Array.from(res.keptIndices), [3, 4, 5, 9, 10, 11]);
});
