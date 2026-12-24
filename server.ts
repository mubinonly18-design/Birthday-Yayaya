import 'dotenv/config';
import express, { type NextFunction, type Request, type Response } from 'express';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

// Confine persistent data file strictly inside ./data/
const DATA_DIR = path.resolve(__dirname, 'data');
const STORE_PATH = path.resolve(DATA_DIR, 'store.json');

if (!STORE_PATH.startsWith(DATA_DIR + path.sep)) {
  throw new Error('Invalid store path configuration.');
}

interface StoredResponse {
  id: string;
  eventType: 'quiz' | 'gift_opened';
  choiceId:
    | 'excited_so'
    | 'excited_yes'
    | 'excited_no'
    | 'obviously'
    | 'ofcourse'
    | 'stillme'
    | 'gift_opened';
  choiceLabel: string;
  answeredAt: string;
  deviceHint: string;
}

interface StoreData {
  config: Record<string, unknown> | null;
  responses: StoredResponse[];
  adminPasswordHash: string | null;
  adminSalt: string | null;
}

const DEFAULT_STORE: StoreData = {
  config: null,
  responses: [],
  adminPasswordHash: null,
  adminSalt: null,
};

const ALLOWED_EVENTS: Record<string, { eventType: 'quiz' | 'gift_opened'; label: string }> = {
  excited_so: { eventType: 'quiz', label: 'Excited? → SO excited!! 🎉' },
  excited_yes: { eventType: 'quiz', label: 'Excited? → Obviously, yes! 😌' },
  excited_no: { eventType: 'quiz', label: 'Excited? → No (totally lying) 😏' },
  obviously: { eventType: 'quiz', label: 'Coolest? → Obviously me 💅' },
  ofcourse: { eventType: 'quiz', label: 'Coolest? → Me, of course! 🎀' },
  stillme: { eventType: 'quiz', label: 'Coolest? → Still me. Any doubts? 🙄' },
  gift_opened: { eventType: 'gift_opened', label: 'Opened the Birthday Gift 🎁' },
};

const MAX_RESPONSES = 200;
const SESSION_TTL_MS = 12 * 60 * 60 * 1000; // 12 hours

// In-memory active Bearer tokens (cleared on restart; never stored in localStorage)
const activeSessions = new Map<string, number>();

// Lightweight in-memory rate limit on login/setup attempts
const loginAttempts = new Map<string, { count: number; resetAt: number }>();

function checkRateLimit(ip: string): boolean {
  const now = Date.now();
  const entry = loginAttempts.get(ip);
  if (!entry || now > entry.resetAt) {
    loginAttempts.set(ip, { count: 1, resetAt: now + 5 * 60 * 1000 });
    return true;
  }
  if (entry.count >= 15) return false;
  entry.count += 1;
  return true;
}

function readStore(): StoreData {
  try {
    if (!fs.existsSync(STORE_PATH)) return { ...DEFAULT_STORE, responses: [] };
    const raw = fs.readFileSync(STORE_PATH, 'utf-8');
    const parsed = JSON.parse(raw) as Partial<StoreData>;
    return {
      config: parsed.config && typeof parsed.config === 'object' ? parsed.config : null,
      responses: Array.isArray(parsed.responses) ? parsed.responses : [],
      adminPasswordHash:
        typeof parsed.adminPasswordHash === 'string' ? parsed.adminPasswordHash : null,
      adminSalt: typeof parsed.adminSalt === 'string' ? parsed.adminSalt : null,
    };
  } catch {
    return { ...DEFAULT_STORE, responses: [] };
  }
}

function writeStore(data: StoreData): void {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const tempPath = `${STORE_PATH}.tmp`;
  fs.writeFileSync(tempPath, JSON.stringify(data, null, 2), 'utf-8');
  fs.renameSync(tempPath, STORE_PATH);
}

function hashPassword(password: string, saltHex: string): Buffer {
  return crypto.scryptSync(password, Buffer.from(saltHex, 'hex'), 64);
}

function verifyAgainstEnv(password: string, envPass: string): boolean {
  const a = crypto.createHash('sha256').update(password).digest();
  const b = crypto.createHash('sha256').update(envPass).digest();
  return crypto.timingSafeEqual(a, b);
}

function verifyStoredPassword(password: string, store: StoreData): boolean {
  const envPass = process.env.ADMIN_PASSWORD?.trim();
  if (envPass) {
    return verifyAgainstEnv(password, envPass);
  }
  if (!store.adminPasswordHash || !store.adminSalt) {
    return false;
  }
  const derived = hashPassword(password, store.adminSalt);
  const saved = Buffer.from(store.adminPasswordHash, 'hex');
  if (derived.length !== saved.length) return false;
  return crypto.timingSafeEqual(derived, saved);
}

function getBearerToken(req: Request): string | null {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return null;
  const token = header.slice(7).trim();
  return token.length > 0 ? token : null;
}

function isTokenValid(token: string | null): boolean {
  if (!token) return false;
  const expiresAt = activeSessions.get(token);
  if (!expiresAt) return false;
  if (Date.now() > expiresAt) {
    activeSessions.delete(token);
    return false;
  }
  return true;
}

function requireAdmin(req: Request, res: Response, next: NextFunction): void {
  const token = getBearerToken(req);
  if (!isTokenValid(token)) {
    res.status(401).json({ error: 'Unauthorized. Please log in to continue.' });
    return;
  }
  next();
}

function issueSession(): string {
  const token = crypto.randomBytes(32).toString('hex');
  activeSessions.set(token, Date.now() + SESSION_TTL_MS);
  return token;
}

function sanitizeDeviceHint(uaHeader: string | undefined): string {
  const ua = uaHeader ?? '';
  if (/android/i.test(ua)) return 'Android phone';
  if (/iphone|ipad|ipod/i.test(ua)) return 'iPhone / iPad';
  if (/windows/i.test(ua)) return 'Windows desktop';
  if (/macintosh|mac os/i.test(ua)) return 'Mac desktop';
  if (/linux/i.test(ua)) return 'Linux device';
  return 'Browser';
}

function isSafeAssetUrl(value: unknown): boolean {
  if (typeof value !== 'string') return false;
  if (value === '') return true;
  if (value.startsWith('/')) return true;
  if (value.startsWith('data:image/') || value.startsWith('data:audio/')) return true;
  if (/^https?:\/\//i.test(value)) return true;
  return false;
}

function sanitizeConfigInput(raw: unknown): Record<string, unknown> | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const input = raw as Record<string, unknown>;
  const safe: Record<string, unknown> = {};

  const strFields = [
    'birthdayGirlName',
    'senderName',
    'heroTitle',
    'heroSubtitle',
    'revealHeadline',
    'letterMessage',
    'letterDate',
    'robloxUsername',
    'paletteId',
    'customAccentColor',
    'customPinkColor',
    'fontPairingId',
    'customMusicName',
  ];
  for (const key of strFields) {
    if (typeof input[key] === 'string') {
      safe[key] = (input[key] as string).slice(0, key === 'letterMessage' ? 4000 : 300);
    }
  }

  const urlFields = ['profilePhoto', 'backgroundImage', 'cakeImage', 'robloxAvatar'];
  for (const key of urlFields) {
    if (typeof input[key] === 'string' && isSafeAssetUrl(input[key])) {
      safe[key] = input[key];
    }
  }

  if (input.customMusicDataUrl === null) {
    safe.customMusicDataUrl = null;
  } else if (
    typeof input.customMusicDataUrl === 'string' &&
    input.customMusicDataUrl.startsWith('data:audio/')
  ) {
    safe.customMusicDataUrl = input.customMusicDataUrl;
  }

  if (typeof input.musicVolume === 'number' && Number.isFinite(input.musicVolume)) {
    safe.musicVolume = Math.max(0, Math.min(1, input.musicVolume));
  }

  if (input.animations && typeof input.animations === 'object') {
    const a = input.animations as Record<string, unknown>;
    safe.animations = {
      balloons: Boolean(a.balloons),
      butterflies: Boolean(a.butterflies),
      sparkles: Boolean(a.sparkles),
      petals: Boolean(a.petals),
      fireworks: Boolean(a.fireworks),
      reducedMotion: Boolean(a.reducedMotion),
    };
  }

  if (Array.isArray(input.stickers)) {
    safe.stickers = input.stickers
      .slice(0, 20)
      .filter((s): s is Record<string, unknown> => Boolean(s) && typeof s === 'object')
      .filter((s) => isSafeAssetUrl(s.src))
      .map((s, idx) => ({
        id: typeof s.id === 'string' ? s.id.slice(0, 64) : `stk-${idx}`,
        label: typeof s.label === 'string' ? s.label.slice(0, 60) : 'Sticker',
        src: s.src as string,
        isDefaultWhiteBg: Boolean(s.isDefaultWhiteBg),
        isTransparentPng: Boolean(s.isTransparentPng),
        caption: typeof s.caption === 'string' ? s.caption.slice(0, 120) : '',
      }));
  }

  if (Array.isArray(input.robloxMemories)) {
    safe.robloxMemories = input.robloxMemories
      .slice(0, 12)
      .filter((m): m is Record<string, unknown> => Boolean(m) && typeof m === 'object')
      .filter((m) => isSafeAssetUrl(m.src))
      .map((m, idx) => ({
        id: typeof m.id === 'string' ? m.id.slice(0, 64) : `mem-${idx}`,
        src: m.src as string,
        title: typeof m.title === 'string' ? m.title.slice(0, 80) : 'Memory',
        caption: typeof m.caption === 'string' ? m.caption.slice(0, 200) : '',
        tag: typeof m.tag === 'string' ? m.tag.slice(0, 40) : 'Snapshot',
      }));
  }

  return safe;
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  // Generous limit to allow uploaded meme PNGs / short custom audio inside JSON config
  app.use(express.json({ limit: '10mb' }));

  // ================================================================
  // PUBLIC API (Visitor Card)
  // ================================================================

  app.get('/api/config', (_req: Request, res: Response) => {
    const store = readStore();
    res.json({ config: store.config });
  });

  app.post('/api/responses', (req: Request, res: Response) => {
    const choiceId = typeof req.body?.choiceId === 'string' ? req.body.choiceId : '';
    const allowed = ALLOWED_EVENTS[choiceId];
    if (!allowed) {
      res.status(400).json({ error: 'Invalid response option.' });
      return;
    }

    const store = readStore();
    const record: StoredResponse = {
      id: crypto.randomUUID(),
      eventType: allowed.eventType,
      choiceId: choiceId as StoredResponse['choiceId'],
      choiceLabel: allowed.label,
      answeredAt: new Date().toISOString(),
      deviceHint: sanitizeDeviceHint(req.headers['user-agent']),
    };

    store.responses = [record, ...store.responses].slice(0, MAX_RESPONSES);
    writeStore(store);
    res.status(201).json({ ok: true });
  });

  // ================================================================
  // ADMIN AUTH API (First-time setup or Password Login)
  // ================================================================

  app.get('/api/admin/status', (req: Request, res: Response) => {
    const store = readStore();
    const envControlled = Boolean(process.env.ADMIN_PASSWORD?.trim());
    const configured = envControlled || Boolean(store.adminPasswordHash && store.adminSalt);
    const authenticated = isTokenValid(getBearerToken(req));
    res.json({ configured, envControlled, authenticated });
  });

  app.post('/api/admin/setup', (req: Request, res: Response) => {
    const ip = req.ip ?? 'unknown';
    if (!checkRateLimit(ip)) {
      res.status(429).json({ error: 'Too many attempts. Please try again later.' });
      return;
    }

    const store = readStore();
    const envControlled = Boolean(process.env.ADMIN_PASSWORD?.trim());
    if (envControlled || (store.adminPasswordHash && store.adminSalt)) {
      res.status(409).json({ error: 'Admin password is already set. Please log in.' });
      return;
    }

    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    if (password.length < 4 || password.length > 128) {
      res.status(400).json({ error: 'Password must be between 4 and 128 characters.' });
      return;
    }

    const salt = crypto.randomBytes(16).toString('hex');
    store.adminSalt = salt;
    store.adminPasswordHash = hashPassword(password, salt).toString('hex');
    writeStore(store);

    const token = issueSession();
    res.status(201).json({ token });
  });

  app.post('/api/admin/login', (req: Request, res: Response) => {
    const ip = req.ip ?? 'unknown';
    if (!checkRateLimit(ip)) {
      res.status(429).json({ error: 'Too many attempts. Please wait a few minutes.' });
      return;
    }

    const store = readStore();
    const envControlled = Boolean(process.env.ADMIN_PASSWORD?.trim());
    if (!envControlled && (!store.adminPasswordHash || !store.adminSalt)) {
      res.status(409).json({ error: 'Admin password not configured yet.' });
      return;
    }

    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    if (!password || !verifyStoredPassword(password, store)) {
      res.status(401).json({ error: 'Incorrect password.' });
      return;
    }

    const token = issueSession();
    res.json({ token });
  });

  app.post('/api/admin/logout', (req: Request, res: Response) => {
    const token = getBearerToken(req);
    if (token) activeSessions.delete(token);
    res.json({ ok: true });
  });

  // ================================================================
  // PROTECTED ADMIN API
  // ================================================================

  app.get('/api/admin/responses', requireAdmin, (_req: Request, res: Response) => {
    const store = readStore();
    res.json({ responses: store.responses });
  });

  app.delete('/api/admin/responses', requireAdmin, (_req: Request, res: Response) => {
    const store = readStore();
    store.responses = [];
    writeStore(store);
    res.json({ ok: true });
  });

  app.put('/api/admin/config', requireAdmin, (req: Request, res: Response) => {
    const sanitized = sanitizeConfigInput(req.body?.config);
    if (!sanitized) {
      res.status(400).json({ error: 'Invalid customization payload.' });
      return;
    }
    const store = readStore();
    store.config = sanitized;
    writeStore(store);
    res.json({ ok: true, config: store.config });
  });

  app.post('/api/admin/reset', requireAdmin, (_req: Request, res: Response) => {
    const store = readStore();
    store.config = null;
    writeStore(store);
    res.json({ ok: true });
  });

  // ================================================================
  // FRONTEND SERVING (Vite dev middleware or dist/ static + SPA fallback)
  // ================================================================

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Birthday Wonderland server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
