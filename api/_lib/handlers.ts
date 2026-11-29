import process from 'node:process';
import nodemailer from 'nodemailer';
import { getConfiguredProvidersStatus } from './providers/chain.js';
import {
  fetchWithTimeout,
  isValidEmail,
  sanitizeText,
  SlidingWindowRateLimiter,
  verifyTurnstileToken,
  withTimeout,
} from './security.js';

const TARGET_EMAIL = 'vigneshnalla28@gmail.com';
const GITHUB_USERNAME = 'Vigneshnalla-217';

export const contactLimiter = new SlidingWindowRateLimiter(4000);
export const githubLimiter = new SlidingWindowRateLimiter(4000);

export interface GitHubRepoSummary {
  id: number;
  name: string;
  description: string | null;
  htmlUrl: string;
  language: string | null;
  stars: number;
  updatedAt: string;
}

interface GitHubCacheState {
  repos: GitHubRepoSummary[];
  available: boolean;
  fetchedAt: string;
  expiresAt: number;
}
let githubCache: GitHubCacheState | null = null;

export interface HandlerResult {
  status: number;
  headers?: Record<string, string>;
  body: Record<string, unknown>;
}

export function isEmailDeliveryConfigured(): boolean {
  const hasGmail = Boolean(process.env.GMAIL_USER?.trim() && process.env.GMAIL_APP_PASSWORD?.trim());
  const hasResend = Boolean(process.env.RESEND_API_KEY?.trim());
  return hasGmail || hasResend;
}

export function handleHealth(): HandlerResult {
  const aiStatus = getConfiguredProvidersStatus();
  return {
    status: 200,
    headers: { 'Cache-Control': 'no-store' },
    body: {
      ok: true,
      timestamp: new Date().toISOString(),
      services: {
        contact: isEmailDeliveryConfigured(),
        gemini: aiStatus.providers.gemini,
        aiProviders: aiStatus.providers,
        askReady: aiStatus.anyConfigured,
        github: true,
      },
    },
  };
}

export async function handleContactSubmission(
  rawBody: Record<string, unknown>,
  clientIp: string
): Promise<HandlerResult> {
  const limit = contactLimiter.isLimited(clientIp, 10 * 60 * 1000, 5);
  if (limit.limited) {
    return {
      status: 429,
      headers: { 'Retry-After': String(limit.retryAfterSec) },
      body: {
        delivered: false,
        error: 'Too many requests. Please wait a few minutes or send an email directly.',
      },
    };
  }

  // Bot honeypot check (must stay empty)
  const honeypot = sanitizeText(rawBody?.website ?? rawBody?.company, 120);
  if (honeypot.length > 0) {
    return {
      status: 400,
      body: { delivered: false, error: 'Unable to process submission.' },
    };
  }

  // Minimum time-to-submit guard (reject instant automated submissions)
  const startedAt = typeof rawBody?.formStartedAt === 'number' ? rawBody.formStartedAt : 0;
  if (startedAt > 0 && Date.now() - startedAt < 2000) {
    return {
      status: 400,
      body: {
        delivered: false,
        error: 'Please take a moment to review your message before submitting.',
      },
    };
  }

  // Optional Turnstile verification when TURNSTILE_SECRET_KEY is configured
  const turnstileToken = sanitizeText(rawBody?.cfTurnstileToken, 2048);
  const turnstileCheck = await verifyTurnstileToken(turnstileToken, clientIp);
  if (!turnstileCheck.ok) {
    return {
      status: 400,
      body: { delivered: false, error: 'Verification failed. Please try again.' },
    };
  }

  const name = sanitizeText(rawBody?.name, 100);
  const email = sanitizeText(rawBody?.email, 254);
  const subject = sanitizeText(rawBody?.subject, 160);
  const message = sanitizeText(rawBody?.message, 4000);

  if (name.length < 2) {
    return {
      status: 400,
      body: { delivered: false, error: 'Please enter your name (at least 2 characters).' },
    };
  }
  if (!isValidEmail(email)) {
    return {
      status: 400,
      body: { delivered: false, error: 'Please enter a valid email address.' },
    };
  }
  if (subject.length < 2) {
    return {
      status: 400,
      body: { delivered: false, error: 'Please enter a subject.' },
    };
  }
  if (message.length < 10) {
    return {
      status: 400,
      body: { delivered: false, error: 'Please write a message of at least 10 characters.' },
    };
  }

  const gmailUser = process.env.GMAIL_USER?.trim();
  const gmailAppPassword = process.env.GMAIL_APP_PASSWORD?.trim();
  const resendApiKey = process.env.RESEND_API_KEY?.trim();

  if (!gmailUser && !resendApiKey) {
    return {
      status: 503,
      body: {
        delivered: false,
        configured: false,
        error:
          'Direct email notifications are not configured on this server yet. Use your email app below to send this message directly to Vignesh.',
      },
    };
  }

  if (gmailUser && gmailAppPassword) {
    try {
      const transporter = nodemailer.createTransport({
        service: 'gmail',
        connectionTimeout: 8000,
        greetingTimeout: 8000,
        socketTimeout: 8000,
        auth: { user: gmailUser, pass: gmailAppPassword },
      });

      await withTimeout(
        transporter.sendMail({
          from: `"Portfolio Contact" <${gmailUser}>`,
          to: TARGET_EMAIL,
          replyTo: email,
          subject: `[vigneshnalla.vercel.app] ${subject}`,
          text: `New portfolio contact submission\n\nVisitor Name: ${name}\nVisitor Email: ${email}\nSubject: ${subject}\n\nMessage:\n${message}`,
        }),
        9000,
        'Gmail SMTP'
      );

      return {
        status: 200,
        body: {
          delivered: true,
          message: `Your message has been delivered to ${TARGET_EMAIL}.`,
        },
      };
    } catch {
      if (!resendApiKey) {
        return {
          status: 502,
          body: {
            delivered: false,
            configured: true,
            error: 'Gmail notification delivery failed. Please use your email app below.',
          },
        };
      }
    }
  }

  if (resendApiKey) {
    try {
      const fromAddress =
        process.env.CONTACT_FROM_EMAIL?.trim() || 'Portfolio Contact <onboarding@resend.dev>';
      const response = await fetchWithTimeout(
        'https://api.resend.com/emails',
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${resendApiKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            from: fromAddress,
            to: [TARGET_EMAIL],
            reply_to: email,
            subject: `[vigneshnalla.vercel.app] ${subject}`,
            text: `New portfolio contact submission\n\nVisitor Name: ${name}\nVisitor Email: ${email}\nSubject: ${subject}\n\nMessage:\n${message}`,
          }),
        },
        8000
      );

      if (!response.ok) {
        return {
          status: 502,
          body: {
            delivered: false,
            configured: true,
            error: 'The email provider could not deliver the message right now. Please try your email app below.',
          },
        };
      }

      return {
        status: 200,
        body: {
          delivered: true,
          message: `Your message has been delivered to ${TARGET_EMAIL}.`,
        },
      };
    } catch {
      return {
        status: 502,
        body: {
          delivered: false,
          configured: true,
          error: 'Network error while sending notification. Please try your email app below.',
        },
      };
    }
  }

  return {
    status: 503,
    body: {
      delivered: false,
      configured: false,
      error: 'Direct email delivery is currently unavailable. Please use your email app below.',
    },
  };
}

export async function handleGitHubActivity(clientIp: string): Promise<HandlerResult> {
  const limit = githubLimiter.isLimited(clientIp, 60 * 1000, 30);
  if (limit.limited) {
    return {
      status: 429,
      headers: { 'Retry-After': String(limit.retryAfterSec) },
      body: { repos: [], available: false, error: 'Too many requests.' },
    };
  }

  const now = Date.now();
  if (githubCache && githubCache.expiresAt > now) {
    return {
      status: 200,
      headers: {
        'Cache-Control': 'public, max-age=600, stale-while-revalidate=300',
        'X-Cache': 'HIT',
      },
      body: {
        username: GITHUB_USERNAME,
        repos: githubCache.repos,
        available: githubCache.available,
        fetchedAt: githubCache.fetchedAt,
      },
    };
  }

  const headers: Record<string, string> = {
    Accept: 'application/vnd.github+json',
    'User-Agent': 'vigneshnalla-portfolio',
  };
  const token = process.env.GITHUB_TOKEN?.trim();
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  try {
    const res = await fetchWithTimeout(
      `https://api.github.com/users/${GITHUB_USERNAME}/repos?sort=updated&per_page=6&type=owner`,
      { headers },
      6000
    );

    if (!res.ok) {
      return {
        status: 200,
        headers: { 'Cache-Control': 'public, max-age=120' },
        body: {
          username: GITHUB_USERNAME,
          repos: githubCache?.repos ?? [],
          available: false,
          fetchedAt: new Date().toISOString(),
        },
      };
    }

    const rawRepos = (await res.json()) as Array<{
      id?: number;
      name?: string;
      description?: string | null;
      html_url?: string;
      language?: string | null;
      stargazers_count?: number;
      updated_at?: string;
      fork?: boolean;
    }>;

    const repos: GitHubRepoSummary[] = (Array.isArray(rawRepos) ? rawRepos : [])
      .filter((r) => typeof r.name === 'string' && typeof r.html_url === 'string' && !r.fork)
      .slice(0, 4)
      .map((r) => ({
        id: Number(r.id) || 0,
        name: String(r.name),
        description: typeof r.description === 'string' ? r.description : null,
        htmlUrl: String(r.html_url),
        language: typeof r.language === 'string' ? r.language : null,
        stars: typeof r.stargazers_count === 'number' ? r.stargazers_count : 0,
        updatedAt: typeof r.updated_at === 'string' ? r.updated_at : new Date().toISOString(),
      }));

    githubCache = {
      repos,
      available: true,
      fetchedAt: new Date().toISOString(),
      expiresAt: now + 10 * 60 * 1000,
    };

    return {
      status: 200,
      headers: {
        'Cache-Control': 'public, max-age=600, stale-while-revalidate=300',
        'X-Cache': 'MISS',
      },
      body: {
        username: GITHUB_USERNAME,
        repos: githubCache.repos,
        available: true,
        fetchedAt: githubCache.fetchedAt,
      },
    };
  } catch {
    return {
      status: 200,
      headers: { 'Cache-Control': 'public, max-age=60' },
      body: {
        username: GITHUB_USERNAME,
        repos: githubCache?.repos ?? [],
        available: false,
        fetchedAt: new Date().toISOString(),
      },
    };
  }
}
