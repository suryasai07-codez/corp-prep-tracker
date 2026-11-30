const express = require('express');
const fs = require('fs/promises');
const path = require('path');
const crypto = require('crypto');

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const DB_PATH = path.join(__dirname, 'database.json');
const TMP_DB_PATH = path.join(__dirname, 'database.json.tmp');

const PILLARS = [
  'DSA',
  'Core CS',
  'Full-Stack & DevOps',
  'System Design',
  'Workplace & Career',
];

const PRIORITIES = ['High', 'Medium', 'Low'];
const STATUSES = ['Not Started', 'In Progress', 'Completed'];

let writeQueue = Promise.resolve();

function formatLocalDate(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function getYesterdayLocalDate(date = new Date()) {
  const yesterday = new Date(date.getFullYear(), date.getMonth(), date.getDate() - 1);
  return formatLocalDate(yesterday);
}

function addDaysToLocalDate(days) {
  const target = new Date();
  target.setDate(target.getDate() + days);
  return formatLocalDate(target);
}

function createSeedDatabase() {
  const now = new Date().toISOString();
  const seedTasks = [
    // 1. DSA
    {
      id: crypto.randomUUID(),
      title: 'Sliding Window & Two Pointers Mastery',
      pillar: 'DSA',
      priority: 'High',
      status: 'Completed',
      resourceUrl: 'https://neetcode.io/roadmap',
      targetDate: addDaysToLocalDate(-2),
      needsRevision: false,
      notes: 'Revise fixed vs. variable window templates. Must solve LeetCode 3, 76, 424, and 15 without hints.',
      createdAt: now,
      updatedAt: now,
    },
    {
      id: crypto.randomUUID(),
      title: 'Trees, BST & Graph Traversals (BFS/DFS)',
      pillar: 'DSA',
      priority: 'High',
      status: 'In Progress',
      resourceUrl: 'https://cp-algorithms.com/graph/breadth-first-search.html',
      targetDate: addDaysToLocalDate(5),
      needsRevision: true,
      notes: 'Focus on LCA, tree diameter, cycle detection in directed/undirected graphs, and Kahn’s topological sort.',
      createdAt: now,
      updatedAt: now,
    },
    {
      id: crypto.randomUUID(),
      title: 'Dynamic Programming: 1D, 2D & Knapsack Patterns',
      pillar: 'DSA',
      priority: 'High',
      status: 'Not Started',
      resourceUrl: 'https://takeuforward.org/dynamic-programming/striver-dp-series-dynamic-programming-problems/',
      targetDate: addDaysToLocalDate(12),
      needsRevision: false,
      notes: 'Convert recurrence -> memoization -> tabulation -> space optimization. Prioritize LIS, LCS, and Coin Change.',
      createdAt: now,
      updatedAt: now,
    },

    // 2. Core CS
    {
      id: crypto.randomUUID(),
      title: 'OS: Processes, Threads, Deadlocks & Virtual Memory',
      pillar: 'Core CS',
      priority: 'High',
      status: 'Completed',
      resourceUrl: 'https://pages.cs.wisc.edu/~remzi/OSTEP/',
      targetDate: addDaysToLocalDate(-1),
      needsRevision: true,
      notes: 'Review mutex vs. binary semaphore, Coffman deadlock conditions, thrashing, and TLB page-fault flow.',
      createdAt: now,
      updatedAt: now,
    },
    {
      id: crypto.randomUUID(),
      title: 'DBMS: Normalization, B+ Tree Indexing & ACID',
      pillar: 'Core CS',
      priority: 'High',
      status: 'In Progress',
      resourceUrl: 'https://use-the-index-luke.com/',
      targetDate: addDaysToLocalDate(6),
      needsRevision: false,
      notes: 'Practice complex SQL queries (window functions, self-joins) and explain isolation levels vs. phantom reads.',
      createdAt: now,
      updatedAt: now,
    },
    {
      id: crypto.randomUUID(),
      title: 'Computer Networks: TCP/IP, HTTP/HTTPS & DNS Flow',
      pillar: 'Core CS',
      priority: 'Medium',
      status: 'Not Started',
      resourceUrl: 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Overview',
      targetDate: addDaysToLocalDate(14),
      needsRevision: false,
      notes: 'Be ready to trace "What happens when you type a URL in the browser?" end-to-end including TLS handshake.',
      createdAt: now,
      updatedAt: now,
    },

    // 3. Full-Stack & DevOps
    {
      id: crypto.randomUUID(),
      title: 'Async JavaScript, Event Loop & Modern ES6+',
      pillar: 'Full-Stack & DevOps',
      priority: 'High',
      status: 'Completed',
      resourceUrl: 'https://javascript.info/async',
      targetDate: addDaysToLocalDate(-4),
      needsRevision: false,
      notes: 'Master microtask vs. macrotask queue, Promise combinators (all/allSettled/race), closures, and debouncing.',
      createdAt: now,
      updatedAt: now,
    },
    {
      id: crypto.randomUUID(),
      title: 'REST API Design, Auth (JWT/Sessions) & Security',
      pillar: 'Full-Stack & DevOps',
      priority: 'High',
      status: 'In Progress',
      resourceUrl: 'https://restfulapi.net/',
      targetDate: addDaysToLocalDate(4),
      needsRevision: true,
      notes: 'Cover idempotency, proper HTTP status codes, CORS, XSS/CSRF mitigations, and input schema validation.',
      createdAt: now,
      updatedAt: now,
    },
    {
      id: crypto.randomUUID(),
      title: 'Git Workflows, Docker Containers & CI/CD Basics',
      pillar: 'Full-Stack & DevOps',
      priority: 'Medium',
      status: 'Not Started',
      resourceUrl: 'https://docs.docker.com/get-started/',
      targetDate: addDaysToLocalDate(16),
      needsRevision: false,
      notes: 'Practice git rebase -i, resolving merge conflicts cleanly, multi-stage Dockerfiles, and GitHub Actions.',
      createdAt: now,
      updatedAt: now,
    },

    // 4. System Design
    {
      id: crypto.randomUUID(),
      title: 'OOPs & SOLID Principles in Production Code',
      pillar: 'System Design',
      priority: 'High',
      status: 'Completed',
      resourceUrl: 'https://refactoring.guru/design-patterns',
      targetDate: addDaysToLocalDate(-3),
      needsRevision: false,
      notes: 'Prepare real code examples for Dependency Inversion, Strategy, Singleton, and Observer patterns.',
      createdAt: now,
      updatedAt: now,
    },
    {
      id: crypto.randomUUID(),
      title: 'Caching Strategies, Redis & API Rate Limiting',
      pillar: 'System Design',
      priority: 'Medium',
      status: 'In Progress',
      resourceUrl: 'https://redis.io/docs/latest/',
      targetDate: addDaysToLocalDate(8),
      needsRevision: true,
      notes: 'Compare cache-aside vs. write-through, LRU/LFU eviction, cache stampede, and token-bucket rate limiting.',
      createdAt: now,
      updatedAt: now,
    },
    {
      id: crypto.randomUUID(),
      title: 'Load Balancing, Database Sharding & CAP Theorem',
      pillar: 'System Design',
      priority: 'Medium',
      status: 'Not Started',
      resourceUrl: 'https://github.com/donnemartin/system-design-primer',
      targetDate: addDaysToLocalDate(18),
      needsRevision: false,
      notes: 'Understand L4 vs. L7 load balancers, consistent hashing, read replicas, and CP vs. AP trade-offs.',
      createdAt: now,
      updatedAt: now,
    },

    // 5. Workplace & Career
    {
      id: crypto.randomUUID(),
      title: 'Flagship Portfolio Projects & Architecture READMEs',
      pillar: 'Workplace & Career',
      priority: 'High',
      status: 'In Progress',
      resourceUrl: 'https://www.makeareadme.com/',
      targetDate: addDaysToLocalDate(7),
      needsRevision: false,
      notes: 'Add architecture diagrams, problem-solution framing, local setup commands, and live deployment links.',
      createdAt: now,
      updatedAt: now,
    },
    {
      id: crypto.randomUUID(),
      title: 'ATS-Friendly 1-Page Tech Resume (XYZ Formula)',
      pillar: 'Workplace & Career',
      priority: 'High',
      status: 'Completed',
      resourceUrl: 'https://www.techinterviewhandbook.org/resume/',
      targetDate: addDaysToLocalDate(-5),
      needsRevision: true,
      notes: 'Rewrite bullets using "Accomplished [X] as measured by [Y], by doing [Z]". Keep skills concise and accurate.',
      createdAt: now,
      updatedAt: now,
    },
    {
      id: crypto.randomUUID(),
      title: 'STAR Behavioral Stories & Internship Outreach',
      pillar: 'Workplace & Career',
      priority: 'Low',
      status: 'Not Started',
      resourceUrl: 'https://www.techinterviewhandbook.org/behavioral-interview/',
      targetDate: addDaysToLocalDate(20),
      needsRevision: false,
      notes: 'Draft 6 STAR stories: technical conflict, production bug/failure, leadership, ambiguity, tight deadline, ownership.',
      createdAt: now,
      updatedAt: now,
    },
  ];

  return {
    tasks: seedTasks,
    streak: {
      count: 0,
      lastActiveDate: null,
    },
  };
}

function isValidHttpUrl(value) {
  if (!value) return true;
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

function isValidDateString(value) {
  if (!value) return true;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [y, m, d] = value.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return (
    dt.getUTCFullYear() === y &&
    dt.getUTCMonth() === m - 1 &&
    dt.getUTCDate() === d
  );
}

function validateTaskPayload(body, { partial = false } = {}) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return { valid: false, error: 'Request body must be a JSON object.' };
  }

  const sanitized = {};

  if (!partial || Object.prototype.hasOwnProperty.call(body, 'title')) {
    if (typeof body.title !== 'string') {
      return { valid: false, error: 'Topic title must be a string.' };
    }
    const title = body.title.trim();
    if (!title) {
      return { valid: false, error: 'Topic title is required.' };
    }
    if (title.length > 140) {
      return { valid: false, error: 'Topic title must be 140 characters or fewer.' };
    }
    sanitized.title = title;
  }

  if (!partial || Object.prototype.hasOwnProperty.call(body, 'pillar')) {
    if (!PILLARS.includes(body.pillar)) {
      return {
        valid: false,
        error: `Pillar must be one of: ${PILLARS.join(', ')}.`,
      };
    }
    sanitized.pillar = body.pillar;
  }

  if (!partial || Object.prototype.hasOwnProperty.call(body, 'priority')) {
    const priority = body.priority ?? 'Medium';
    if (!PRIORITIES.includes(priority)) {
      return {
        valid: false,
        error: `Priority must be one of: ${PRIORITIES.join(', ')}.`,
      };
    }
    sanitized.priority = priority;
  }

  if (!partial || Object.prototype.hasOwnProperty.call(body, 'status')) {
    const status = body.status ?? 'Not Started';
    if (!STATUSES.includes(status)) {
      return {
        valid: false,
        error: `Status must be one of: ${STATUSES.join(', ')}.`,
      };
    }
    sanitized.status = status;
  }

  if (!partial || Object.prototype.hasOwnProperty.call(body, 'resourceUrl')) {
    const rawUrl = body.resourceUrl ?? '';
    if (typeof rawUrl !== 'string') {
      return { valid: false, error: 'Resource URL must be a string.' };
    }
    const resourceUrl = rawUrl.trim();
    if (resourceUrl.length > 500) {
      return { valid: false, error: 'Resource URL must be 500 characters or fewer.' };
    }
    if (!isValidHttpUrl(resourceUrl)) {
      return { valid: false, error: 'Resource URL must start with http:// or https://.' };
    }
    sanitized.resourceUrl = resourceUrl;
  }

  if (!partial || Object.prototype.hasOwnProperty.call(body, 'targetDate')) {
    const rawDate = body.targetDate ?? '';
    if (typeof rawDate !== 'string') {
      return { valid: false, error: 'Target date must be a string.' };
    }
    const targetDate = rawDate.trim();
    if (!isValidDateString(targetDate)) {
      return { valid: false, error: 'Target date must be a valid YYYY-MM-DD date.' };
    }
    sanitized.targetDate = targetDate;
  }

  if (!partial || Object.prototype.hasOwnProperty.call(body, 'needsRevision')) {
    if (
      body.needsRevision !== undefined &&
      typeof body.needsRevision !== 'boolean'
    ) {
      return { valid: false, error: 'needsRevision must be a boolean.' };
    }
    sanitized.needsRevision = Boolean(body.needsRevision);
  }

  if (!partial || Object.prototype.hasOwnProperty.call(body, 'notes')) {
    const rawNotes = body.notes ?? '';
    if (typeof rawNotes !== 'string') {
      return { valid: false, error: 'Notes must be a string.' };
    }
    const notes = rawNotes.trim();
    if (notes.length > 2000) {
      return { valid: false, error: 'Notes must be 2000 characters or fewer.' };
    }
    sanitized.notes = notes;
  }

  return { valid: true, data: sanitized };
}

function advanceStreak(currentStreak) {
  const today = formatLocalDate();
  const yesterday = getYesterdayLocalDate();
  const prevCount =
    currentStreak && typeof currentStreak.count === 'number' && currentStreak.count >= 0
      ? Math.floor(currentStreak.count)
      : 0;
  const lastActive = currentStreak?.lastActiveDate ?? null;

  if (lastActive === today) {
    return {
      count: Math.max(prevCount, 1),
      lastActiveDate: today,
    };
  }

  if (lastActive === yesterday) {
    return {
      count: prevCount + 1,
      lastActiveDate: today,
    };
  }

  return {
    count: 1,
    lastActiveDate: today,
  };
}

function normalizeStreakForRead(streak) {
  const today = formatLocalDate();
  const yesterday = getYesterdayLocalDate();
  const count =
    streak && typeof streak.count === 'number' && streak.count >= 0
      ? Math.floor(streak.count)
      : 0;
  const lastActiveDate =
    streak && typeof streak.lastActiveDate === 'string' && isValidDateString(streak.lastActiveDate)
      ? streak.lastActiveDate
      : null;

  const isAlive = lastActiveDate === today || lastActiveDate === yesterday;
  return {
    count: isAlive ? count : 0,
    lastActiveDate,
  };
}

async function writeDatabase(db) {
  writeQueue = writeQueue.then(async () => {
    const payload = JSON.stringify(db, null, 2);
    await fs.writeFile(TMP_DB_PATH, payload, 'utf8');
    await fs.rename(TMP_DB_PATH, DB_PATH);
  });
  return writeQueue;
}

async function ensureDatabase() {
  try {
    const raw = await fs.readFile(DB_PATH, 'utf8');
    const parsed = JSON.parse(raw);
    if (!parsed || !Array.isArray(parsed.tasks)) {
      throw new Error('Malformed database structure');
    }
    return {
      tasks: parsed.tasks,
      streak: parsed.streak || { count: 0, lastActiveDate: null },
    };
  } catch (err) {
    if (err.code === 'ENOENT') {
      const seed = createSeedDatabase();
      await writeDatabase(seed);
      return seed;
    }
    throw err;
  }
}

app.use(express.json({ limit: '1mb' }));
app.use(express.static(path.join(__dirname, 'public')));

// GET /api/data - Return all tasks, streak, and pillars metadata
app.get('/api/data', async (req, res, next) => {
  try {
    const db = await ensureDatabase();
    res.json({
      tasks: db.tasks,
      streak: normalizeStreakForRead(db.streak),
      pillars: PILLARS,
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/tasks - Create a new topic
app.post('/api/tasks', async (req, res, next) => {
  try {
    const check = validateTaskPayload(req.body, { partial: false });
    if (!check.valid) {
      return res.status(400).json({ error: check.error });
    }

    const db = await ensureDatabase();
    const now = new Date().toISOString();
    const newTask = {
      id: crypto.randomUUID(),
      ...check.data,
      createdAt: now,
      updatedAt: now,
    };

    db.tasks.unshift(newTask);
    db.streak = advanceStreak(db.streak);
    await writeDatabase(db);

    res.status(201).json({
      task: newTask,
      streak: normalizeStreakForRead(db.streak),
    });
  } catch (err) {
    next(err);
  }
});

// PUT /api/tasks/:id - Update an existing topic (supports full or partial fields)
async function handleUpdateTask(req, res, next) {
  try {
    const { id } = req.params;
    const db = await ensureDatabase();
    const index = db.tasks.findIndex((t) => t.id === id);

    if (index === -1) {
      return res.status(404).json({ error: 'Topic not found.' });
    }

    const check = validateTaskPayload(req.body, { partial: true });
    if (!check.valid) {
      return res.status(400).json({ error: check.error });
    }

    if (Object.keys(check.data).length === 0) {
      return res.status(400).json({ error: 'No valid update fields provided.' });
    }

    const updatedTask = {
      ...db.tasks[index],
      ...check.data,
      id: db.tasks[index].id,
      createdAt: db.tasks[index].createdAt,
      updatedAt: new Date().toISOString(),
    };

    db.tasks[index] = updatedTask;
    db.streak = advanceStreak(db.streak);
    await writeDatabase(db);

    res.json({
      task: updatedTask,
      streak: normalizeStreakForRead(db.streak),
    });
  } catch (err) {
    next(err);
  }
}

app.put('/api/tasks/:id', handleUpdateTask);
app.patch('/api/tasks/:id', handleUpdateTask);

// DELETE /api/tasks/:id - Delete a topic
app.delete('/api/tasks/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    const db = await ensureDatabase();
    const index = db.tasks.findIndex((t) => t.id === id);

    if (index === -1) {
      return res.status(404).json({ error: 'Topic not found.' });
    }

    const [deletedTask] = db.tasks.splice(index, 1);
    await writeDatabase(db);

    res.json({
      deletedId: deletedTask.id,
      streak: normalizeStreakForRead(db.streak),
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/import - Restore backup JSON
app.post('/api/import', async (req, res, next) => {
  try {
    const body = req.body;
    if (!body || typeof body !== 'object' || !Array.isArray(body.tasks)) {
      return res.status(400).json({
        error: 'Invalid backup format. Expected a JSON object containing a "tasks" array.',
      });
    }

    if (body.tasks.length > 1000) {
      return res.status(400).json({ error: 'Backup exceeds maximum limit of 1000 topics.' });
    }

    const validatedTasks = [];
    const seenIds = new Set();
    const now = new Date().toISOString();

    for (let i = 0; i < body.tasks.length; i += 1) {
      const rawTask = body.tasks[i];
      const check = validateTaskPayload(rawTask, { partial: false });
      if (!check.valid) {
        return res.status(400).json({
          error: `Invalid task at index ${i}: ${check.error}`,
        });
      }

      let id =
        typeof rawTask.id === 'string' && rawTask.id.trim()
          ? rawTask.id.trim()
          : crypto.randomUUID();
      if (seenIds.has(id)) {
        id = crypto.randomUUID();
      }
      seenIds.add(id);

      validatedTasks.push({
        id,
        ...check.data,
        createdAt:
          typeof rawTask.createdAt === 'string' && !Number.isNaN(Date.parse(rawTask.createdAt))
            ? rawTask.createdAt
            : now,
        updatedAt:
          typeof rawTask.updatedAt === 'string' && !Number.isNaN(Date.parse(rawTask.updatedAt))
            ? rawTask.updatedAt
            : now,
      });
    }

    let importedStreak = { count: 0, lastActiveDate: null };
    if (body.streak && typeof body.streak === 'object') {
      const count =
        typeof body.streak.count === 'number' && Number.isFinite(body.streak.count) && body.streak.count >= 0
          ? Math.floor(body.streak.count)
          : 0;
      const lastActiveDate =
        typeof body.streak.lastActiveDate === 'string' &&
        isValidDateString(body.streak.lastActiveDate)
          ? body.streak.lastActiveDate
          : null;
      importedStreak = { count, lastActiveDate };
    }

    const db = {
      tasks: validatedTasks,
      streak: importedStreak,
    };

    await writeDatabase(db);

    res.json({
      tasks: db.tasks,
      streak: normalizeStreakForRead(db.streak),
      importedCount: db.tasks.length,
    });
  } catch (err) {
    next(err);
  }
});

// Malformed JSON error handler & fallback error handler
app.use((err, req, res, next) => {
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return res.status(400).json({ error: 'Malformed JSON in request body.' });
  }
  console.error('Server error:', err);
  res.status(500).json({ error: 'Internal server error.' });
});

async function startServer() {
  await ensureDatabase();
  app.listen(PORT, () => {
    console.log(`CorpPrep OS running at http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to initialize CorpPrep OS:', err);
  process.exit(1);
});
