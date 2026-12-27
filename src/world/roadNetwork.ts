// Pure graph-based road network builder for NATTUVERSE: Kerala.
// Converts OSM road polylines into snapped intersection nodes & directed edges
// with smooth curve tangents, turn angles, traffic signal intersections, and
// zebra crossing / junction box anchors. Zero Three.js dependencies.

import type { RealRoadFeature } from './realTileGeometry';

export interface RoadNode {
  id: number;
  x: number;
  z: number;
  outgoingEdgeIds: number[];
  isJunction: boolean;
  hasTrafficSignal: boolean;
  signalPhaseOffsetSec: number;
  roadClasses: string[];
}

export interface RoadEdge {
  id: number;
  fromNodeId: number;
  toNodeId: number;
  roadClass: string;
  roadName?: string;
  pts: [number, number][];
  segLens: number[];
  lengthM: number;
  isOneWay?: boolean;
}

export interface RoadIntersectionDecor {
  nodeId: number;
  x: number;
  z: number;
  hasSignal: boolean;
  signalPhaseOffsetSec: number;
  primaryHeading: number;
  maxRoadWidth: number;
  approaches: { dx: number; dz: number; width: number }[];
}

export interface RoadNetworkGraph {
  nodes: RoadNode[];
  edges: RoadEdge[];
  intersections: RoadIntersectionDecor[];
}

const MAJOR_CLASSES = new Set(['trunk', 'primary', 'secondary', 'tertiary']);

function widthForRoadClass(k: string): number {
  switch (k) {
    case 'trunk':
      return 12.0;
    case 'primary':
      return 10.5;
    case 'secondary':
      return 9.0;
    case 'tertiary':
      return 7.8;
    case 'unclassified':
      return 6.4;
    case 'residential':
      return 5.8;
    default:
      return 5.0;
  }
}

/**
 * Evaluates a point and normalized forward tangent along an edge polyline
 * at distance `distM` from the start node, using smooth corner blending.
 */
export function sampleEdgePose(
  edge: RoadEdge,
  distM: number
): { x: number; z: number; fx: number; fz: number } {
  const pts = edge.pts;
  if (pts.length < 2) {
    return { x: pts[0]?.[0] ?? 0, z: pts[0]?.[1] ?? 0, fx: 0, fz: -1 };
  }
  const clamped = Math.max(0, Math.min(edge.lengthM, distM));
  let remain = clamped;
  let idx = 0;
  while (idx < edge.segLens.length - 1 && remain > edge.segLens[idx]) {
    remain -= edge.segLens[idx];
    idx++;
  }
  const p0 = pts[idx];
  const p1 = pts[idx + 1];
  const segL = Math.max(0.01, edge.segLens[idx]);
  const t = Math.max(0, Math.min(1, remain / segL));
  const x = p0[0] + (p1[0] - p0[0]) * t;
  const z = p0[1] + (p1[1] - p0[1]) * t;

  // Blend tangent smoothly across vertices so cars steer naturally around curves
  const dirX = (p1[0] - p0[0]) / segL;
  const dirZ = (p1[1] - p0[1]) / segL;
  let fx = dirX;
  let fz = dirZ;
  if (t > 0.72 && idx < pts.length - 2) {
    const p2 = pts[idx + 2];
    const nextL = Math.max(0.01, edge.segLens[idx + 1]);
    const blend = (t - 0.72) / 0.28 * 0.5;
    fx = dirX * (1 - blend) + ((p2[0] - p1[0]) / nextL) * blend;
    fz = dirZ * (1 - blend) + ((p2[1] - p1[1]) / nextL) * blend;
  } else if (t < 0.28 && idx > 0) {
    const pPrev = pts[idx - 1];
    const prevL = Math.max(0.01, edge.segLens[idx - 1]);
    const blend = (0.28 - t) / 0.28 * 0.5;
    fx = dirX * (1 - blend) + ((p0[0] - pPrev[0]) / prevL) * blend;
    fz = dirZ * (1 - blend) + ((p0[1] - pPrev[1]) / prevL) * blend;
  }
  const norm = Math.max(1e-4, Math.hypot(fx, fz));
  return { x, z, fx: fx / norm, fz: fz / norm };
}

/**
 * Returns the live traffic signal state at nodeId for elapsed time `tSec`.
 * Alternates north-south vs east-west green phases smoothly.
 */
export function getSignalLightAtNode(
  tSec: number,
  phaseOffsetSec: number,
  approachDx: number,
  approachDz: number
): 'green' | 'amber' | 'red' {
  const cycle = 22.0; // 8s green + 3s amber per axis
  const local = ((tSec + phaseOffsetSec) % cycle + cycle) % cycle;
  const isNorthSouth = Math.abs(approachDz) >= Math.abs(approachDx);
  if (isNorthSouth) {
    if (local < 8.0) return 'green';
    if (local < 10.5) return 'amber';
    return 'red';
  } else {
    if (local < 11.0) return 'red';
    if (local < 19.0) return 'green';
    if (local < 21.5) return 'amber';
    return 'red';
  }
}

/**
 * Builds a connected road graph from OSM polylines by snapping endpoints
 * within `snapRadiusM` meters. Generates bidirectional edges for Indian
 * left-hand traffic and flags major intersections for signals & zebra crossings.
 */
export function buildRoadNetworkGraph(
  roads: RealRoadFeature[],
  snapRadiusM = 8.5
): RoadNetworkGraph {
  const nodes: RoadNode[] = [];
  const edges: RoadEdge[] = [];

  const findOrCreateNode = (x: number, z: number, roadClass: string): RoadNode => {
    let best: RoadNode | null = null;
    let bestD2 = snapRadiusM * snapRadiusM;
    for (let i = 0; i < nodes.length; i++) {
      const n = nodes[i];
      const d2 = (n.x - x) * (n.x - x) + (n.z - z) * (n.z - z);
      if (d2 <= bestD2) {
        bestD2 = d2;
        best = n;
      }
    }
    if (best) {
      if (!best.roadClasses.includes(roadClass)) best.roadClasses.push(roadClass);
      return best;
    }
    const created: RoadNode = {
      id: nodes.length,
      x,
      z,
      outgoingEdgeIds: [],
      isJunction: false,
      hasTrafficSignal: false,
      signalPhaseOffsetSec: (nodes.length * 4.7) % 22,
      roadClasses: [roadClass],
    };
    nodes.push(created);
    return created;
  };

  const addDirectedEdge = (
    fromNode: RoadNode,
    toNode: RoadNode,
    pts: [number, number][],
    roadClass: string,
    roadName?: string
  ): void => {
    const segLens: number[] = [];
    let total = 0;
    for (let i = 0; i < pts.length - 1; i++) {
      const l = Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]);
      segLens.push(l);
      total += l;
    }
    if (total < 12) return;
    const id = edges.length;
    edges.push({
      id,
      fromNodeId: fromNode.id,
      toNodeId: toNode.id,
      roadClass,
      roadName,
      pts,
      segLens,
      lengthM: total,
    });
    fromNode.outgoingEdgeIds.push(id);
  };

  for (const r of roads) {
    if (r.p.length < 2) continue;
    if (r.k === 'pedestrian') continue;
    const start = r.p[0];
    const end = r.p[r.p.length - 1];
    const fromNode = findOrCreateNode(start[0], start[1], r.k);
    const toNode = findOrCreateNode(end[0], end[1], r.k);
    if (fromNode.id === toNode.id && r.p.length < 4) continue;
    addDirectedEdge(fromNode, toNode, r.p, r.k, r.n);
    addDirectedEdge(toNode, fromNode, [...r.p].reverse(), r.k, r.n);
  }

  // Flag junctions & major signalized intersections
  const intersections: RoadIntersectionDecor[] = [];
  for (const n of nodes) {
    const uniqueDirs: { dx: number; dz: number; width: number }[] = [];
    for (const eid of n.outgoingEdgeIds) {
      const e = edges[eid];
      const p0 = e.pts[0];
      const p1 = e.pts[1];
      const l = Math.max(0.01, Math.hypot(p1[0] - p0[0], p1[1] - p0[1]));
      const dx = (p1[0] - p0[0]) / l;
      const dz = (p1[1] - p0[1]) / l;
      const duplicate = uniqueDirs.some((u) => u.dx * dx + u.dz * dz > 0.86);
      if (!duplicate) {
        uniqueDirs.push({ dx, dz, width: widthForRoadClass(e.roadClass) });
      }
    }
    n.isJunction = uniqueDirs.length >= 3;
    const hasMajor = n.roadClasses.some((c) => MAJOR_CLASSES.has(c));
    if (n.isJunction) {
      // Avoid crowding signals within 45m of each other
      const tooClose = intersections.some(
        (other) => other.hasSignal && Math.hypot(other.x - n.x, other.z - n.z) < 48
      );
      n.hasTrafficSignal = hasMajor && uniqueDirs.length >= 3 && !tooClose && intersections.length < 18;
      const maxRoadWidth = uniqueDirs.reduce((m, d) => Math.max(m, d.width), 6.0);
      const primary = uniqueDirs[0] ?? { dx: 0, dz: -1 };
      intersections.push({
        nodeId: n.id,
        x: n.x,
        z: n.z,
        hasSignal: n.hasTrafficSignal,
        signalPhaseOffsetSec: n.signalPhaseOffsetSec,
        primaryHeading: Math.atan2(-primary.dx, -primary.dz),
        maxRoadWidth,
        approaches: uniqueDirs,
      });
    }
  }

  return { nodes, edges, intersections };
}

/**
 * Chooses the best next outgoing edge at a junction node, preferring straight/gentle
 * turns while respecting allowed road classes so heavy lorries stay on highways.
 */
export function pickNextEdgeAtNode(
  graph: RoadNetworkGraph,
  nodeId: number,
  incomingEdge: RoadEdge,
  allowedClasses: Set<string>,
  seed: number
): RoadEdge | null {
  const node = graph.nodes[nodeId];
  if (!node || node.outgoingEdgeIds.length === 0) return null;

  const pPrev = incomingEdge.pts[Math.max(0, incomingEdge.pts.length - 2)];
  const pEnd = incomingEdge.pts[incomingEdge.pts.length - 1];
  const inL = Math.max(0.01, Math.hypot(pEnd[0] - pPrev[0], pEnd[1] - pPrev[1]));
  const inX = (pEnd[0] - pPrev[0]) / inL;
  const inZ = (pEnd[1] - pPrev[1]) / inL;

  const candidates = node.outgoingEdgeIds
    .map((id) => graph.edges[id])
    .filter((e) => e.toNodeId !== incomingEdge.fromNodeId || node.outgoingEdgeIds.length === 1);

  const classFiltered = candidates.filter((e) => allowedClasses.has(e.roadClass));
  const pool = classFiltered.length > 0 ? classFiltered : candidates;
  if (pool.length === 0) return null;

  // Score by continuation angle (favor natural curves & turns over U-turns)
  const weighted = pool.map((e) => {
    const q0 = e.pts[0];
    const q1 = e.pts[1];
    const l = Math.max(0.01, Math.hypot(q1[0] - q0[0], q1[1] - q0[1]));
    const ox = (q1[0] - q0[0]) / l;
    const oz = (q1[1] - q0[1]) / l;
    const dot = ox * inX + oz * inZ;
    return { e, w: Math.max(0.15, (dot + 1.25) * 1.1) };
  });
  const totalW = weighted.reduce((s, x) => s + x.w, 0);
  let r = Math.abs(seed % 1) * totalW;
  for (const item of weighted) {
    r -= item.w;
    if (r <= 0) return item.e;
  }
  return weighted[0].e;
}
