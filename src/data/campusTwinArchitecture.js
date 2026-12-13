// Source 1 3D Architectural Spatial Blueprint adapted for Campus Crew (UBDTCE Davangere)
// Maps 3D architectural levels, rooms, equipment, and conduits to Campus Crew's
// live campusResources, timetables, complaints, and cascading simulation engine.

export const TWIN_LAYERS = [
  {
    id: 'ground',
    planeNumber: 'LEVEL 00',
    shortLabel: 'LEVEL 00',
    title: 'Infrastructure & Utility Core',
    subtitle: '11kV Substation / UPS / Server Datacenter / Transit Bay',
    elevationY: 0,
    roomCount: 4,
    accentCode: 'UTIL-00',
  },
  {
    id: 'floor1',
    planeNumber: 'LEVEL 01',
    shortLabel: 'LEVEL 01',
    title: 'Academic Wing & CS Lecture Halls',
    subtitle: 'AI (21CS51), DBMS (21CS53), ML (21IS52), OS (21IS54) & Digital Systems Lab (21CSL55)',
    elevationY: 3.8,
    roomCount: 4,
    accentCode: 'ACAD-01',
  },
  {
    id: 'floor2',
    planeNumber: 'LEVEL 02',
    shortLabel: 'LEVEL 02',
    title: 'Research, CS AI/Cloud & Engineering Labs',
    subtitle: 'AI/ML & Cloud Lab, VLSI (21EC52), CAD/CAM & Digital Twin (21ME53) & Auditorium',
    elevationY: 7.6,
    roomCount: 4,
    accentCode: 'LABS-02',
  },
  {
    id: 'roof',
    planeNumber: 'LEVEL 03',
    shortLabel: 'LEVEL 03',
    title: 'Library, Administration & Telemetry',
    subtitle: 'Central Digital Library, Campus SCADA NOC & Rooftop Solar/RF Array',
    elevationY: 11.4,
    roomCount: 3,
    accentCode: 'ADMN-03',
  },
];

export const TWIN_ROOMS = [
  // --- GROUND FLOOR (LEVEL 00) ---
  {
    id: 'SUB-01',
    name: 'Main 11kV Substation & HV Switchgear',
    code: 'SUB-01',
    layerId: 'ground',
    department: 'Electrical Works & Grid Infrastructure',
    subjects: ['Resilient Power Grids', 'Microgrid Protection'],
    capacity: '1,500 kVA (2x 750 kVA Transformers)',
    powerBusConnection: 'Grid Feeder 11kV / Primary Bus A & B',
    standardLoadKW: 340,
    criticality: 'CRITICAL',
    description:
      'Central campus power intake stepping down 11,000V BESCOM utility grid to 415V building distribution.',
    dimensions: { width: 11, depth: 7.5, height: 3.4 },
    position: [-9.5, 1.7, -4.5],
    equipment: [
      'Transformer T-01 (750kVA)',
      'Transformer T-02 (750kVA)',
      '11kV SF6 Breakers',
      'Bus Duct Riser A-01',
    ],
    linkedResourceIds: ['res_grid'],
    roomKeywords: ['substation', 'grid', 'bescom', '11kv', 'power'],
  },
  {
    id: 'UPS-01',
    name: 'Central UPS & 250kVA Generator Bank',
    code: 'UPS-01',
    layerId: 'ground',
    department: 'Emergency & Uninterruptible Power Systems',
    subjects: ['N+1 Redundancy & UPS Systems'],
    capacity: '250 kVA N+1 Modular Redundancy',
    powerBusConnection: 'Substation Bus B -> Static Bypass Switch',
    standardLoadKW: 85,
    criticality: 'CRITICAL',
    description:
      'Dual-conversion online UPS & 250kVA diesel generator backup sustaining critical CSE labs & server loads.',
    dimensions: { width: 6.5, depth: 7.5, height: 3.4 },
    position: [0.5, 1.7, -4.5],
    equipment: [
      '250kVA Diesel Gen Interface',
      'APC Symmetra 160kVA',
      'LiFePO4 Rack Banks (6x)',
      'Fire Suppression FM-200',
    ],
    linkedResourceIds: ['res_ups'],
    roomKeywords: ['ups', 'generator', 'backup', 'battery'],
  },
  {
    id: 'SRV-01',
    name: 'Campus Data Center & Wi-Fi Core',
    code: 'SRV-01',
    layerId: 'ground',
    department: 'Information Technology Infrastructure',
    subjects: ['Cloud Computing', 'Database Management (21CS53)', 'Operating Systems (21IS54)'],
    capacity: '32 High-Density Equipment Racks (100 Gbps)',
    powerBusConnection: 'Dual Feed: Substation Bus A + UPS Bus',
    standardLoadKW: 110,
    criticality: 'CRITICAL',
    description:
      'Tier-III server vault housing Campus Wi-Fi Core, ERP, cloud compute nodes, and in-row precision chillers.',
    dimensions: { width: 8.5, depth: 7.5, height: 3.4 },
    position: [9.5, 1.7, -4.5],
    equipment: [
      'Spine/Leaf Fabric Racks (8x)',
      'HPC Compute Cluster',
      'NetApp SAN Storage',
      'In-Row Precision Chiller',
    ],
    linkedResourceIds: ['res_server'],
    roomKeywords: ['server', 'data center', 'wifi', 'network', 'datacenter'],
  },
  {
    id: 'BUS-01',
    name: 'Campus Electric Bus Bay & Transit Depot',
    code: 'BUS-01',
    layerId: 'ground',
    department: 'Campus Logistics & Clean Mobility',
    subjects: ['Campus Smart Mobility & IoT Telemetry'],
    capacity: '6 Transit Busses / 4 Fast DC Chargers',
    powerBusConnection: 'Dedicated 415V Bus Feed D-3',
    standardLoadKW: 140,
    criticality: 'STANDARD',
    description:
      'Covered transit bay with DC fast charging stations, student water cooler, and shelter canopy.',
    dimensions: { width: 28, depth: 7.5, height: 3.4 },
    position: [0, 1.7, 4.5],
    equipment: [
      'Drinking Water Cooler',
      'DC Fast Charger 60kW (x4)',
      'RFID Gate Sensor',
      'Bus Shelter Canopy',
    ],
    linkedResourceIds: ['res_grid'],
    roomKeywords: ['bus', 'transit', 'charger', 'cooler'],
  },

  // --- FLOOR 1: ACADEMIC WING (LEVEL 01) ---
  {
    id: 'CR-101',
    name: 'LH-201 — CSE Theory Hall (AI & DBMS)',
    code: 'CR-101',
    layerId: 'floor1',
    department: 'Department of Computer Science & Eng. (CSE)',
    subjects: [
      'Artificial Intelligence (21CS51)',
      'Database Management (21CS53)',
      'Data Structures',
    ],
    capacity: '75 Tiered Student Seats',
    powerBusConnection: 'Riser Shaft A -> Panel LP-1A',
    standardLoadKW: 18,
    criticality: 'STANDARD',
    description:
      'Primary CSE 5th Sem lecture hall (LH-201) hosting Artificial Intelligence (21CS51), Database Management (21CS53), and Data Structures.',
    dimensions: { width: 9.5, depth: 7.2, height: 3.2 },
    position: [-9.5, 1.6, 4.6],
    equipment: [
      'HVAC Air Diffuser',
      'Dual Laser Projector',
      'Instructor Smart Podium',
      'Tiered Student Desks',
    ],
    linkedResourceIds: ['room_lh201'],
    roomKeywords: ['lh-201', 'lh201', 'cr-101', 'projector', 'cs block'],
  },
  {
    id: 'CR-102',
    name: 'LH-302 — ISE & CS Wing (ML & OS)',
    code: 'CR-102',
    layerId: 'floor1',
    department: 'Department of Information Science & Eng. (ISE)',
    subjects: [
      'Machine Learning (21IS52)',
      'Operating Systems (21IS54)',
      'Cloud Computing',
    ],
    capacity: '70 Tiered Student Seats',
    powerBusConnection: 'Riser Shaft A -> Panel LP-1B',
    standardLoadKW: 19,
    criticality: 'STANDARD',
    description:
      'Acoustically isolated lecture hall (LH-302) for Machine Learning (21IS52), Operating Systems (21IS54), and Cloud Computing.',
    dimensions: { width: 9.5, depth: 7.2, height: 3.2 },
    position: [1.5, 1.6, 4.6],
    equipment: [
      'HVAC Split Zone B',
      'Ultra-Short Throw Display',
      'Demonstration Bench',
      'Tiered Student Desks',
    ],
    linkedResourceIds: ['room_lh302'],
    roomKeywords: ['lh-302', 'lh302', 'cr-102', 'is wing'],
  },
  {
    id: 'CR-103',
    name: 'CS Microprocessor & AI Lab (21CSL55)',
    code: 'CR-103',
    layerId: 'floor1',
    department: 'Department of Computer Science & Eng. (CSE)',
    subjects: [
      'Digital Systems Lab (21CSL55)',
      'Artificial Intelligence (21CS51)',
      'Data Structures',
    ],
    capacity: '60 Workstations with Gigabit LAN',
    powerBusConnection: 'Riser Shaft B -> Clean Power Panel CP-1A',
    standardLoadKW: 48,
    criticality: 'MEDIUM',
    description:
      'Core CSE computational lab hosting Digital Systems Lab (21CSL55), AI practicals, and Data Structures lab work.',
    dimensions: { width: 9.5, depth: 7.2, height: 3.2 },
    position: [-9.5, 1.6, -4.6],
    equipment: [
      'Ceiling Cassette AC',
      'Dual-Desk Modules (16 units)',
      'Instructor Console',
      'Gigabit Wall Ports',
    ],
    linkedResourceIds: ['room_lab_cs1'],
    roomKeywords: ['microprocessor', 'ai lab', 'cr-103', 'lab_cs1'],
  },
  {
    id: 'CR-104',
    name: 'EC-101 — Digital Electronics & Embedded Hall',
    code: 'CR-104',
    layerId: 'floor1',
    department: 'Electronics, EEE & CSE Wing',
    subjects: [
      'VLSI Design (21EC52)',
      'Digital Electronics',
      'Embedded Systems',
    ],
    capacity: '70 Students / Embedded Bench Modules',
    powerBusConnection: 'Riser Shaft B -> Clean Power Panel CP-1B',
    standardLoadKW: 24,
    criticality: 'MEDIUM',
    description:
      'Configurable digital classroom (EC-101) for VLSI Design (21EC52), Digital Electronics, and Embedded Systems.',
    dimensions: { width: 9.5, depth: 7.2, height: 3.2 },
    position: [1.5, 1.6, -4.6],
    equipment: [
      'Digital Whiteboard 86"',
      'Modular Bench Desks (16 units)',
      'Instructor Station',
      'Surge Isolators',
    ],
    linkedResourceIds: ['room_ec101'],
    roomKeywords: ['ec-101', 'ec101', 'cr-104', 'ece block'],
  },

  // --- FLOOR 2: RESEARCH & LABS (LEVEL 02) ---
  {
    id: 'VLSI-201',
    name: 'VLSI Design & Embedded Systems Lab (21EC52)',
    code: 'VLSI-201',
    layerId: 'floor2',
    department: 'Electronics & Communication Eng. (ECE)',
    subjects: [
      'VLSI Design (21EC52)',
      'Embedded Systems',
      'Digital Electronics',
    ],
    capacity: '32 CAD Workstations / Clean Lab Zone',
    powerBusConnection: 'Riser Shaft B -> Clean Isolated Panel ISO-2A',
    standardLoadKW: 42,
    criticality: 'HIGH',
    description:
      'Semiconductor & CMOS VLSI Design (21EC52) lab with CAD workstations, logic analyzers, and embedded test benches.',
    dimensions: { width: 9.5, depth: 7.2, height: 3.2 },
    position: [-9.5, 1.6, 4.6],
    equipment: [
      'Cleanroom Air Filter',
      'Precision CAD Workstations',
      'Logic Analyzers & Scopes',
      'ESD Workbench Units',
    ],
    linkedResourceIds: ['room_ec101'],
    roomKeywords: ['vlsi', 'ec-101', 'ece'],
  },
  {
    id: 'ROB-202',
    name: 'CSE AI, Machine Learning & Cloud Lab',
    code: 'ROB-202',
    layerId: 'floor2',
    department: 'CSE & ISE Innovation Center',
    subjects: [
      'Artificial Intelligence (21CS51)',
      'Machine Learning (21IS52)',
      'Cloud Computing',
      'Database Management (21CS53)',
    ],
    capacity: '60 GPU & Cloud Workstations',
    powerBusConnection: 'Riser Shaft A -> Power Panel PP-2B',
    standardLoadKW: 55,
    criticality: 'HIGH',
    description:
      'Advanced CSE & ISE project lab supporting AI (21CS51), Machine Learning (21IS52), Cloud Computing, and DBMS project evaluations.',
    dimensions: { width: 9.5, depth: 7.2, height: 3.2 },
    position: [1.5, 1.6, 4.6],
    equipment: [
      'GPU Compute Workstations',
      'Cloud Sandbox Rack',
      'Electronics Workbenches',
      'Smart Project Evaluation Hub',
    ],
    linkedResourceIds: ['room_lab_cs1'],
    roomKeywords: ['robotics', 'ai lab', 'mechatronics', 'cloud', 'ml'],
  },
  {
    id: 'HV-203',
    name: 'ME-104 — CAD/CAM & Digital Twin Lab (21ME53)',
    code: 'HV-203',
    layerId: 'floor2',
    department: 'Mechanical & Civil Eng. (ME & CE)',
    subjects: [
      'CAD/CAM & Digital Twin (21ME53)',
      'Thermodynamics',
      'Fluid Mechanics',
    ],
    capacity: '65 Seats / CAD & Energy Research Zone',
    powerBusConnection: 'Direct High-Current Feeder HV-FEED-02',
    standardLoadKW: 80,
    criticality: 'HIGH',
    description:
      'Engineering bay housing ME-104 CAD/CAM & Digital Twin (21ME53) workstations, Thermodynamics rigs, and Fluid Mechanics apparatus.',
    dimensions: { width: 9.5, depth: 7.2, height: 3.2 },
    position: [-9.5, 1.6, -4.6],
    equipment: [
      'CAD/CAM Workstations',
      'Thermodynamics Test Rig',
      'CNC Prototyping Bay',
      'Fluid Mechanics Bench',
    ],
    linkedResourceIds: ['room_me104'],
    roomKeywords: ['me-104', 'me104', 'mech', 'cad', 'hv-203'],
  },
  {
    id: 'SEM-204',
    name: 'UBDT Central Auditorium & Seminar Hall',
    code: 'SEM-204',
    layerId: 'floor2',
    department: 'Dean of Academic Affairs',
    subjects: [
      'Davangere DevHack 2026',
      'React Three Fiber & Digital Twins',
      'VTU Technical Seminars',
    ],
    capacity: '200 – 1,200 Configurable Tiered Seats',
    powerBusConnection: 'Riser Shaft B -> Auditorium Distribution Board',
    standardLoadKW: 95,
    criticality: 'MEDIUM',
    description:
      'Configurable tiered auditorium supporting hackathons, technical seminars & VTU convocations.',
    dimensions: { width: 12.5, depth: 7.2, height: 3.2 },
    position: [8, 1.6, -4.6],
    equipment: [
      'Auditorium AHU Chiller',
      'Audio Line-Array & Truss',
      'Presenter Stage & Lectern',
      'Control Booth Console',
    ],
    linkedResourceIds: ['res_auditorium'],
    roomKeywords: ['auditorium', 'seminar', 'convocation', 'sem-204'],
  },

  // --- ROOF: ADMIN & NETWORK BACKBONE (LEVEL 03) ---
  {
    id: 'ADM-301',
    name: "Central Digital Library & Dean's Council Wing",
    code: 'ADM-301',
    layerId: 'roof',
    department: 'Academic Resources & Executive Admin',
    subjects: [
      'Artificial Intelligence (Russell & Norvig)',
      'Database System Concepts',
      'CMOS VLSI Design',
      'Engineering Thermodynamics',
    ],
    capacity: '300 Reading Seats & VTU Digital Archives',
    powerBusConnection: 'Riser Shaft B -> Admin Panel AP-3A',
    standardLoadKW: 42,
    criticality: 'HIGH',
    description:
      'Central Digital Library reading hall, VTU e-resource terminals, and executive council boardroom.',
    dimensions: { width: 11, depth: 7.5, height: 3.2 },
    position: [-8, 1.6, -2.5],
    equipment: [
      'Executive Boardroom Table',
      'VTU Digital Library Terminals',
      "Dean's Desk Suite",
      'Secure File Archives',
    ],
    linkedResourceIds: ['res_library'],
    roomKeywords: ['library', 'digital library', 'dean', 'admin', 'adm-301'],
  },
  {
    id: 'CTR-302',
    name: 'Campus Central SCADA & NOC Control Center',
    code: 'CTR-302',
    layerId: 'roof',
    department: 'Campus Operations & Energy Management',
    subjects: ['Operating Systems (21IS54)', 'Cloud Computing'],
    capacity: '12 Operators / 24x7 Continuous Watch',
    powerBusConnection: 'Redundant Dual UPS Feeder NOC-A & NOC-B',
    standardLoadKW: 38,
    criticality: 'CRITICAL',
    description:
      '24x7 mission control monitoring campus electrical feeders, HVAC chillers, and Wi-Fi core telemetry.',
    dimensions: { width: 11, depth: 7.5, height: 3.2 },
    position: [8, 1.6, -2.5],
    equipment: [
      'Water & HVAC Telemetry Panel',
      'Curved SCADA Video Wall',
      'Operator Consoles (x4)',
      'Microwave Transceiver',
    ],
    linkedResourceIds: ['res_server'],
    roomKeywords: ['scada', 'noc', 'ctr-302', 'telemetry'],
  },
  {
    id: 'RF-303',
    name: 'Rooftop Solar Array & Water/RF Deck',
    code: 'RF-303',
    layerId: 'roof',
    department: 'Green Energy, Water Tanks & Telecom',
    capacity: '50 kWp Solar PV / Overhead Water Tanks / RF Mast',
    powerBusConnection: 'Grid Tie Inverter 50kW -> Substation Bus A',
    standardLoadKW: -38,
    criticality: 'CRITICAL',
    description:
      'Rooftop utility deck housing solar PV panels, overhead water manifold, and campus 5G/Wi-Fi mast.',
    dimensions: { width: 26, depth: 6, height: 2.2 },
    position: [0, 1.1, 4.5],
    equipment: [
      'Overhead Water Pump Manifold',
      'Monocrystalline PV Modules',
      'SMA String Inverters',
      'Microwave Dish & 5G Mast',
    ],
    linkedResourceIds: ['res_grid'],
    roomKeywords: ['solar', 'rooftop', 'rf-303', 'mast'],
  },
];

export const TWIN_CONDUITS = [
  { id: 'PWR-FEED-SUB-UPS', type: 'POWER', points: [[-9.5, 0.4, -4.5], [-4.0, 0.4, -4.5], [0.5, 0.4, -4.5]] },
  { id: 'PWR-FEED-SUB-SRV', type: 'POWER', points: [[-9.5, 0.4, -4.5], [-9.5, 0.4, -7.5], [9.5, 0.4, -7.5], [9.5, 0.4, -4.5]] },
  { id: 'PWR-FEED-SUB-BUS', type: 'POWER', points: [[-9.5, 0.4, -4.5], [-9.5, 0.4, 0.5], [0.0, 0.4, 0.5], [0.0, 0.4, 4.5]] },
  { id: 'PWR-RISER-A', type: 'POWER', points: [[-9.5, 0.4, -4.5], [-4.5, 0.4, -4.5], [-4.5, 0.4, 0.0], [-4.5, 3.8, 0.0], [-4.5, 7.6, 0.0], [-4.5, 11.4, 0.0]] },
  { id: 'PWR-RISER-B', type: 'POWER', points: [[0.5, 0.4, -4.5], [4.5, 0.4, -4.5], [4.5, 0.4, 0.0], [4.5, 3.8, 0.0], [4.5, 7.6, 0.0], [4.5, 11.4, 0.0]] },
  { id: 'PWR-BRANCH-CR101', type: 'POWER', points: [[-4.5, 3.8, 0.0], [-9.5, 3.8, 0.0], [-9.5, 3.8, 4.6]] },
  { id: 'PWR-BRANCH-CR102', type: 'POWER', points: [[-4.5, 3.8, 0.0], [1.5, 3.8, 0.0], [1.5, 3.8, 4.6]] },
  { id: 'PWR-BRANCH-CR103', type: 'POWER', points: [[4.5, 3.8, 0.0], [-4.5, 3.8, 0.0], [-9.5, 3.8, 0.0], [-9.5, 3.8, -4.6]] },
  { id: 'PWR-BRANCH-CR104', type: 'POWER', points: [[4.5, 3.8, 0.0], [1.5, 3.8, 0.0], [1.5, 3.8, -4.6]] },
  { id: 'PWR-BRANCH-VLSI201', type: 'POWER', points: [[4.5, 7.6, 0.0], [-4.5, 7.6, 0.0], [-9.5, 7.6, 0.0], [-9.5, 7.6, 4.6]] },
  { id: 'PWR-BRANCH-ROB202', type: 'POWER', points: [[-4.5, 7.6, 0.0], [1.5, 7.6, 0.0], [1.5, 7.6, 4.6]] },
  { id: 'PWR-BRANCH-HV203', type: 'POWER', points: [[-4.5, 7.6, 0.0], [-9.5, 7.6, 0.0], [-9.5, 7.6, -4.6]] },
  { id: 'PWR-BRANCH-SEM204', type: 'POWER', points: [[4.5, 7.6, 0.0], [8.0, 7.6, 0.0], [8.0, 7.6, -4.6]] },
  { id: 'PWR-BRANCH-ADM301', type: 'POWER', points: [[4.5, 11.4, 0.0], [-8.0, 11.4, 0.0], [-8.0, 11.4, -2.5]] },
  { id: 'PWR-BRANCH-CTR302', type: 'POWER', points: [[4.5, 11.4, 0.0], [8.0, 11.4, 0.0], [8.0, 11.4, -2.5]] },
  { id: 'DATA-RISER-B', type: 'DATA', points: [[9.5, 0.8, -4.5], [5.0, 0.8, -4.5], [5.0, 0.8, -0.5], [5.0, 3.8, -0.5], [5.0, 7.6, -0.5], [5.0, 11.4, -0.5]] },
  { id: 'DATA-CR103', type: 'DATA', points: [[5.0, 3.8, -0.5], [-9.5, 3.8, -0.5], [-9.5, 3.8, -4.6]] },
  { id: 'DATA-VLSI201', type: 'DATA', points: [[5.0, 7.6, -0.5], [-9.5, 7.6, -0.5], [-9.5, 7.6, 4.6]] },
  { id: 'DATA-CTR302', type: 'DATA', points: [[5.0, 11.4, -0.5], [8.0, 11.4, -0.5], [8.0, 11.4, -2.5]] },
  { id: 'DATA-RF303', type: 'DATA', points: [[5.0, 11.4, -0.5], [0.0, 11.4, -0.5], [0.0, 11.4, 4.5]] },
];

const STATUS_PRIORITY = {
  Offline: 5,
  Degraded: 4,
  'Backup Power': 3,
  Recovered: 2,
  Operational: 1,
};

export function getLayerMeta(layerId) {
  return TWIN_LAYERS.find((l) => l.id === layerId) || TWIN_LAYERS[0];
}

export function getRoomMeta(roomId) {
  return TWIN_ROOMS.find((r) => r.id === roomId) || null;
}

/**
 * Resolves live Campus Crew operational status, linked resource nodes,
 * scheduled timetable slots, open complaints, and active Faculty/Lab scenario info
 * for a 3D architectural room.
 */
export function getLinkedCampusData(
  room,
  { simulationResources = [], timetables = [], complaints = [], scenarios = null } = {}
) {
  if (!room) {
    return {
      simStatus: 'Operational',
      impactReason: 'Normal operation',
      linkedResources: [],
      scheduledClasses: [],
      openComplaints: [],
      disruptedLectures: [],
      labFailureDetails: null,
    };
  }

  const linkedIds = new Set(room.linkedResourceIds || []);
  const linkedResources = simulationResources.filter((r) => linkedIds.has(r.id));

  let worstStatus = 'Operational';
  let impactReason = 'Normal operation';
  for (const res of linkedResources) {
    const st = res.simStatus || 'Operational';
    if ((STATUS_PRIORITY[st] || 0) > (STATUS_PRIORITY[worstStatus] || 0)) {
      worstStatus = st;
      impactReason = res.impactReason || 'Normal operation';
    }
  }

  const scheduledClasses = timetables.filter(
    (t) => t.status !== 'cancelled' && linkedIds.has(t.roomId)
  );

  const keywords = room.roomKeywords || [];
  const openComplaints = complaints.filter((c) => {
    if (c.status === 'Resolved') return false;
    const text = `${c.subject || ''} ${c.description || ''} ${c.category || ''}`.toLowerCase();
    return keywords.some((kw) => text.includes(kw));
  });

  // Faculty Absence details matching this room's linked classroom(s)
  const facSim = scenarios?.facultyAbsence;
  let disruptedLectures = [];
  if (facSim?.active) {
    if (facSim.recovered) {
      disruptedLectures = (facSim.plannedActions || [])
        .filter((a) => linkedIds.has(a.originalRoomId) || linkedIds.has(a.newRoomId))
        .map((a) => ({
          id: a.slotId,
          subject: a.subject,
          branch: a.branch,
          semester: a.semester,
          day: a.newDay,
          period: a.newPeriod,
          originalLecturerName: a.originalLecturerName,
          assignedLecturerName: a.newLecturerName,
          recovered: true,
        }));
    } else {
      disruptedLectures = (facSim.affectedClasses || [])
        .filter((c) => linkedIds.has(c.roomId))
        .map((c) => ({
          id: c.id,
          subject: c.subject,
          branch: c.branch,
          semester: c.semester,
          day: c.day,
          period: c.period,
          originalLecturerName: c.lecturerName,
          assignedLecturerName: null,
          recovered: false,
        }));
    }
  }

  // Laboratory Failure details matching this room's linked lab
  const labSim = scenarios?.labFailure;
  let labFailureDetails = null;
  if (labSim?.active && labSim.lab && linkedIds.has(labSim.lab.id)) {
    labFailureDetails = {
      labName: labSim.lab.name,
      failureType: labSim.failureType,
      recovered: labSim.recovered,
      affectedSessions: labSim.recovered ? [] : labSim.affectedClasses || [],
      plannedActions: labSim.plannedActions || [],
      equipmentAffected: room.equipment || [],
    };
  }

  return {
    simStatus: worstStatus,
    impactReason,
    linkedResources,
    scheduledClasses,
    openComplaints,
    disruptedLectures,
    labFailureDetails,
  };
}
