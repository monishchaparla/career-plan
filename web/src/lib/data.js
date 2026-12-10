// Default content. Every value here is editable in Settings; this is only the first-run seed.
// Prices are rough Vizag estimates (Dec 2026): edit to what your shop charges.

export const DEFAULT_SETTINGS = {
  profile: { name: '', age: 19, heightCm: 183, weightKg: 74, activity: 1.45, goal: 'bulk', kcalAdjust: 0 },
  day: {
    wake: '06:00', sleep: '22:00', planStart: '08:00', planEnd: '20:00',
    gymStart: '16:20', gymMin: 105, gymDays: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
    meals: [
      { name: 'Breakfast', at: '07:00', min: 15, detail: 'Oats + PB + banana, 3 boiled eggs.' },
      { name: 'Lunch', at: '12:20', min: 30, detail: 'Mess rice + curd + carried soya/egg side.' },
      { name: 'Pre-gym snack', at: '16:00', min: 15, detail: 'Banana + roasted chana or PB.' },
      { name: 'Dinner', at: '18:05', min: 30, detail: 'Cook soya/egg bhurji, eat with mess rice.' },
    ],
    fillers: ['DSA', 'CS core', 'Build (project / AI)'],
    skinAM: '06:15', skinPM: '21:30',
  },
  // From "3/4 B.Tech (CSE) II Sem" timetable, w.e.f. 07-12-2026, room A03.
  classes: {
    Mon: [{ start: '09:00', end: '10:40', subj: 'ML' }, { start: '10:40', end: '12:20', subj: 'CNS / OOSE', lab: true }, { start: '13:30', end: '15:10', subj: 'OOSE' }, { start: '15:10', end: '16:00', subj: 'NCC/NSS or self-study', self: true }],
    Tue: [{ start: '09:00', end: '10:40', subj: 'CNS' }, { start: '10:40', end: '12:20', subj: 'CNS / OOSE', lab: true }, { start: '13:30', end: '15:10', subj: 'ES' }, { start: '15:10', end: '16:00', subj: 'NCC/NSS or self-study', self: true }],
    Wed: [{ start: '09:00', end: '10:40', subj: 'CNS' }, { start: '10:40', end: '12:20', subj: 'ML' }, { start: '13:30', end: '15:10', subj: 'ML / ES', lab: true }, { start: '15:10', end: '16:00', subj: 'NCC/NSS or self-study', self: true }],
    Thu: [{ start: '09:00', end: '10:40', subj: 'ES' }, { start: '10:40', end: '12:20', subj: 'CC' }, { start: '13:30', end: '15:10', subj: 'Self-study / library', self: true }, { start: '15:10', end: '16:00', subj: 'NCC/NSS or self-study', self: true }],
    Fri: [{ start: '09:00', end: '10:40', subj: 'OOSE' }, { start: '10:40', end: '12:20', subj: 'ML / ES', lab: true }, { start: '13:30', end: '15:10', subj: 'CC' }, { start: '15:10', end: '16:00', subj: 'NCC/NSS or self-study', self: true }],
    Sat: [{ start: '09:00', end: '10:40', subj: 'Remedial classes' }, { start: '10:40', end: '12:20', subj: 'Self-study / library', self: true }, { start: '13:30', end: '16:00', subj: 'Swachh Bharat' }],
    Sun: [],
  },
  exams: [], // [{subj:'ML', date:'2027-04-20'}] - add from academic calendar
  examLead: 14,
  budgetWeek: 1000,
  fixedWeeklyCost: 150, // oil, salt, masala, onions, tomatoes - bought regardless
  notify: false,
};

// 3-2 subjects with syllabus units (AU CSE, w.e.f. 2022-23).
export const SUBJECTS = [
  { code: 'CS3201', name: 'OOSE', book: 'Lethbridge & Laganiere, OOSE: Practical Software Development using UML and Java', units: ['Intro, software process models', 'Requirements engineering', 'UML & use-case modelling', 'Class, interaction, state, activity diagrams', 'Design principles, design patterns, architecture patterns (MVC etc.)', 'Software testing & QA', 'Project management, cost estimation'] },
  { code: 'CS3202', name: 'ML', book: 'Alpaydin, Introduction to Machine Learning (3e)', units: ['Supervised learning, VC dim, PAC', 'Bayesian decision theory', 'Parametric methods, bias-variance', 'Multivariate methods, PCA/LDA/SVD', 'Clustering, k-means, EM', 'Non-parametric methods, KNN', 'Decision trees, assessing classifiers', 'Linear discrimination, SVM, kernels'] },
  { code: 'CS3203', name: 'CNS', book: 'Atul Kahate, Cryptography and Network Security', units: ['Security concepts, attacks', 'Number theory: modular arithmetic, Fermat/Euler, CRT', 'Classical ciphers, DES, AES, RC4', 'RSA, hashes, MAC, digital signatures', 'Key management, Diffie-Hellman, PKI', 'Email & IP security (PGP, IPsec)', 'SSL/TLS, SET, GSM/3G security', 'Firewalls, IDS, VPN, network attacks'] },
  { code: 'CS3204', name: 'CC', book: 'Hwang, Fox, Dongarra - Distributed and Cloud Computing', units: ['Computing paradigms, distributed models', 'Cloud service & deployment models', 'Virtualization: CPU, memory, I/O', 'GAE, AWS, Azure; SOA, REST, pub-sub', 'Storage: GFS, HDFS, Chubby, NoSQL, BigTable', 'Case studies'] },
  { code: 'CS3205', name: 'ES', book: 'David E. Simon, An Embedded Software Primer', units: ['Embedded hardware, interrupts, shared data', 'Software architectures (RR, FQS, RTOS)', 'RTOS tasks, semaphores', 'Inter-task communication', 'RTOS design issues', 'Dev tools, debugging'] },
  { code: 'LABS', name: 'Labs', book: 'Lab manuals', units: ['OOSE lab project: SRS, design doc, test spec', 'ML lab: R EDA + regression', 'ML lab: WEKA classify/cluster/apriori', 'CNS lab: ciphers, DES/AES/RSA in Java', 'CNS lab: Wireshark, tcpdump, snort', 'ES lab: MSP430/8051/Arduino'] },
];

// Placement roadmap: SDE core + AI edge. Diagnostic score >= 70% on an area marks its basics done.
export const ROADMAP = [
  { phase: 'Week 1 (Dec 9-15)', items: ['Take diagnostic', 'Install software (Resources)', 'GitHub + LeetCode + LinkedIn profiles', 'Resume v1 into vault'] },
  { phase: 'Dec-Feb: foundations', items: ['C++ basics + STL', 'Python basics', 'Arrays & strings', 'Hashing', 'Two pointers & sliding window', 'Recursion & backtracking', 'Sorting & binary search', 'Linked list', 'Stack & queue', 'OOP (with OOSE)', 'SQL + DBMS basics', 'Git & Linux (Missing Semester)', 'Project 1: full-stack + RAG app', 'Apply: summer internships (startups / mid-size)'] },
  { phase: 'Mar-Apr: core', items: ['Trees & BST', 'Heaps', 'Graphs: BFS/DFS, shortest paths, MST', 'Dynamic programming', 'Greedy', 'OS: processes, threads, scheduling, memory', 'CN: TCP/IP, HTTP, DNS (with CNS)', 'Project 2: agentic AI app, deployed', 'Docker + one cloud (with CC)'] },
  { phase: 'May-Jul: internship + interviews', items: ['Internship', 'LLD: SOLID + design patterns', 'HLD basics: caching, DB scaling, queues', 'Tries, segment tree, advanced DP', 'Mock interviews weekly', 'Contest rating push', 'Resume v2'] },
  { phase: 'Aug-Oct: placements', items: ['Company-wise question sheets', 'Aptitude + CS core revision', 'Off-campus applications daily', 'Behavioural stories (STAR)'] },
];

export const DIAGNOSTIC = {
  'C++ / programming': [
    ['What does `vector<int> v(5);` contain?', 'Five zeros'],
    ['Pass by reference vs value?', 'Reference passes the original object; value copies it'],
    ['Time complexity of `std::sort`?', 'O(n log n)'],
  ],
  'DSA basics': [
    ['Find duplicate in array fastest?', 'Hash set, O(n)'],
    ['Binary search precondition?', 'Sorted (monotonic) data'],
    ['Stack vs queue order?', 'LIFO vs FIFO'],
  ],
  'DSA advanced': [
    ['Shortest path, non-negative weights?', 'Dijkstra'],
    ['When is DP valid?', 'Overlapping subproblems + optimal substructure'],
    ['Detect cycle in directed graph?', 'DFS with recursion stack / Kahn topo sort'],
  ],
  'DBMS / SQL': [
    ['INNER vs LEFT JOIN?', 'LEFT keeps unmatched left rows'],
    ['What is 3NF?', 'No transitive dependency on key'],
    ['ACID?', 'Atomicity, Consistency, Isolation, Durability'],
  ],
  'OS': [
    ['Process vs thread?', 'Threads share address space'],
    ['Deadlock conditions?', 'Mutual exclusion, hold and wait, no preemption, circular wait'],
    ['Paging solves?', 'External fragmentation'],
  ],
  'Networks': [
    ['TCP vs UDP?', 'Reliable ordered vs connectionless'],
    ['What does DNS do?', 'Name to IP resolution'],
    ['TLS handshake gives?', 'Authenticated key exchange for encryption'],
  ],
  'AI / ML': [
    ['Bias-variance tradeoff?', 'Simple model underfits, complex overfits'],
    ['What is RAG?', 'Retrieve relevant docs, add to LLM prompt'],
    ['Precision vs recall?', 'TP/(TP+FP) vs TP/(TP+FN)'],
  ],
};

// Push / Pull / Legs x2. Start loads conservative; app raises them as you hit reps.
export const GYM_SPLIT = [
  { day: 'Push', ex: [['Bench press', 3, 8, 30], ['Overhead press', 3, 8, 20], ['Incline DB press', 3, 10, 12], ['Lateral raise', 3, 15, 5], ['Triceps pushdown', 3, 12, 15]] },
  { day: 'Pull', ex: [['Lat pulldown', 3, 10, 35], ['Seated cable row', 3, 10, 35], ['DB row', 3, 10, 14], ['Face pull', 3, 15, 10], ['DB curl', 3, 12, 8]] },
  { day: 'Legs', ex: [['Squat', 3, 8, 40], ['Romanian deadlift', 3, 10, 40], ['Leg press', 3, 12, 80], ['Leg curl', 3, 12, 20], ['Calf raise', 3, 15, 30], ['Neck flexion/extension (light)', 2, 15, 2.5]] },
];

// No fridge, induction + kadai + pan. Protein/kcal per serving, approximate.
export const RECIPES = [
  { name: 'Soya bhurji', protein: 30, kcal: 330, how: '60 g soya chunks: boil 8 min in kadai, squeeze, crumble. Fry onion, tomato, masala in 1 tsp oil, add soya, 5 min.' },
  { name: 'Egg bhurji (3 eggs)', protein: 19, kcal: 260, how: 'Pan, 1 tsp oil, onion + chilli, crack 3 eggs, stir 3 min, salt + pepper.' },
  { name: 'Boiled eggs (4)', protein: 25, kcal: 310, how: 'Kadai, water to cover, boil 10 min. Keep shells on; eat same day.' },
  { name: 'PB banana oats', protein: 20, kcal: 520, how: '80 g oats cooked in water 4 min, add 2 tbsp peanut butter + 1 banana.' },
  { name: 'Besan chilla (2)', protein: 18, kcal: 380, how: '80 g besan + water + onion + spices, thin batter, pan-fry 2 per side.' },
  { name: 'Sattu drink', protein: 10, kcal: 200, how: '50 g sattu in water, lemon, salt, jeera. No cooking.' },
  { name: 'Roasted chana + peanuts', protein: 15, kcal: 330, how: '40 g each, onion, lemon, salt. No cooking.' },
  { name: 'Moong dal + soya', protein: 28, kcal: 380, how: '50 g moong dal + 30 g soya, 3 cups water, kadai 20 min, tadka.' },
  { name: 'Egg soya curry', protein: 35, kcal: 450, how: '3 boiled eggs + 40 g boiled soya in onion-tomato gravy, 10 min.' },
];

// Mess items: kcal only (protein not counted, per your rule).
export const MESS = [
  { name: 'Mess rice (1 plate ~250 g)', kcal: 325 },
  { name: 'Mess rice (1 katori ~150 g)', kcal: 195 },
  { name: 'Mess curd (1 katori)', kcal: 100 },
  { name: 'Mess sambar (1 katori)', kcal: 130 },
];

// Weekly grocery candidates. protein = grams per unit; max = units per week.
export const PANTRY = [
  { name: 'Eggs (6)', price: 42, protein: 36, kcal: 430, max: 6, keep: 'Room temp, cool shelf, use within 7 days' },
  { name: 'Soya chunks 200 g', price: 45, protein: 104, kcal: 690, max: 2, keep: 'Dry, airtight' },
  { name: 'Peanuts 500 g', price: 80, protein: 125, kcal: 2840, max: 1, keep: 'Airtight jar' },
  { name: 'Roasted chana 500 g', price: 70, protein: 100, kcal: 1850, max: 1, keep: 'Airtight jar' },
  { name: 'Sattu 500 g', price: 80, protein: 100, kcal: 1800, max: 1, keep: 'Airtight' },
  { name: 'Besan 500 g', price: 55, protein: 110, kcal: 1940, max: 1, keep: 'Airtight' },
  { name: 'Moong dal 500 g', price: 70, protein: 120, kcal: 1740, max: 1, keep: 'Airtight' },
  { name: 'Oats 1 kg', price: 170, protein: 130, kcal: 3890, max: 1, keep: 'Airtight' },
  { name: 'Bananas (6)', price: 40, protein: 7, kcal: 630, max: 3, keep: 'Hang, 3-4 days' },
];

// Brands to consider. No ratings stored on purpose: check current rating on Amazon/Flipkart before buying.
export const PRODUCTS = [
  { item: 'Oats', candidates: 'Pintola, Saffola, Quaker (plain rolled, no masala)' },
  { item: 'Peanut butter', candidates: 'Pintola, MyFitness, Alpino (unsweetened, high protein)' },
  { item: 'Soya chunks', candidates: 'Nutrela, Fortune' },
  { item: 'Besan / sattu', candidates: 'Tata Sampann, local chakki' },
  { item: 'Whey (optional, when budget allows)', candidates: 'Look for lab-tested (Trustified / Labdoor certified) brands' },
];

export const SKIN = {
  am: ['Gentle or salicylic face wash', 'Azelaic acid gel (thin layer)', 'Oil-free gel moisturizer', 'Sunscreen SPF 50 PA+++ (2 fingers)'],
  pm: ['Gentle face wash', 'Wait 15-20 min, skin fully dry', 'Tretinoin pea-size (skip if irritated)', 'Moisturizer'],
  body: ['Neem soap shower after gym', 'Change pillow cover twice a week', 'Water 3+ L'],
  owned: ['Tretinoin', 'Azelaic acid gel', 'Salicylic acid face wash', 'Khadi neem soap'],
  essentials: ['Sunscreen', 'Moisturizer', 'Gentle face wash'],
  notes: 'Tretinoin makes skin sun-sensitive: sunscreen every morning. Do not stack salicylic wash + tretinoin the same night if it stings. Tretinoin should come from a dermatologist; see one for active cystic acne.',
};

export const RESOURCES = {
  books: [
    'DSA: Striver A2Z sheet or NeetCode 150 (free), CLRS as reference',
    'CS core: Galvin OS concepts; Kurose-Ross Networking; Korth DBMS (or free GFG notes)',
    'System design: System Design Primer (GitHub, free); "Designing Data-Intensive Applications" (buy, May)',
    'AI: Andrej Karpathy "Neural Networks: Zero to Hero" (free); "Hands-On ML" by Geron',
    '3-2 textbooks: see each subject in Plan',
  ],
  software: [
    'Both laptops: VS Code, Git, Python 3.12+ (uv), Node LTS, Chrome',
    'C++: MSYS2 g++ (or WSL2 Ubuntu)',
    'Java JDK 21 (OOSE + CNS lab)',
    'R + RStudio, WEKA (ML lab)',
    'Wireshark, nmap (CNS lab; only on your own network)',
    'Arduino IDE (ES lab)',
    'Docker Desktop, Postman, DBeaver + PostgreSQL',
    'Acer Nitro V15 (stronger GPU): NVIDIA driver, CUDA PyTorch, Ollama for local LLMs',
    'Asus Vivobook OLED: reading, notes, light coding',
  ],
  sites: [
    'LeetCode, Codeforces, GeeksforGeeks',
    'Missing Semester (MIT) for Git/Linux/shell',
    'roadmap.sh (backend, AI engineer)',
    'Job sources: LinkedIn, Wellfound, Internshala, Unstop, Naukri, Instahyre, Cutshort, YC Work at a Startup, company career pages',
  ],
};
