import 'dotenv/config';
import compression from 'compression';
import crypto from 'crypto';
import express, { NextFunction, Request, Response } from 'express';
import fs from 'fs';
import helmet from 'helmet';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  collectAskJsonReply,
  formatSseChunk,
  handleAskStatus,
  prepareAskRequest,
  pruneAskStores,
} from './api/_lib/askHandler.js';
import {
  contactLimiter,
  githubLimiter,
  handleContactSubmission,
  handleGitHubActivity,
  handleHealth,
  HandlerResult,
} from './api/_lib/handlers.js';
import { sanitizeText, SlidingWindowRateLimiter } from './api/_lib/security.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const DATA_DIR = path.resolve(__dirname, 'data');
const ANALYTICS_FILE = path.join(DATA_DIR, 'analytics.json');
const OWNER_AUTH_FILE = path.join(DATA_DIR, 'owner-auth.json');

const SESSION_SECRET =
  process.env.ANALYTICS_SESSION_SECRET?.trim() || crypto.randomBytes(32).toString('hex');
const VISITOR_HASH_SALT = crypto.randomBytes(24).toString('hex');

// --- Rate limiters with bounded periodic cleanup ---
const globalApiLimiter = new SlidingWindowRateLimiter(6000);
const authRateLimiter = new SlidingWindowRateLimiter(3000);
const trackRateLimiter = new SlidingWindowRateLimiter(6000);

const pruneTimer = setInterval(() => {
  globalApiLimiter.prune(5 * 60 * 1000);
  authRateLimiter.prune(15 * 60 * 1000);
  trackRateLimiter.prune(5 * 60 * 1000);
  contactLimiter.prune(15 * 60 * 1000);
  pruneAskStores();
  githubLimiter.prune(5 * 60 * 1000);
}, 5 * 60 * 1000);
pruneTimer.unref();

// --- Analytics Persistence (Zero Fake Data) ---
type TrafficSource = 'Direct' | 'Instagram' | 'GitHub' | 'Search' | 'Other';
type DeviceCategory = 'Desktop' | 'Mobile' | 'Tablet';

interface DailyBucket {
  date: string;
  visitors: number;
  pageViews: number;
  seenHashes: string[];
}

interface AnalyticsStore {
  totalVisitors: number;
  totalPageViews: number;
  instagramReferrals: number;
  githubReferrals: number;
  sources: Record<TrafficSource, number>;
  devices: Record<DeviceCategory, number>;
  daily: DailyBucket[];
}

function createEmptyAnalytics(): AnalyticsStore {
  return {
    totalVisitors: 0,
    totalPageViews: 0,
    instagramReferrals: 0,
    githubReferrals: 0,
    sources: {
      Direct: 0,
      Instagram: 0,
      GitHub: 0,
      Search: 0,
      Other: 0,
    },
    devices: {
      Desktop: 0,
      Mobile: 0,
      Tablet: 0,
    },
    daily: [],
  };
}

function ensureDataDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function readAnalytics(): AnalyticsStore {
  try {
    if (!fs.existsSync(ANALYTICS_FILE)) {
      return createEmptyAnalytics();
    }
    const raw = fs.readFileSync(ANALYTICS_FILE, 'utf-8');
    const parsed = JSON.parse(raw) as Partial<AnalyticsStore>;
    const empty = createEmptyAnalytics();
    return {
      totalVisitors: typeof parsed.totalVisitors === 'number' ? parsed.totalVisitors : 0,
      totalPageViews: typeof parsed.totalPageViews === 'number' ? parsed.totalPageViews : 0,
      instagramReferrals: typeof parsed.instagramReferrals === 'number' ? parsed.instagramReferrals : 0,
      githubReferrals: typeof parsed.githubReferrals === 'number' ? parsed.githubReferrals : 0,
      sources: { ...empty.sources, ...(parsed.sources || {}) },
      devices: { ...empty.devices, ...(parsed.devices || {}) },
      daily: Array.isArray(parsed.daily) ? parsed.daily : [],
    };
  } catch {
    return createEmptyAnalytics();
  }
}

function writeAnalytics(store: AnalyticsStore) {
  ensureDataDir();
  const tempPath = `${ANALYTICS_FILE}.tmp`;
  fs.writeFileSync(tempPath, JSON.stringify(store, null, 2), 'utf-8');
  fs.renameSync(tempPath, ANALYTICS_FILE);
}

function classifySource(referrerRaw: string, utmSourceRaw: string): TrafficSource {
  const utm = utmSourceRaw.toLowerCase();
  if (utm.includes('instagram') || utm === 'ig') return 'Instagram';
  if (utm.includes('github') || utm === 'gh') return 'GitHub';
  if (utm.includes('google') || utm.includes('bing') || utm.includes('duckduckgo')) return 'Search';

  if (!referrerRaw) return 'Direct';
  try {
    const host = new URL(referrerRaw).hostname.toLowerCase();
    if (host.includes('instagram.com') || host === 'l.instagram.com' || host === 'instagr.am') {
      return 'Instagram';
    }
    if (host.includes('github.com') || host === 'gist.github.com') {
      return 'GitHub';
    }
    if (
      host.includes('google.') ||
      host.includes('bing.com') ||
      host.includes('duckduckgo.com') ||
      host.includes('search.yahoo.com')
    ) {
      return 'Search';
    }
    if (host === 'vigneshnalla.com' || host === 'www.vigneshnalla.com' || host === 'localhost') {
      return 'Direct';
    }
    return 'Other';
  } catch {
    return 'Direct';
  }
}

function classifyDevice(userAgent: string, hint: string): DeviceCategory {
  const ua = userAgent.toLowerCase();
  if (/ipad|tablet|playbook|silk|(android(?!.*mobi))/i.test(ua)) return 'Tablet';
  if (/mobi|iphone|ipod|android|blackberry|opera mini|iemobile/i.test(ua)) return 'Mobile';
  if (hint === 'Tablet' || hint === 'Mobile' || hint === 'Desktop') return hint;
  return 'Desktop';
}

// --- Owner Authentication Helpers ---
interface OwnerAuthRecord {
  salt: string;
  hash: string;
  claimedAt: string;
}

function readClaimedOwnerAuth(): OwnerAuthRecord | null {
  try {
    if (!fs.existsSync(OWNER_AUTH_FILE)) return null;
    const raw = fs.readFileSync(OWNER_AUTH_FILE, 'utf-8');
    const parsed = JSON.parse(raw) as Partial<OwnerAuthRecord>;
    if (typeof parsed.salt === 'string' && typeof parsed.hash === 'string') {
      return {
        salt: parsed.salt,
        hash: parsed.hash,
        claimedAt: typeof parsed.claimedAt === 'string' ? parsed.claimedAt : new Date().toISOString(),
      };
    }
    return null;
  } catch {
    return null;
  }
}

function hashPasscode(passcode: string): OwnerAuthRecord {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(passcode, salt, 64).toString('hex');
  return { salt, hash, claimedAt: new Date().toISOString() };
}

function verifyPasscodeHash(passcode: string, record: OwnerAuthRecord): boolean {
  const derived = crypto.scryptSync(passcode, record.salt, 64);
  const stored = Buffer.from(record.hash, 'hex');
  if (derived.length !== stored.length) return false;
  return crypto.timingSafeEqual(derived, stored);
}

function timingSafeCompareText(a: string, b: string): boolean {
  const aBuf = Buffer.from(a, 'utf-8');
  const bBuf = Buffer.from(b, 'utf-8');
  if (aBuf.length !== bBuf.length) return false;
  return crypto.timingSafeEqual(aBuf, bBuf);
}

function signSessionToken(): string {
  const payload = {
    role: 'owner',
    exp: Date.now() + 4 * 60 * 60 * 1000,
    jti: crypto.randomBytes(12).toString('hex'),
  };
  const encoded = Buffer.from(JSON.stringify(payload), 'utf-8').toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

function verifySessionToken(token: string): boolean {
  const parts = token.split('.');
  if (parts.length !== 2) return false;
  const [encoded, sig] = parts;
  const expectedSig = crypto.createHmac('sha256', SESSION_SECRET).update(encoded).digest('base64url');
  const sigBuf = Buffer.from(sig, 'utf-8');
  const expectedBuf = Buffer.from(expectedSig, 'utf-8');
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return false;
  }
  try {
    const payload = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf-8')) as {
      role?: string;
      exp?: number;
    };
    return payload.role === 'owner' && typeof payload.exp === 'number' && payload.exp > Date.now();
  } catch {
    return false;
  }
}

function requireOwnerAuth(req: Request, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Owner authentication required.' });
    return;
  }
  const token = authHeader.slice('Bearer '.length).trim();
  if (!verifySessionToken(token)) {
    res.status(401).json({ error: 'Session expired or invalid. Please sign in again.' });
    return;
  }
  next();
}

function sendHandlerResult(res: Response, result: HandlerResult) {
  if (result.headers) {
    for (const [key, value] of Object.entries(result.headers)) {
      res.setHeader(key, value);
    }
  }
  res.status(result.status).json(result.body);
}

async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';
  const app = express();
  app.set('trust proxy', 1);

  // Gzip / Brotli compression (disabled for SSE stream so tokens flush immediately)
  app.use(
    compression({
      filter: (req, res) => {
        if (req.path === '/api/ask') return false;
        return compression.filter(req, res);
      },
    })
  );

  // Security headers (iframe-compatible for AI Studio preview)
  app.use(
    helmet({
      xFrameOptions: false,
      crossOriginEmbedderPolicy: false,
      referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
      contentSecurityPolicy: isProd
        ? {
            directives: {
              defaultSrc: ["'self'"],
              scriptSrc: [
                "'self'",
                "'unsafe-inline'",
                "'wasm-unsafe-eval'",
                'https://cdn.jsdelivr.net',
                'https://challenges.cloudflare.com',
              ],
              styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
              fontSrc: ["'self'", 'https://fonts.gstatic.com', 'data:'],
              imgSrc: ["'self'", 'data:', 'blob:', 'https:'],
              connectSrc: [
                "'self'",
                'https://cdn.jsdelivr.net',
                'https://pypi.org',
                'https://files.pythonhosted.org',
              ],
              workerSrc: ["'self'", 'blob:'],
              frameSrc: ['https://challenges.cloudflare.com'],
              objectSrc: ["'none'"],
              baseUri: ["'self'"],
              formAction: ["'self'"],
            },
          }
        : false,
    })
  );

  // Request timeout guard (allow generous adaptive streaming window on /api/ask)
  app.use((req: Request, res: Response, next: NextFunction) => {
    const ms = req.path === '/api/ask' ? 110000 : 15000;
    req.setTimeout(ms);
    res.setTimeout(ms);
    next();
  });

  const askJsonParser = express.json({ limit: '6mb' });
  const defaultJsonParser = express.json({ limit: '32kb' });
  app.use((req: Request, res: Response, next: NextFunction) => {
    if (req.path === '/api/ask') {
      askJsonParser(req, res, next);
    } else {
      defaultJsonParser(req, res, next);
    }
  });

  // Global per-IP API rate limit (generous ceiling for shared NAT/campus networks)
  app.use('/api', (req: Request, res: Response, next: NextFunction) => {
    const clientIp = req.ip || 'unknown';
    const check = globalApiLimiter.isLimited(clientIp, 60 * 1000, 600);
    if (check.limited) {
      res.setHeader('Retry-After', String(check.retryAfterSec));
      res.status(429).json({ error: 'Too many requests. Please slow down briefly.' });
      return;
    }
    next();
  });

  // --- Shared Serverless-Compatible API Routes ---
  app.get('/api/health', (_req: Request, res: Response) => {
    sendHandlerResult(res, handleHealth());
  });

  app.post('/api/contact', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const result = await handleContactSubmission(
        (req.body ?? {}) as Record<string, unknown>,
        req.ip || 'unknown'
      );
      sendHandlerResult(res, result);
    } catch (err) {
      next(err);
    }
  });

  app.get('/api/ask-status', (_req: Request, res: Response) => {
    sendHandlerResult(res, handleAskStatus());
  });

  app.get('/api/ask', (_req: Request, res: Response) => {
    sendHandlerResult(res, handleAskStatus());
  });

  app.post('/api/ask', async (req: Request, res: Response) => {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const prepared = prepareAskRequest(body, req.ip || 'unknown');

    if (prepared.kind === 'http-error') {
      if (prepared.headers) {
        for (const [key, value] of Object.entries(prepared.headers)) {
          res.setHeader(key, value);
        }
      }
      res.status(prepared.status).json(prepared.body);
      return;
    }

    const accept = req.headers.accept || '';
    const wantsJsonOnly =
      body.stream === false ||
      (accept.includes('application/json') && !accept.includes('text/event-stream'));

    const controller = new AbortController();
    res.on('close', () => {
      if (!res.writableFinished) {
        controller.abort();
      }
    });

    if (wantsJsonOnly) {
      try {
        const jsonResult = await collectAskJsonReply(prepared.run, controller.signal);
        if (!res.headersSent) {
          res.status(jsonResult.status).json(jsonResult.body);
        }
      } catch {
        if (!res.headersSent) {
          res.status(503).json({
            error: "I'm busy right now. Please try again in a minute, or email Vignesh.",
            canRetry: true,
          });
        }
      }
      return;
    }

    res.status(200);
    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');
    if (typeof res.flushHeaders === 'function') {
      res.flushHeaders();
    }

    const keepalive = setInterval(() => {
      if (!res.writableEnded && !controller.signal.aborted) {
        res.write(': keepalive\n\n');
      }
    }, 4000);

    try {
      await prepared.run((evt) => {
        if (!res.writableEnded && !controller.signal.aborted) {
          res.write(formatSseChunk(evt));
        }
      }, controller.signal);
    } catch {
      if (!res.writableEnded && !controller.signal.aborted) {
        res.write(
          formatSseChunk({
            event: 'error',
            data: {
              error: "I'm busy right now. Please try again in a minute, or email Vignesh.",
              canRetry: true,
            },
          })
        );
      }
    } finally {
      clearInterval(keepalive);
      if (!res.writableEnded) {
        res.end();
      }
    }
  });

  app.get('/api/github', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const result = await handleGitHubActivity(req.ip || 'unknown');
      sendHandlerResult(res, result);
    } catch (err) {
      next(err);
    }
  });

  // --- Privacy-Conscious Website Analytics Tracking ---
  app.post('/api/analytics/track', (req: Request, res: Response) => {
    if (req.headers.dnt === '1') {
      res.status(204).end();
      return;
    }

    const clientIp = req.ip || 'unknown';
    if (trackRateLimiter.isLimited(clientIp, 60 * 1000, 30).limited) {
      res.status(204).end();
      return;
    }

    const referrer = sanitizeText(req.body?.referrer, 300);
    const utmSource = sanitizeText(req.body?.utmSource, 60);
    const deviceHint = sanitizeText(req.body?.deviceHint, 20);
    const userAgent = sanitizeText(req.headers['user-agent'], 300);

    const source = classifySource(referrer, utmSource);
    const device = classifyDevice(userAgent, deviceHint);
    const today = new Date().toISOString().slice(0, 10);

    const anonymousVisitorHash = crypto
      .createHmac('sha256', VISITOR_HASH_SALT)
      .update(`${today}|${clientIp}|${userAgent}`)
      .digest('hex')
      .slice(0, 16);

    const store = readAnalytics();
    store.totalPageViews += 1;
    store.sources[source] = (store.sources[source] || 0) + 1;
    store.devices[device] = (store.devices[device] || 0) + 1;

    if (source === 'Instagram') store.instagramReferrals += 1;
    if (source === 'GitHub') store.githubReferrals += 1;

    let bucket = store.daily.find((d) => d.date === today);
    if (!bucket) {
      bucket = { date: today, visitors: 0, pageViews: 0, seenHashes: [] };
      store.daily.push(bucket);
      if (store.daily.length > 30) {
        store.daily = store.daily.slice(-30);
      }
    }

    bucket.pageViews += 1;
    if (!bucket.seenHashes.includes(anonymousVisitorHash)) {
      bucket.seenHashes.push(anonymousVisitorHash);
      bucket.visitors += 1;
      store.totalVisitors += 1;
    }

    writeAnalytics(store);
    res.status(204).end();
  });

  // --- Owner-Only Analytics Auth & Summary ---
  app.get('/api/analytics/auth-status', (_req: Request, res: Response) => {
    const envPasscode = process.env.OWNER_ANALYTICS_PASSCODE?.trim();
    if (envPasscode) {
      res.json({ configured: true, mode: 'env' });
      return;
    }
    const claimed = readClaimedOwnerAuth();
    if (claimed) {
      res.json({ configured: true, mode: 'claimed' });
      return;
    }
    res.json({ configured: false, mode: 'unclaimed' });
  });

  app.post('/api/analytics/claim', (req: Request, res: Response) => {
    const envPasscode = process.env.OWNER_ANALYTICS_PASSCODE?.trim();
    if (envPasscode || readClaimedOwnerAuth()) {
      res.status(409).json({ error: 'Owner passcode has already been configured.' });
      return;
    }

    const passcode = typeof req.body?.passcode === 'string' ? req.body.passcode.trim() : '';
    if (passcode.length < 8 || passcode.length > 128) {
      res.status(400).json({ error: 'Passcode must be between 8 and 128 characters.' });
      return;
    }

    ensureDataDir();
    const record = hashPasscode(passcode);
    try {
      fs.writeFileSync(OWNER_AUTH_FILE, JSON.stringify(record, null, 2), {
        encoding: 'utf-8',
        flag: 'wx',
      });
    } catch {
      res.status(409).json({ error: 'Owner passcode has already been claimed.' });
      return;
    }

    const token = signSessionToken();
    res.status(201).json({ token });
  });

  app.post('/api/analytics/login', (req: Request, res: Response) => {
    const clientIp = req.ip || 'unknown';
    const check = authRateLimiter.isLimited(clientIp, 15 * 60 * 1000, 8);
    if (check.limited) {
      res.setHeader('Retry-After', String(check.retryAfterSec));
      res.status(429).json({ error: 'Too many login attempts. Please wait 15 minutes.' });
      return;
    }

    const passcode = typeof req.body?.passcode === 'string' ? req.body.passcode.trim() : '';
    if (!passcode) {
      res.status(400).json({ error: 'Please enter your owner passcode.' });
      return;
    }

    const envPasscode = process.env.OWNER_ANALYTICS_PASSCODE?.trim();
    if (envPasscode) {
      if (!timingSafeCompareText(passcode, envPasscode)) {
        res.status(401).json({ error: 'Invalid owner passcode.' });
        return;
      }
      res.json({ token: signSessionToken() });
      return;
    }

    const claimed = readClaimedOwnerAuth();
    if (!claimed) {
      res.status(400).json({ error: 'Owner passcode is not set yet. Claim your passcode first.' });
      return;
    }

    if (!verifyPasscodeHash(passcode, claimed)) {
      res.status(401).json({ error: 'Invalid owner passcode.' });
      return;
    }

    res.json({ token: signSessionToken() });
  });

  app.get('/api/analytics/summary', requireOwnerAuth, (_req: Request, res: Response) => {
    const store = readAnalytics();
    res.json({
      totalVisitors: store.totalVisitors,
      totalPageViews: store.totalPageViews,
      instagramReferrals: store.instagramReferrals,
      githubReferrals: store.githubReferrals,
      sources: store.sources,
      devices: store.devices,
      dailyHistory: store.daily.map(({ date, visitors, pageViews }) => ({
        date,
        visitors,
        pageViews,
      })),
    });
  });

  // Unknown API routes return clean JSON 404
  app.use('/api', (_req: Request, res: Response) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(
      '/assets',
      express.static(path.join(distPath, 'assets'), {
        maxAge: '1y',
        immutable: true,
      })
    );
    app.use(
      express.static(distPath, {
        maxAge: '1h',
        setHeaders(res, filePath) {
          if (filePath.endsWith('.html')) {
            res.setHeader('Cache-Control', 'no-cache, max-age=0, must-revalidate');
          }
        },
      })
    );
    app.get('*', (_req: Request, res: Response) => {
      res.setHeader('Cache-Control', 'no-cache, max-age=0, must-revalidate');
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  // Global error handler
  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    const httpErr = err as { type?: string; status?: number };
    if (httpErr?.type === 'entity.too.large' || httpErr?.status === 413) {
      if (res.headersSent) return;
      res.status(413).json({
        error: 'Upload is too large (max 5 MB). Please compress or attach fewer files.',
        code: 'validation',
      });
      return;
    }
    console.error('Unhandled server error:', err instanceof Error ? err.message : 'Unknown error');
    if (res.headersSent) return;
    res.status(500).json({ error: 'Internal server error.' });
  });

  const server = app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT} (${isProd ? 'production' : 'development'})`);
  });

  const shutdown = (signal: string) => {
    console.log(`Received ${signal}, shutting down gracefully...`);
    clearInterval(pruneTimer);
    server.close(() => {
      process.exit(0);
    });
    setTimeout(() => process.exit(1), 8000).unref();
  };

  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
}

startServer();
