import { TWIN_LAYERS, TWIN_ROOMS } from '../data/campusTwinArchitecture';

/**
 * Campus Crew — Fire Emergency Response & Evacuation Routing Engine
 *
 * Models the 4-level UBDTCE Architectural Campus Twin as an explicit spatial graph
 * of rooms, corridors, stairwells, exits, and outdoor assembly points.
 *
 * All propagation zones represent configurable simulation assumptions for preparedness
 * drills — NOT physical fire/smoke CFD predictions or live sensor telemetry.
 */

export const EMERGENCY_SCENARIOS = [
  {
    id: 'Fire',
    label: 'Fire Emergency',
    shortLabel: 'Fire',
    disclaimer:
      'Simulated Propagation Assumption: Highlighted ORANGE zones are estimated from configurable graph adjacency hops, not physical fire/smoke dynamics or live heat sensors.',
    severities: ['Low', 'Moderate', 'High', 'Critical'],
  },
];

export const CAMPUS_GRAPH_NODES = [
  // --- ROOMS (mapped 1:1 from TWIN_ROOMS) ---
  ...TWIN_ROOMS.map((room) => ({
    id: room.id,
    label: `${room.code} — ${room.name}`,
    shortLabel: room.code,
    type: 'room',
    building: 'UBDT Main Academic & Utility Complex',
    layerId: room.layerId,
    position: [room.position[0], getLayerBaseY(room.layerId) + 0.38, room.position[2]],
    linkedResourceIds: room.linkedResourceIds || [],
    criticality: room.criticality,
  })),

  // --- GROUND FLOOR (LEVEL 00) CORRIDORS, STAIRS, EXITS & OUTDOOR ---
  {
    id: 'CORR-G-W',
    label: 'Ground West Utility Corridor',
    shortLabel: 'L0 West Corridor',
    type: 'corridor',
    building: 'UBDT Main Academic & Utility Complex',
    layerId: 'ground',
    position: [-9.5, 0.38, 0],
  },
  {
    id: 'CORR-G-C',
    label: 'Ground Central Concourse',
    shortLabel: 'L0 Central Corridor',
    type: 'corridor',
    building: 'UBDT Main Academic & Utility Complex',
    layerId: 'ground',
    position: [0.5, 0.38, 0],
  },
  {
    id: 'CORR-G-E',
    label: 'Ground East Datacenter Corridor',
    shortLabel: 'L0 East Corridor',
    type: 'corridor',
    building: 'UBDT Main Academic & Utility Complex',
    layerId: 'ground',
    position: [9.5, 0.38, 0],
  },
  {
    id: 'STAIR-W-0',
    label: 'West Stairwell (Level 00 Landing)',
    shortLabel: 'West Stairs L0',
    type: 'stair',
    stairGroup: 'STAIR-W',
    building: 'UBDT Main Academic & Utility Complex',
    layerId: 'ground',
    position: [-14.5, 0.38, 0],
  },
  {
    id: 'STAIR-E-0',
    label: 'East Stairwell (Level 00 Landing)',
    shortLabel: 'East Stairs L0',
    type: 'stair',
    stairGroup: 'STAIR-E',
    building: 'UBDT Main Academic & Utility Complex',
    layerId: 'ground',
    position: [14.5, 0.38, 0],
  },
  {
    id: 'EXIT-SOUTH',
    label: 'Main South Gate Exit',
    shortLabel: 'South Exit',
    type: 'exit',
    building: 'Perimeter Ground Level',
    layerId: 'ground',
    position: [0, 0.38, 9.6],
  },
  {
    id: 'EXIT-WEST',
    label: 'West Courtyard Exit Door',
    shortLabel: 'West Exit',
    type: 'exit',
    building: 'Perimeter Ground Level',
    layerId: 'ground',
    position: [-17.2, 0.38, 0],
  },
  {
    id: 'EXIT-EAST',
    label: 'East Service Exit Door',
    shortLabel: 'East Exit',
    type: 'exit',
    building: 'Perimeter Ground Level',
    layerId: 'ground',
    position: [17.2, 0.38, 0],
  },
  {
    id: 'EXT-COURTYARD',
    label: 'South Campus Courtyard & Driveway (Outdoor)',
    shortLabel: 'South Courtyard',
    type: 'outdoor',
    building: 'Campus Outdoor Grounds',
    layerId: 'ground',
    position: [0, 0.38, 12.6],
  },

  // --- LEVEL 01 CORRIDORS & STAIRS ---
  {
    id: 'CORR-1-W',
    label: 'Level 01 West Corridor (LH-201 / CS Lab)',
    shortLabel: 'L1 West Corridor',
    type: 'corridor',
    building: 'UBDT Main Academic & Utility Complex',
    layerId: 'floor1',
    position: [-9.5, 4.18, 0],
  },
  {
    id: 'CORR-1-C',
    label: 'Level 01 Central Corridor (LH-302 / EC-101)',
    shortLabel: 'L1 Central Corridor',
    type: 'corridor',
    building: 'UBDT Main Academic & Utility Complex',
    layerId: 'floor1',
    position: [1.5, 4.18, 0],
  },
  {
    id: 'CORR-1-E',
    label: 'Level 01 East Landing Corridor',
    shortLabel: 'L1 East Corridor',
    type: 'corridor',
    building: 'UBDT Main Academic & Utility Complex',
    layerId: 'floor1',
    position: [8.5, 4.18, 0],
  },
  {
    id: 'STAIR-W-1',
    label: 'West Stairwell (Level 01)',
    shortLabel: 'West Stairs L1',
    type: 'stair',
    stairGroup: 'STAIR-W',
    building: 'UBDT Main Academic & Utility Complex',
    layerId: 'floor1',
    position: [-14.5, 4.18, 0],
  },
  {
    id: 'STAIR-E-1',
    label: 'East Stairwell (Level 01)',
    shortLabel: 'East Stairs L1',
    type: 'stair',
    stairGroup: 'STAIR-E',
    building: 'UBDT Main Academic & Utility Complex',
    layerId: 'floor1',
    position: [14.5, 4.18, 0],
  },

  // --- LEVEL 02 CORRIDORS & STAIRS ---
  {
    id: 'CORR-2-W',
    label: 'Level 02 West Corridor (Cybersecurity / Cloud Labs)',
    shortLabel: 'L2 West Corridor',
    type: 'corridor',
    building: 'UBDT Main Academic & Utility Complex',
    layerId: 'floor2',
    position: [-9.5, 7.98, 0],
  },
  {
    id: 'CORR-2-C',
    label: 'Level 02 Central Corridor (AI/ML & Cloud Lab)',
    shortLabel: 'L2 Central Corridor',
    type: 'corridor',
    building: 'UBDT Main Academic & Utility Complex',
    layerId: 'floor2',
    position: [1.5, 7.98, 0],
  },
  {
    id: 'CORR-2-E',
    label: 'Level 02 East Corridor (Auditorium)',
    shortLabel: 'L2 East Corridor',
    type: 'corridor',
    building: 'UBDT Main Academic & Utility Complex',
    layerId: 'floor2',
    position: [8.0, 7.98, 0],
  },
  {
    id: 'STAIR-W-2',
    label: 'West Stairwell (Level 02)',
    shortLabel: 'West Stairs L2',
    type: 'stair',
    stairGroup: 'STAIR-W',
    building: 'UBDT Main Academic & Utility Complex',
    layerId: 'floor2',
    position: [-14.5, 7.98, 0],
  },
  {
    id: 'STAIR-E-2',
    label: 'East Stairwell (Level 02)',
    shortLabel: 'East Stairs L2',
    type: 'stair',
    stairGroup: 'STAIR-E',
    building: 'UBDT Main Academic & Utility Complex',
    layerId: 'floor2',
    position: [14.5, 7.98, 0],
  },

  // --- LEVEL 03 (ROOF / ADMIN) CORRIDORS & STAIRS ---
  {
    id: 'CORR-3-W',
    label: 'Level 03 West Corridor (Central Library)',
    shortLabel: 'L3 West Corridor',
    type: 'corridor',
    building: 'UBDT Main Academic & Utility Complex',
    layerId: 'roof',
    position: [-8.0, 11.78, 0.5],
  },
  {
    id: 'CORR-3-C',
    label: 'Level 03 Central Concourse (Rooftop Deck)',
    shortLabel: 'L3 Central Corridor',
    type: 'corridor',
    building: 'UBDT Main Academic & Utility Complex',
    layerId: 'roof',
    position: [0, 11.78, 0.5],
  },
  {
    id: 'CORR-3-E',
    label: 'Level 03 East Corridor (SCADA NOC)',
    shortLabel: 'L3 East Corridor',
    type: 'corridor',
    building: 'UBDT Main Academic & Utility Complex',
    layerId: 'roof',
    position: [8.0, 11.78, 0.5],
  },
  {
    id: 'STAIR-W-3',
    label: 'West Stairwell (Level 03)',
    shortLabel: 'West Stairs L3',
    type: 'stair',
    stairGroup: 'STAIR-W',
    building: 'UBDT Main Academic & Utility Complex',
    layerId: 'roof',
    position: [-14.5, 11.78, 0],
  },
  {
    id: 'STAIR-E-3',
    label: 'East Stairwell (Level 03)',
    shortLabel: 'East Stairs L3',
    type: 'stair',
    stairGroup: 'STAIR-E',
    building: 'UBDT Main Academic & Utility Complex',
    layerId: 'roof',
    position: [14.5, 11.78, 0],
  },

  // --- DESIGNATED EMERGENCY ASSEMBLY POINTS ---
  {
    id: 'ASM-SOUTH',
    label: 'Assembly Point A — South Quadrangle Lawn',
    shortLabel: 'ASM-A (South)',
    type: 'assembly',
    building: 'Campus Safe Assembly Zone',
    layerId: 'ground',
    position: [0, 0.38, 17.5],
  },
  {
    id: 'ASM-WEST',
    label: 'Assembly Point B — West Parade Ground',
    shortLabel: 'ASM-B (West)',
    type: 'assembly',
    building: 'Campus Safe Assembly Zone',
    layerId: 'ground',
    position: [-23.5, 0.38, 0],
  },
  {
    id: 'ASM-NORTH',
    label: 'Assembly Point C — East Athletic Safe Apron',
    shortLabel: 'ASM-C (East)',
    type: 'assembly',
    building: 'Campus Safe Assembly Zone',
    layerId: 'ground',
    position: [23.5, 0.38, -2.5],
  },
];

function getLayerBaseY(layerId) {
  const layer = TWIN_LAYERS.find((l) => l.id === layerId);
  return layer ? layer.elevationY : 0;
}

const NODE_MAP = Object.fromEntries(CAMPUS_GRAPH_NODES.map((n) => [n.id, n]));

const RAW_EDGES = [
  // Ground Floor Horizontal & Room Connections
  ['SUB-01', 'CORR-G-W', 'walk'],
  ['UPS-01', 'CORR-G-C', 'walk'],
  ['SRV-01', 'CORR-G-E', 'walk'],
  ['BUS-01', 'CORR-G-C', 'walk'],
  ['BUS-01', 'EXIT-SOUTH', 'walk'],
  ['STAIR-W-0', 'CORR-G-W', 'walk'],
  ['CORR-G-W', 'CORR-G-C', 'walk'],
  ['CORR-G-C', 'CORR-G-E', 'walk'],
  ['CORR-G-E', 'STAIR-E-0', 'walk'],
  ['STAIR-W-0', 'EXIT-WEST', 'exit'],
  ['CORR-G-C', 'EXIT-SOUTH', 'exit'],
  ['STAIR-E-0', 'EXIT-EAST', 'exit'],
  ['EXIT-SOUTH', 'EXT-COURTYARD', 'outdoor'],
  ['EXT-COURTYARD', 'ASM-SOUTH', 'outdoor'],
  ['EXIT-WEST', 'ASM-WEST', 'outdoor'],
  ['EXIT-EAST', 'ASM-NORTH', 'outdoor'],

  // Level 01 Horizontal & Room Connections
  ['CR-101', 'CORR-1-W', 'walk'],
  ['CR-103', 'CORR-1-W', 'walk'],
  ['CR-102', 'CORR-1-C', 'walk'],
  ['CR-104', 'CORR-1-C', 'walk'],
  ['STAIR-W-1', 'CORR-1-W', 'walk'],
  ['CORR-1-W', 'CORR-1-C', 'walk'],
  ['CORR-1-C', 'CORR-1-E', 'walk'],
  ['CORR-1-E', 'STAIR-E-1', 'walk'],

  // Level 02 Horizontal & Room Connections
  ['VLSI-201', 'CORR-2-W', 'walk'],
  ['HV-203', 'CORR-2-W', 'walk'],
  ['ROB-202', 'CORR-2-C', 'walk'],
  ['SEM-204', 'CORR-2-E', 'walk'],
  ['STAIR-W-2', 'CORR-2-W', 'walk'],
  ['CORR-2-W', 'CORR-2-C', 'walk'],
  ['CORR-2-C', 'CORR-2-E', 'walk'],
  ['CORR-2-E', 'STAIR-E-2', 'walk'],

  // Level 03 (Roof/Admin) Horizontal & Room Connections
  ['ADM-301', 'CORR-3-W', 'walk'],
  ['RF-303', 'CORR-3-C', 'walk'],
  ['CTR-302', 'CORR-3-E', 'walk'],
  ['STAIR-W-3', 'CORR-3-W', 'walk'],
  ['CORR-3-W', 'CORR-3-C', 'walk'],
  ['CORR-3-C', 'CORR-3-E', 'walk'],
  ['CORR-3-E', 'STAIR-E-3', 'walk'],

  // Vertical Stairwell Shafts (West & East)
  ['STAIR-W-3', 'STAIR-W-2', 'stair'],
  ['STAIR-W-2', 'STAIR-W-1', 'stair'],
  ['STAIR-W-1', 'STAIR-W-0', 'stair'],
  ['STAIR-E-3', 'STAIR-E-2', 'stair'],
  ['STAIR-E-2', 'STAIR-E-1', 'stair'],
  ['STAIR-E-1', 'STAIR-E-0', 'stair'],
];

function euclideanDistance(a, b) {
  const dx = a.position[0] - b.position[0];
  const dy = a.position[1] - b.position[1];
  const dz = a.position[2] - b.position[2];
  return Math.sqrt(dx * dx + dy * dy + dz * dz);
}

export const CAMPUS_GRAPH_EDGES = RAW_EDGES.map(([from, to, kind]) => {
  const nodeA = NODE_MAP[from];
  const nodeB = NODE_MAP[to];
  const distance = nodeA && nodeB ? Number(euclideanDistance(nodeA, nodeB).toFixed(2)) : 5;
  return {
    id: `${from}__${to}`,
    from,
    to,
    kind,
    distance,
  };
});

// Build adjacency lookup
const ADJACENCY = {};
for (const node of CAMPUS_GRAPH_NODES) {
  ADJACENCY[node.id] = [];
}
for (const edge of CAMPUS_GRAPH_EDGES) {
  if (ADJACENCY[edge.from] && ADJACENCY[edge.to]) {
    ADJACENCY[edge.from].push({ neighborId: edge.to, edge });
    ADJACENCY[edge.to].push({ neighborId: edge.from, edge });
  }
}

export function getEmergencyNode(nodeId) {
  return NODE_MAP[nodeId] || null;
}

export function getToggleableRouteNodes() {
  return CAMPUS_GRAPH_NODES.filter(
    (n) => n.type === 'corridor' || n.type === 'stair' || n.type === 'exit' || n.type === 'outdoor'
  );
}

export function getSelectableOriginNodes() {
  return CAMPUS_GRAPH_NODES.filter((n) => n.type === 'room' || n.type === 'outdoor');
}

export function getAssemblyPointNodes() {
  return CAMPUS_GRAPH_NODES.filter((n) => n.type === 'assembly');
}

/**
 * Evaluates a Fire Emergency scenario into origin, configurable propagation zones,
 * blocked pathways, infrastructure impact, and zone classification colors.
 */
export function evaluateEmergencyScenario({
  scenarioType = 'Fire',
  originId = 'CR-103',
  severity = 'High',
  description = '',
  propagationHops = 2,
  manualBlockedIds = [],
  evacuationStartId = null,
}) {
  const originNode = NODE_MAP[originId] || NODE_MAP['CR-103'];
  const startId = NODE_MAP[evacuationStartId] ? evacuationStartId : originNode.id;

  const hops = Math.max(1, Math.min(3, Number(propagationHops) || 1));
  const autoBlockedSet = new Set();
  const affectedSet = new Set();

  // BFS helper to find nearby connected nodes based on configurable hop radius
  const bfsSpread = (seedId, maxHops, { sameFloorOnly = false, includeRooms = true } = {}) => {
    const seed = NODE_MAP[seedId];
    if (!seed) return [];
    const visited = new Set([seedId]);
    const queue = [{ id: seedId, depth: 0 }];
    const discovered = [];

    while (queue.length > 0) {
      const { id, depth } = queue.shift();
      if (depth >= maxHops) continue;
      for (const { neighborId } of ADJACENCY[id] || []) {
        if (visited.has(neighborId)) continue;
        const nb = NODE_MAP[neighborId];
        if (!nb || nb.type === 'assembly') continue;
        if (sameFloorOnly && nb.layerId !== seed.layerId) continue;
        visited.add(neighborId);
        if (includeRooms || nb.type !== 'room') {
          discovered.push({ id: neighborId, depth: depth + 1, node: nb });
        }
        queue.push({ id: neighborId, depth: depth + 1 });
      }
    }
    return discovered;
  };

  // Fire Emergency propagation across nearby rooms and connected corridors
  const sameFloorOnly = severity === 'Low' || severity === 'Moderate';
  const spread = bfsSpread(originNode.id, hops, { sameFloorOnly, includeRooms: true });
  for (const item of spread) {
    affectedSet.add(item.id);
  }
  // Critical fire spreads smoke hazard to vertical stair landing above origin's corridor
  if (severity === 'Critical' && hops >= 2) {
    const floorOrder = ['ground', 'floor1', 'floor2', 'roof'];
    const idx = floorOrder.indexOf(originNode.layerId);
    if (idx >= 0 && idx + 1 < floorOrder.length) {
      const nextLayer = floorOrder[idx + 1];
      CAMPUS_GRAPH_NODES.filter(
        (n) => n.layerId === nextLayer && (n.type === 'corridor' || n.type === 'stair')
      ).forEach((n) => affectedSet.add(n.id));
    }
  }

  // Merge user-blocked corridors/stairs/exits; origin is never colored grey
  const manualBlockedSet = new Set(manualBlockedIds);
  const blockedSet = new Set([...autoBlockedSet, ...manualBlockedSet]);
  blockedSet.delete(originNode.id);

  // If a node is blocked, don't duplicate it in affectedSet
  for (const bId of blockedSet) {
    affectedSet.delete(bId);
  }
  affectedSet.delete(originNode.id);

  // Calculate evacuation routes from startId to all assembly points
  const routing = calculateEvacuationRoutes({
    startNodeId: startId,
    originId: originNode.id,
    blockedNodeIds: Array.from(blockedSet),
    affectedNodeIds: Array.from(affectedSet),
  });

  // Assign zone classification for every node in the campus graph
  const nodeStates = {};
  const routeNodeSet = new Set(routing.primaryRoute?.nodeIds || []);
  for (const node of CAMPUS_GRAPH_NODES) {
    if (node.id === originNode.id) {
      nodeStates[node.id] = 'ORIGIN'; // RED
    } else if (blockedSet.has(node.id)) {
      nodeStates[node.id] = 'BLOCKED'; // GREY
    } else if (affectedSet.has(node.id)) {
      nodeStates[node.id] = 'AFFECTED'; // ORANGE
    } else if (node.type === 'assembly' || routeNodeSet.has(node.id)) {
      nodeStates[node.id] = 'EVAC_SAFE'; // GREEN
    } else {
      nodeStates[node.id] = 'SAFE'; // GREEN
    }
  }

  // Collect affected Campus Crew room & resource metadata
  const affectedRooms = CAMPUS_GRAPH_NODES.filter(
    (n) =>
      n.type === 'room' &&
      (n.id === originNode.id || affectedSet.has(n.id) || blockedSet.has(n.id))
  );

  const affectedResourceIds = Array.from(
    new Set(affectedRooms.flatMap((r) => r.linkedResourceIds || []))
  );

  const availableExits = CAMPUS_GRAPH_NODES.filter(
    (n) => n.type === 'exit' && !blockedSet.has(n.id) && n.id !== originNode.id
  );
  const blockedExits = CAMPUS_GRAPH_NODES.filter(
    (n) => n.type === 'exit' && blockedSet.has(n.id)
  );

  const scenarioMeta = EMERGENCY_SCENARIOS[0];

  return {
    scenarioType: 'Fire',
    scenarioMeta,
    originNode,
    evacuationStartNode: NODE_MAP[startId],
    severity,
    description:
      description.trim() ||
      `Simulated fire incident localized at ${originNode.shortLabel} (${severity} severity).`,
    propagationHops: hops,
    autoBlockedIds: Array.from(autoBlockedSet),
    manualBlockedIds: Array.from(manualBlockedSet),
    blockedNodeIds: Array.from(blockedSet),
    affectedNodeIds: Array.from(affectedSet),
    nodeStates,
    affectedRooms,
    affectedResourceIds,
    availableExits,
    blockedExits,
    routes: routing.routes,
    primaryRoute: routing.primaryRoute,
    alternativeRoutes: routing.alternativeRoutes,
    allRoutesBlocked: routing.routes.length === 0,
  };
}

/**
 * Dijkstra-based Evacuation Route Engine.
 * Evaluates safest & shortest routes from startNodeId to each designated Assembly Point,
 * strictly excluding blocked corridors/stairs/exits and penalizing potentially affected (ORANGE)
 * or origin-reentry paths so safe (GREEN) corridors are always preferred when available.
 */
export function calculateEvacuationRoutes({
  startNodeId = 'CR-103',
  originId = null,
  blockedNodeIds = [],
  affectedNodeIds = [],
}) {
  const startNode = NODE_MAP[startNodeId];
  if (!startNode) {
    return { routes: [], primaryRoute: null, alternativeRoutes: [] };
  }

  const blockedSet = new Set(blockedNodeIds);
  const affectedSet = new Set(affectedNodeIds);
  const assemblyNodes = getAssemblyPointNodes();

  const runDijkstra = ({ avoidAffected = false }) => {
    const dist = {};
    const rawDist = {};
    const prev = {};
    const visited = new Set();

    for (const node of CAMPUS_GRAPH_NODES) {
      dist[node.id] = Infinity;
      rawDist[node.id] = Infinity;
    }
    dist[startNodeId] = 0;
    rawDist[startNodeId] = 0;

    while (true) {
      let currentId = null;
      let bestCost = Infinity;
      for (const node of CAMPUS_GRAPH_NODES) {
        if (!visited.has(node.id) && dist[node.id] < bestCost) {
          bestCost = dist[node.id];
          currentId = node.id;
        }
      }
      if (!currentId || bestCost === Infinity) break;
      visited.add(currentId);

      for (const { neighborId, edge } of ADJACENCY[currentId] || []) {
        if (visited.has(neighborId)) continue;
        // Never traverse blocked nodes
        if (blockedSet.has(neighborId)) continue;
        // Never walk *back into* the emergency origin from another room
        if (originId && neighborId === originId && neighborId !== startNodeId) continue;
        // In strict safe pass, skip ORANGE affected nodes unless it's the starting room itself
        if (avoidAffected && affectedSet.has(neighborId) && neighborId !== startNodeId) continue;

        const stairPenalty = edge.kind === 'stair' ? 4.5 : 0;
        const cautionPenalty = affectedSet.has(neighborId) ? 35 : 0;
        const stepCost = edge.distance + stairPenalty + cautionPenalty;

        if (dist[currentId] + stepCost < dist[neighborId]) {
          dist[neighborId] = dist[currentId] + stepCost;
          rawDist[neighborId] = rawDist[currentId] + edge.distance;
          prev[neighborId] = currentId;
        }
      }
    }

    const found = [];
    for (const asm of assemblyNodes) {
      if (dist[asm.id] === Infinity) continue;
      const nodeIds = [];
      let curr = asm.id;
      while (curr) {
        nodeIds.unshift(curr);
        curr = prev[curr];
      }
      if (nodeIds[0] !== startNodeId) continue;

      const nodes = nodeIds.map((id) => NODE_MAP[id]);
      const affectedCount = nodeIds.filter(
        (id) => id !== startNodeId && affectedSet.has(id)
      ).length;
      const exitUsed = nodes.find((n) => n.type === 'exit') || null;
      const stairUsed = nodes.find((n) => n.type === 'stair') || null;
      const totalMeters = Number(rawDist[asm.id].toFixed(1));
      // Typical brisk evacuation pace ~1.25 m/s plus ~8s per stair flight
      const stairTransitions = nodes.filter(
        (n, i) => i > 0 && n.type === 'stair' && nodes[i - 1].type === 'stair'
      ).length;
      const estimatedSeconds = Math.max(8, Math.round(totalMeters / 1.25 + stairTransitions * 8));

      found.push({
        id: `route_${asm.id}_${avoidAffected ? 'safe' : 'fallback'}`,
        assemblyPoint: asm,
        exitUsed,
        stairUsed: stairUsed ? stairUsed.stairGroup : 'Ground Level Direct',
        nodeIds,
        nodes,
        points: nodes.map((n) => n.position),
        totalMeters,
        estimatedSeconds,
        safetyRating: affectedCount === 0 ? 'Clear Safe Route' : 'Caution (Near Affected Zone)',
        affectedHopsCount: affectedCount,
        score: dist[asm.id],
        instructions: buildStepInstructions(nodes, affectedSet),
      });
    }

    return found.sort((a, b) => a.score - b.score);
  };

  // Prefer strictly safe (GREEN) routes first, then include caution-annotated fallbacks to any assembly point not yet reached
  const safeRoutes = runDijkstra({ avoidAffected: true });
  const fallbackRoutes = runDijkstra({ avoidAffected: false });

  const mergedByAsm = new Map();
  for (const r of safeRoutes) {
    mergedByAsm.set(r.assemblyPoint.id, r);
  }
  for (const r of fallbackRoutes) {
    if (!mergedByAsm.has(r.assemblyPoint.id)) {
      mergedByAsm.set(r.assemblyPoint.id, r);
    }
  }

  const routes = Array.from(mergedByAsm.values()).sort((a, b) => {
    if (a.affectedHopsCount === 0 && b.affectedHopsCount > 0) return -1;
    if (b.affectedHopsCount === 0 && a.affectedHopsCount > 0) return 1;
    return a.score - b.score;
  });

  return {
    routes,
    primaryRoute: routes[0] || null,
    alternativeRoutes: routes.slice(1),
  };
}

function buildStepInstructions(nodes, affectedSet) {
  const steps = [];
  for (let i = 0; i < nodes.length; i++) {
    const curr = nodes[i];
    const next = nodes[i + 1];
    const caution = affectedSet.has(curr.id) ? ' [Proceed with caution — near affected zone]' : '';

    if (i === 0) {
      steps.push(`Start at ${curr.shortLabel}${next ? ` and exit toward ${next.shortLabel}` : ''}.`);
    } else if (curr.type === 'stair') {
      if (next && next.type === 'stair') {
        steps.push(`Descend ${curr.stairGroup === 'STAIR-W' ? 'West' : 'East'} Stairwell from ${curr.layerId.toUpperCase()} to ${next.layerId.toUpperCase()}.${caution}`);
      } else if (next) {
        steps.push(`Exit stairwell onto ${next.shortLabel}.${caution}`);
      }
    } else if (curr.type === 'exit') {
      steps.push(`Evacuate building via ${curr.label}.${caution}`);
    } else if (curr.type === 'assembly') {
      steps.push(`Arrive at designated safe zone: ${curr.label}.`);
    } else {
      steps.push(`Proceed through ${curr.shortLabel}${next ? ` toward ${next.shortLabel}` : ''}.${caution}`);
    }
  }
  return steps;
}
