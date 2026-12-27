import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildRoadNetworkGraph,
  getSignalLightAtNode,
  pickNextEdgeAtNode,
  sampleEdgePose,
} from './roadNetwork.ts';
import type { RealRoadFeature } from './realTileGeometry.ts';

test('road network snaps crossing polylines into signalized junction node', () => {
  const roads: RealRoadFeature[] = [
    { k: 'primary', n: 'MG Road', p: [[-80, 0], [0, 0]] },
    { k: 'primary', n: 'MG Road', p: [[0, 0], [80, 0]] },
    { k: 'secondary', n: 'Station Rd', p: [[0, 0], [0, 75]] },
  ];
  const graph = buildRoadNetworkGraph(roads, 6);
  const junctions = graph.nodes.filter((n) => n.isJunction);
  assert.equal(junctions.length, 1);
  assert.equal(junctions[0].hasTrafficSignal, true);
  assert.equal(graph.intersections.length, 1);
});

test('sampleEdgePose returns unit forward vector and smooths curved corners', () => {
  const roads: RealRoadFeature[] = [
    { k: 'primary', p: [[0, 0], [40, 0], [40, 40]] },
  ];
  const graph = buildRoadNetworkGraph(roads, 4);
  const pose = sampleEdgePose(graph.edges[0], 39);
  const mag = Math.hypot(pose.fx, pose.fz);
  assert.ok(Math.abs(mag - 1) < 0.001);
  assert.ok(pose.fx > 0.2 && pose.fz > 0.2, 'Expected blended curve tangent near 90-deg corner');
});

test('traffic signal alternates green and red safely across perpendicular axes', () => {
  const ns0 = getSignalLightAtNode(2, 0, 0, 1);
  const ew0 = getSignalLightAtNode(2, 0, 1, 0);
  assert.equal(ns0, 'green');
  assert.equal(ew0, 'red');

  const ns1 = getSignalLightAtNode(14, 0, 0, 1);
  const ew1 = getSignalLightAtNode(14, 0, 1, 0);
  assert.equal(ns1, 'red');
  assert.equal(ew1, 'green');
});

test('pickNextEdgeAtNode respects heavy vehicle allowed road classes', () => {
  const roads: RealRoadFeature[] = [
    { k: 'primary', p: [[-60, 0], [0, 0]] },
    { k: 'primary', p: [[0, 0], [60, 0]] },
    { k: 'residential', p: [[0, 0], [0, 60]] },
  ];
  const graph = buildRoadNetworkGraph(roads, 5);
  const incoming = graph.edges.find((e) => e.pts[0][0] < 0)!;
  const next = pickNextEdgeAtNode(
    graph,
    incoming.toNodeId,
    incoming,
    new Set(['trunk', 'primary', 'secondary']),
    0.95
  );
  assert.ok(next);
  assert.equal(next.roadClass, 'primary');
});
