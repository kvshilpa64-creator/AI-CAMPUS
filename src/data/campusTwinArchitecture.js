// Source 1 3D Architectural Spatial Blueprint adapted for Campus Crew (UBDTCE Davangere)
// Maps 3D architectural levels, rooms, CSE subjects, equipment, and conduits to
// Campus Crew's live campusResources, timetables, complaints, and cascading simulation engine.

export const TWIN_LAYERS = [
  {
    id: 'ground',
    planeNumber: 'LEVEL 00',
    shortLabel: 'LEVEL 00',
    title: 'Programming Fundamentals & Introductory CSE',
    subtitle: 'Programming in C, Python Programming, Data Structures & OOP with Java',
    elevationY: 0,
    roomCount: 4,
    accentCode: 'CSE-FND-00',
  },
  {
    id: 'floor1',
    planeNumber: 'LEVEL 01',
    shortLabel: 'LEVEL 01',
    title: 'Core Computer Science Wing',
    subtitle: 'Algorithms, DBMS, Operating Systems, Computer Networks & Software Engineering',
    elevationY: 3.8,
    roomCount: 4,
    accentCode: 'CSE-CORE-01',
  },
  {
    id: 'floor2',
    planeNumber: 'LEVEL 02',
    shortLabel: 'LEVEL 02',
    title: 'Advanced Computing & AI Labs',
    subtitle: 'Artificial Intelligence, Machine Learning, Cloud Computing, Cybersecurity, Data Science & IoT',
    elevationY: 7.6,
    roomCount: 4,
    accentCode: 'CSE-ADV-02',
  },
  {
    id: 'roof',
    planeNumber: 'LEVEL 03',
    shortLabel: 'LEVEL 03',
    title: 'Research, Project & Emerging Technology Wing',
    subtitle: 'Project Work, Research & Development, Generative AI & Edge Systems',
    elevationY: 11.4,
    roomCount: 3,
    accentCode: 'CSE-RES-03',
  },
];

export const TWIN_ROOMS = [
  // --- GROUND FLOOR (LEVEL 00): PROGRAMMING FUNDAMENTALS & INTRODUCTORY CSE ---
  {
    id: 'SUB-01',
    name: 'LH-101 — Programming Fundamentals Hall',
    code: 'SUB-01',
    layerId: 'ground',
    category: 'Classroom',
    department: 'Department of Computer Science & Eng. (CSE)',
    semester: 'Sem 1',
    faculty: 'Dr. Rajeshwari M',
    subjects: ['Programming in C', 'Problem Solving Techniques'],
    capacity: '1,500 kVA Substation / 60 Foundation Seats',
    powerBusConnection: 'Grid Feeder 11kV / Primary Bus A & B',
    standardLoadKW: 340,
    criticality: 'CRITICAL',
    description:
      'Level 00 foundation classroom & power intake wing hosting first-year Programming in C and Problem Solving Techniques.',
    dimensions: { width: 11, depth: 7.5, height: 3.4 },
    position: [-9.5, 1.7, -4.5],
    equipment: [
      'Transformer T-01 (750kVA)',
      'Transformer T-02 (750kVA)',
      '11kV SF6 Breakers',
      'Bus Duct Riser A-01',
    ],
    linkedResourceIds: ['res_grid'],
    roomKeywords: ['substation', 'grid', 'bescom', '11kv', 'power', 'programming in c'],
  },
  {
    id: 'UPS-01',
    name: 'CS-LAB-01 — Python Programming Lab',
    code: 'UPS-01',
    layerId: 'ground',
    category: 'Laboratory',
    department: 'Department of Computer Science & Eng. (CSE)',
    semester: 'Sem 1',
    faculty: 'Prof. Sneha Patil',
    subjects: ['Python Programming', 'Python Programming Lab'],
    capacity: '250 kVA N+1 Backup / 48 Lab Workstations',
    powerBusConnection: 'Substation Bus B -> Static Bypass Switch',
    standardLoadKW: 85,
    criticality: 'CRITICAL',
    description:
      'Protected introductory computing lab on Level 00 supporting Python Programming practicals and backup power infrastructure.',
    dimensions: { width: 6.5, depth: 7.5, height: 3.4 },
    position: [0.5, 1.7, -4.5],
    equipment: [
      '250kVA Diesel Gen Interface',
      'APC Symmetra 160kVA',
      'LiFePO4 Rack Banks (6x)',
      'Fire Suppression FM-200',
    ],
    linkedResourceIds: ['res_ups'],
    roomKeywords: ['ups', 'generator', 'backup', 'battery', 'python'],
  },
  {
    id: 'SRV-01',
    name: 'CS-LAB-02 — Data Structures & Systems Lab',
    code: 'SRV-01',
    layerId: 'ground',
    category: 'Laboratory',
    department: 'Department of Computer Science & Eng. (CSE)',
    semester: 'Sem 3',
    faculty: 'Dr. Rajeshwari M',
    subjects: ['Data Structures', 'Computer Organization & Architecture'],
    capacity: '32 High-Density Racks / 60 Workstations (100 Gbps)',
    powerBusConnection: 'Dual Feed: Substation Bus A + UPS Bus',
    standardLoadKW: 110,
    criticality: 'CRITICAL',
    description:
      'Tier-III Campus Data Center & introductory computing lab hosting Data Structures and Computer Organization & Architecture.',
    dimensions: { width: 8.5, depth: 7.5, height: 3.4 },
    position: [9.5, 1.7, -4.5],
    equipment: [
      'Spine/Leaf Fabric Racks (8x)',
      'HPC Compute Cluster',
      'NetApp SAN Storage',
      'In-Row Precision Chiller',
    ],
    linkedResourceIds: ['res_server'],
    roomKeywords: ['server', 'data center', 'wifi', 'network', 'datacenter', 'data structures'],
  },
  {
    id: 'BUS-01',
    name: 'LH-102 — Java & Computing Foundations Bay',
    code: 'BUS-01',
    layerId: 'ground',
    category: 'Classroom',
    department: 'Department of Computer Science & Eng. (CSE)',
    semester: 'Sem 3',
    faculty: 'Prof. Kiran Kumar S',
    subjects: ['Object-Oriented Programming with Java', 'Discrete Mathematical Structures'],
    capacity: '6 Transit Bays / 75 Student Seminar Seats',
    powerBusConnection: 'Dedicated 415V Bus Feed D-3',
    standardLoadKW: 140,
    criticality: 'STANDARD',
    description:
      'Ground-level student bay & seminar hall hosting Object-Oriented Programming with Java and Discrete Mathematical Structures.',
    dimensions: { width: 28, depth: 7.5, height: 3.4 },
    position: [0, 1.7, 4.5],
    equipment: [
      'Drinking Water Cooler',
      'DC Fast Charger 60kW (x4)',
      'RFID Gate Sensor',
      'Bus Shelter Canopy',
    ],
    linkedResourceIds: ['res_grid'],
    roomKeywords: ['bus', 'transit', 'charger', 'cooler', 'java', 'oop'],
  },

  // --- FLOOR 1 (LEVEL 01): CORE COMPUTER SCIENCE SUBJECTS ---
  {
    id: 'CR-101',
    name: 'LH-201 — Core CS Algorithms & DBMS Hall',
    code: 'CR-101',
    layerId: 'floor1',
    category: 'Classroom',
    department: 'Department of Computer Science & Eng. (CSE)',
    semester: 'Sem 4 / Sem 5',
    faculty: 'Dr. Rajeshwari M & Prof. Sneha Patil',
    subjects: ['Design and Analysis of Algorithms', 'Database Management Systems'],
    capacity: '75 Tiered Student Seats',
    powerBusConnection: 'Riser Shaft A -> Panel LP-1A',
    standardLoadKW: 18,
    criticality: 'STANDARD',
    description:
      'Primary CSE lecture hall (LH-201) hosting Design and Analysis of Algorithms and Database Management Systems.',
    dimensions: { width: 9.5, depth: 7.2, height: 3.2 },
    position: [-9.5, 1.6, 4.6],
    equipment: [
      'HVAC Air Diffuser',
      'Dual Laser Projector',
      'Instructor Smart Podium',
      'Tiered Student Desks',
    ],
    linkedResourceIds: ['room_lh201'],
    roomKeywords: ['lh-201', 'lh201', 'cr-101', 'projector', 'cs block', 'algorithms', 'dbms'],
  },
  {
    id: 'CR-102',
    name: 'LH-302 — Operating Systems & Networks Hall',
    code: 'CR-102',
    layerId: 'floor1',
    category: 'Classroom',
    department: 'Department of CSE & Information Science (ISE)',
    semester: 'Sem 5',
    faculty: 'Prof. Sneha Patil',
    subjects: ['Operating Systems', 'Computer Networks'],
    capacity: '70 Tiered Student Seats',
    powerBusConnection: 'Riser Shaft A -> Panel LP-1B',
    standardLoadKW: 19,
    criticality: 'STANDARD',
    description:
      'Acoustically isolated CSE/ISE lecture hall (LH-302) for Operating Systems and Computer Networks.',
    dimensions: { width: 9.5, depth: 7.2, height: 3.2 },
    position: [1.5, 1.6, 4.6],
    equipment: [
      'HVAC Split Zone B',
      'Ultra-Short Throw Display',
      'Demonstration Bench',
      'Tiered Student Desks',
    ],
    linkedResourceIds: ['room_lh302'],
    roomKeywords: ['lh-302', 'lh302', 'cr-102', 'is wing', 'operating systems', 'networks'],
  },
  {
    id: 'CR-103',
    name: 'CS-LAB-103 — Core Systems & DBMS Lab',
    code: 'CR-103',
    layerId: 'floor1',
    category: 'Laboratory',
    department: 'Department of Computer Science & Eng. (CSE)',
    semester: 'Sem 5',
    faculty: 'Prof. Kiran Kumar S',
    subjects: ['DBMS & SQL Laboratory', 'Operating Systems & Systems Programming Lab'],
    capacity: '60 Workstations with Gigabit LAN',
    powerBusConnection: 'Riser Shaft B -> Clean Power Panel CP-1A',
    standardLoadKW: 48,
    criticality: 'MEDIUM',
    description:
      'Core CSE computational laboratory hosting DBMS & SQL practicals and Operating Systems & Systems Programming lab sessions.',
    dimensions: { width: 9.5, depth: 7.2, height: 3.2 },
    position: [-9.5, 1.6, -4.6],
    equipment: [
      'Ceiling Cassette AC',
      'Dual-Desk Modules (16 units)',
      'Instructor Console',
      'Gigabit Wall Ports',
    ],
    linkedResourceIds: ['room_lab_cs1'],
    roomKeywords: ['microprocessor', 'ai lab', 'cr-103', 'lab_cs1', 'sql', 'systems lab'],
  },
  {
    id: 'CR-104',
    name: 'LH-204 — Software Engineering & Automata Hall',
    code: 'CR-104',
    layerId: 'floor1',
    category: 'Classroom',
    department: 'Department of Computer Science & Eng. (CSE)',
    semester: 'Sem 5',
    faculty: 'Prof. Kiran Kumar S',
    subjects: ['Software Engineering', 'Theory of Computation'],
    capacity: '70 Student Seats',
    powerBusConnection: 'Riser Shaft B -> Clean Power Panel CP-1B',
    standardLoadKW: 24,
    criticality: 'MEDIUM',
    description:
      'Core CSE lecture hall hosting Software Engineering and Theory of Computation.',
    dimensions: { width: 9.5, depth: 7.2, height: 3.2 },
    position: [1.5, 1.6, -4.6],
    equipment: [
      'Digital Whiteboard 86"',
      'Modular Bench Desks (16 units)',
      'Instructor Station',
      'Surge Isolators',
    ],
    linkedResourceIds: ['room_ec101'],
    roomKeywords: ['ec-101', 'ec101', 'cr-104', 'software engineering', 'automata'],
  },

  // --- FLOOR 2 (LEVEL 02): ADVANCED COMPUTING SUBJECTS ---
  {
    id: 'VLSI-201',
    name: 'CS-LAB-201 — Cybersecurity & Network Security Lab',
    code: 'VLSI-201',
    layerId: 'floor2',
    category: 'Laboratory',
    department: 'Department of CSE — Advanced Security Wing',
    semester: 'Sem 6 / Sem 7',
    faculty: 'Prof. Kiran Kumar S',
    subjects: ['Cybersecurity', 'Cryptography & Network Security'],
    capacity: '32 Isolated Security Workstations',
    powerBusConnection: 'Riser Shaft B -> Clean Isolated Panel ISO-2A',
    standardLoadKW: 42,
    criticality: 'HIGH',
    description:
      'Sandboxed Level 02 security laboratory hosting Cybersecurity and Cryptography & Network Security practicals.',
    dimensions: { width: 9.5, depth: 7.2, height: 3.2 },
    position: [-9.5, 1.6, 4.6],
    equipment: [
      'Cleanroom Air Filter',
      'Precision CAD Workstations',
      'Logic Analyzers & Scopes',
      'ESD Workbench Units',
    ],
    linkedResourceIds: ['room_ec101'],
    roomKeywords: ['vlsi', 'ec-101', 'cybersecurity', 'security', 'cryptography'],
  },
  {
    id: 'ROB-202',
    name: 'CS-LAB-202 — Artificial Intelligence & ML Lab',
    code: 'ROB-202',
    layerId: 'floor2',
    category: 'Laboratory',
    department: 'Department of CSE — AI & ML Innovation Center',
    semester: 'Sem 5 / Sem 6',
    faculty: 'Dr. Rajeshwari M',
    subjects: ['Artificial Intelligence', 'Machine Learning'],
    capacity: '60 GPU & AI Compute Workstations',
    powerBusConnection: 'Riser Shaft A -> Power Panel PP-2B',
    standardLoadKW: 55,
    criticality: 'HIGH',
    description:
      'Advanced CSE & ISE GPU computing lab supporting Artificial Intelligence and Machine Learning experiments.',
    dimensions: { width: 9.5, depth: 7.2, height: 3.2 },
    position: [1.5, 1.6, 4.6],
    equipment: [
      'GPU Compute Workstations',
      'Cloud Sandbox Rack',
      'Electronics Workbenches',
      'Smart Project Evaluation Hub',
    ],
    linkedResourceIds: ['room_lab_cs1'],
    roomKeywords: ['robotics', 'ai lab', 'artificial intelligence', 'machine learning', 'ml'],
  },
  {
    id: 'HV-203',
    name: 'CS-LAB-203 — Cloud Computing & Data Science Lab',
    code: 'HV-203',
    layerId: 'floor2',
    category: 'Laboratory',
    department: 'Department of CSE — Cloud & Data Engineering Wing',
    semester: 'Sem 6 / Sem 7',
    faculty: 'Prof. Sneha Patil',
    subjects: ['Cloud Computing', 'Data Science'],
    capacity: '65 High-Memory Analytics Workstations',
    powerBusConnection: 'Direct High-Current Feeder HV-FEED-02',
    standardLoadKW: 80,
    criticality: 'HIGH',
    description:
      'High-compute Level 02 laboratory hosting Cloud Computing virtualization clusters and Data Science analytics pipelines.',
    dimensions: { width: 9.5, depth: 7.2, height: 3.2 },
    position: [-9.5, 1.6, -4.6],
    equipment: [
      'CAD/CAM Workstations',
      'Thermodynamics Test Rig',
      'CNC Prototyping Bay',
      'Fluid Mechanics Bench',
    ],
    linkedResourceIds: ['room_me104'],
    roomKeywords: ['me-104', 'me104', 'hv-203', 'cloud computing', 'data science'],
  },
  {
    id: 'SEM-204',
    name: 'UBDT Central Auditorium — IoT & Distributed Systems Hall',
    code: 'SEM-204',
    layerId: 'floor2',
    category: 'Classroom / Seminar Hall',
    department: 'Department of CSE & Academic Affairs',
    semester: 'Sem 6 / Sem 7',
    faculty: 'Prof. Kiran Kumar S',
    subjects: ['Internet of Things', 'Distributed Systems'],
    capacity: '200 – 1,200 Configurable Tiered Seats',
    powerBusConnection: 'Riser Shaft B -> Auditorium Distribution Board',
    standardLoadKW: 95,
    criticality: 'MEDIUM',
    description:
      'Configurable tiered auditorium hosting Internet of Things workshops, Distributed Systems lectures, and technical hackathons.',
    dimensions: { width: 12.5, depth: 7.2, height: 3.2 },
    position: [8, 1.6, -4.6],
    equipment: [
      'Auditorium AHU Chiller',
      'Audio Line-Array & Truss',
      'Presenter Stage & Lectern',
      'Control Booth Console',
    ],
    linkedResourceIds: ['res_auditorium'],
    roomKeywords: ['auditorium', 'seminar', 'convocation', 'sem-204', 'iot', 'distributed'],
  },

  // --- ROOF (LEVEL 03): RESEARCH, PROJECT & EMERGING TECHNOLOGY ---
  {
    id: 'ADM-301',
    name: 'CS-RES-301 — Central Digital Library & R&D Wing',
    code: 'ADM-301',
    layerId: 'roof',
    category: 'Laboratory / Research Wing',
    department: 'CSE Research & VTU Digital Archives',
    semester: 'Sem 7 / Sem 8',
    faculty: 'Dr. Rajeshwari M',
    subjects: ['Research and Development', 'Technical Seminar & Literature Survey'],
    capacity: '300 Reading Seats & Research Terminals',
    powerBusConnection: 'Riser Shaft B -> Admin Panel AP-3A',
    standardLoadKW: 42,
    criticality: 'HIGH',
    description:
      'Level 03 digital research library and council wing supporting final-year Research and Development and Technical Seminar reviews.',
    dimensions: { width: 11, depth: 7.5, height: 3.2 },
    position: [-8, 1.6, -2.5],
    equipment: [
      'Executive Boardroom Table',
      'VTU Digital Library Terminals',
      "Dean's Desk Suite",
      'Secure File Archives',
    ],
    linkedResourceIds: ['res_library'],
    roomKeywords: ['library', 'digital library', 'dean', 'admin', 'adm-301', 'research'],
  },
  {
    id: 'CTR-302',
    name: 'CS-PROJ-302 — Capstone Project & DevOps Hub',
    code: 'CTR-302',
    layerId: 'roof',
    category: 'Laboratory',
    department: 'CSE Capstone Projects & Systems Engineering',
    semester: 'Sem 7 / Sem 8',
    faculty: 'Prof. Sneha Patil',
    subjects: ['Project Work', 'DevOps & Site Reliability Engineering'],
    capacity: '12 Project Evaluation Pods / 24x7 Telemetry',
    powerBusConnection: 'Redundant Dual UPS Feeder NOC-A & NOC-B',
    standardLoadKW: 38,
    criticality: 'CRITICAL',
    description:
      'Level 03 project incubation & NOC command center hosting final-year Project Work and DevOps & Site Reliability Engineering.',
    dimensions: { width: 11, depth: 7.5, height: 3.2 },
    position: [8, 1.6, -2.5],
    equipment: [
      'Water & HVAC Telemetry Panel',
      'Curved SCADA Video Wall',
      'Operator Consoles (x4)',
      'Microwave Transceiver',
    ],
    linkedResourceIds: ['res_server'],
    roomKeywords: ['scada', 'noc', 'ctr-302', 'telemetry', 'project work', 'devops'],
  },
  {
    id: 'RF-303',
    name: 'CS-EMERG-303 — Emerging Technology & Edge Lab',
    code: 'RF-303',
    layerId: 'roof',
    category: 'Laboratory',
    department: 'CSE Emerging Technologies & Green Compute',
    semester: 'Sem 8',
    faculty: 'Prof. Kiran Kumar S',
    subjects: ['Deep Learning & Generative AI', 'Blockchain & Quantum Computing Foundations'],
    capacity: '50 kWp Solar PV / Edge Compute & RF Testbed',
    powerBusConnection: 'Grid Tie Inverter 50kW -> Substation Bus A',
    standardLoadKW: -38,
    criticality: 'CRITICAL',
    description:
      'Rooftop emerging technology testbed supporting Deep Learning & Generative AI and Blockchain & Quantum Computing Foundations.',
    dimensions: { width: 26, depth: 6, height: 2.2 },
    position: [0, 1.1, 4.5],
    equipment: [
      'Overhead Water Pump Manifold',
      'Monocrystalline PV Modules',
      'SMA String Inverters',
      'Microwave Dish & 5G Mast',
    ],
    linkedResourceIds: ['res_grid'],
    roomKeywords: ['solar', 'rooftop', 'rf-303', 'mast', 'generative ai', 'blockchain'],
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
