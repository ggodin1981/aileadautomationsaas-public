import { createClient } from '@supabase/supabase-js';

const MIN_FORM_FILL_MS = Number(process.env.MIN_FORM_FILL_MS || '2500');
const IP_WINDOW_MS = Number(process.env.IP_WINDOW_MS || String(10 * 60 * 1000));
const IP_MAX_SUBMISSIONS = Number(process.env.IP_MAX_SUBMISSIONS || '10');
const DOMAIN_WINDOW_MS = Number(process.env.DOMAIN_WINDOW_MS || String(24 * 60 * 60 * 1000));
const DOMAIN_MAX_SUBMISSIONS = Number(process.env.DOMAIN_MAX_SUBMISSIONS || '3');
const DUPLICATE_WINDOW_MS = Number(process.env.DUPLICATE_WINDOW_MS || String(24 * 60 * 60 * 1000));
const FRONTEND_ORIGIN = process.env.FRONTEND_ORIGIN?.trim();
const turnstileSecretKey = process.env.TURNSTILE_SECRET_KEY?.trim();
const demoWebhookMode = process.env.DEMO_WEBHOOK_MODE?.trim() === 'true';
const demoWebhookUrl = process.env.DEMO_WEBHOOK_URL?.trim();
const demoWebhookSecret = process.env.DEMO_WEBHOOK_SECRET?.trim();

const rawSupabaseUrl =
  process.env.VITE_SUPABASE_URL?.trim() ||
  process.env.SUPABASE_URL?.trim() ||
  process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
const supabaseKey =
  process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() ||
  process.env.VITE_SUPABASE_ANON_KEY?.trim() ||
  process.env.SUPABASE_ANON_KEY?.trim() ||
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim();

function normalizeSupabaseUrl(value) {
  if (!value) return null;
  if (value.startsWith('http://') || value.startsWith('https://')) return value;
  return `https://${value}.supabase.co`;
}

const supabaseUrl = normalizeSupabaseUrl(rawSupabaseUrl);
const supabase =
  supabaseUrl && supabaseKey
    ? createClient(supabaseUrl, supabaseKey, {
        auth: {
          persistSession: false,
          autoRefreshToken: false,
        },
      })
    : null;

if (!process.env.SUPABASE_SERVICE_ROLE_KEY) {
  console.warn(
    '[lead-submit] SUPABASE_SERVICE_ROLE_KEY is not set. Falling back to a public key for local use only.',
  );
}

if (!turnstileSecretKey) {
  console.warn('[lead-submit] TURNSTILE_SECRET_KEY is not configured.');
}

if (demoWebhookMode && !demoWebhookUrl) {
  console.warn('[lead-submit] DEMO_WEBHOOK_MODE is enabled but DEMO_WEBHOOK_URL is missing.');
}

const ipAttempts = new Map();
const domainAttempts = new Map();

function createJsonResponse(statusCode, payload, origin) {
  return {
    statusCode,
    headers: {
      'Content-Type': 'application/json',
      'Cache-Control': 'no-store',
      'Access-Control-Allow-Origin': origin,
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    },
    body: JSON.stringify(payload),
  };
}

function normalizeRequestPath(path) {
  if (typeof path !== 'string' || path.length === 0) {
    return '/';
  }

  return path.split('?')[0];
}

function getAllowedOrigin(headers) {
  if (FRONTEND_ORIGIN) {
    return FRONTEND_ORIGIN;
  }

  const requestOrigin = headers.origin || headers.Origin;
  return typeof requestOrigin === 'string' && requestOrigin ? requestOrigin : '*';
}

function getClientIp(headers) {
  const forwarded = headers['x-forwarded-for'] || headers['X-Forwarded-For'];
  if (typeof forwarded === 'string' && forwarded.length > 0) {
    return forwarded.split(',')[0].trim();
  }

  const realIp = headers['x-nf-client-connection-ip'];
  if (typeof realIp === 'string' && realIp.length > 0) {
    return realIp.trim();
  }

  return 'unknown';
}

function pruneAttempts(store, windowMs, now) {
  for (const [key, values] of store.entries()) {
    const fresh = values.filter((value) => now - value < windowMs);
    if (fresh.length === 0) {
      store.delete(key);
    } else {
      store.set(key, fresh);
    }
  }
}

function recordAttempt(store, key, now) {
  const values = store.get(key) || [];
  values.push(now);
  store.set(key, values);
  return values.length;
}

function hostnameIsPrivate(hostname) {
  const lower = hostname.toLowerCase();

  if (lower === 'localhost' || lower.endsWith('.local')) {
    return true;
  }

  const ipv4Match = lower.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (!ipv4Match) {
    return false;
  }

  const octets = ipv4Match.slice(1).map(Number);
  if (octets.some((octet) => octet < 0 || octet > 255)) {
    return true;
  }

  if (octets[0] === 10 || octets[0] === 127) return true;
  if (octets[0] === 192 && octets[1] === 168) return true;
  if (octets[0] === 172 && octets[1] >= 16 && octets[1] <= 31) return true;
  if (octets[0] === 169 && octets[1] === 254) return true;

  return false;
}

function normalizeLeadUrl(value) {
  if (typeof value !== 'string') {
    throw new Error('Website URL is required.');
  }

  const trimmed = value.trim();
  if (!trimmed) {
    throw new Error('Website URL is required.');
  }

  if (trimmed.length > 2048) {
    throw new Error('Website URL is too long.');
  }

  let parsed;
  try {
    parsed = new URL(trimmed);
  } catch {
    throw new Error('Enter a valid website URL.');
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error('Only http and https URLs are allowed.');
  }

  if (hostnameIsPrivate(parsed.hostname)) {
    throw new Error('Private and local network URLs are not allowed.');
  }

  parsed.hash = '';
  parsed.username = '';
  parsed.password = '';
  parsed.hostname = parsed.hostname.toLowerCase();

  if (parsed.pathname === '/') {
    parsed.pathname = '';
  }

  const normalizedUrl = parsed.toString().replace(/\/$/, '');
  const normalizedDomain = parsed.hostname.replace(/^www\./, '');

  return { normalizedUrl, normalizedDomain };
}

function readJsonBody(bodyText) {
  if (!bodyText) {
    return {};
  }

  if (bodyText.length > 10_000) {
    throw new Error('Request body is too large.');
  }

  try {
    return JSON.parse(bodyText);
  } catch {
    throw new Error('Request body must be valid JSON.');
  }
}

async function verifyTurnstileToken(token, remoteip) {
  if (!turnstileSecretKey) {
    throw new Error('Turnstile server secret is not configured.');
  }

  if (typeof token !== 'string' || token.trim() === '') {
    throw new Error('Verification token is missing.');
  }

  if (token.length > 2048) {
    throw new Error('Verification token is invalid.');
  }

  const response = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      secret: turnstileSecretKey,
      response: token,
      remoteip,
      idempotency_key: crypto.randomUUID(),
    }),
  });

  const result = await response.json().catch(() => null);
  if (!response.ok || !result) {
    throw new Error('Verification service is unavailable.');
  }

  if (!result.success) {
    const errorCodes = Array.isArray(result['error-codes']) ? result['error-codes'] : [];
    if (errorCodes.includes('timeout-or-duplicate')) {
      throw new Error('Verification expired. Please complete the challenge again.');
    }

    throw new Error('Verification failed. Please try again.');
  }
}

async function findRecentDuplicate(normalizedUrl) {
  if (!supabase) {
    throw new Error('Server-side Supabase is not configured.');
  }

  const { data, error } = await supabase
    .from('leads')
    .select('id, created_at')
    .eq('website_url', normalizedUrl)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) {
    throw new Error(error.message);
  }

  if (!data) {
    return null;
  }

  const createdAt = Date.parse(data.created_at);
  if (Number.isNaN(createdAt)) {
    return data;
  }

  return Date.now() - createdAt < DUPLICATE_WINDOW_MS ? data : null;
}

async function queueLead(normalizedUrl) {
  if (!supabase) {
    throw new Error('Server-side Supabase is not configured.');
  }

  const { data, error } = await supabase
    .from('leads')
    .insert({
      website_url: normalizedUrl,
      lead_status: 'new',
    })
    .select('id, website_url, lead_status')
    .single();

  if (error) {
    throw new Error(error.message);
  }

  return data;
}

async function triggerDemoWebhook(lead) {
  if (!demoWebhookMode || !demoWebhookUrl) {
    return;
  }

  const webhookResponse = await fetch(demoWebhookUrl, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(demoWebhookSecret ? { 'x-webhook-secret': demoWebhookSecret } : {}),
    },
    body: JSON.stringify({
      leadId: lead.id,
      websiteUrl: lead.website_url,
    }),
  });

  if (!webhookResponse.ok) {
    throw new Error(`Demo webhook rejected the lead with ${webhookResponse.status}.`);
  }
}

export async function handleLeadSubmitRequest({ method, path, headers = {}, bodyText = '' }) {
  const origin = getAllowedOrigin(headers);
  const normalizedPath = normalizeRequestPath(path);

  if (method === 'OPTIONS') {
    return createJsonResponse(204, {}, origin);
  }

  if (
    method !== 'POST' ||
    (normalizedPath !== '/api/lead-submit' &&
      normalizedPath !== '/.netlify/functions/lead-submit')
  ) {
    return createJsonResponse(404, { message: 'Not found.' }, origin);
  }

  try {
    const now = Date.now();
    const clientIp = getClientIp(headers);
    const body = readJsonBody(bodyText);
    const { websiteUrl, websiteLabel, startedAt, turnstileToken } = body ?? {};

    if (typeof websiteLabel === 'string' && websiteLabel.trim() !== '') {
      return createJsonResponse(
        200,
        { message: 'Lead submitted successfully. AI processing started.' },
        origin,
      );
    }

    if (!Number.isFinite(Number(startedAt)) || now - Number(startedAt) < MIN_FORM_FILL_MS) {
      return createJsonResponse(
        429,
        { message: 'Submission blocked. Please try again manually.' },
        origin,
      );
    }

    pruneAttempts(ipAttempts, IP_WINDOW_MS, now);
    pruneAttempts(domainAttempts, DOMAIN_WINDOW_MS, now);

    const ipCount = recordAttempt(ipAttempts, clientIp, now);
    if (ipCount > IP_MAX_SUBMISSIONS) {
      return createJsonResponse(
        429,
        { message: 'Too many submissions from this network. Try again later.' },
        origin,
      );
    }

    await verifyTurnstileToken(turnstileToken, clientIp);

    const { normalizedUrl, normalizedDomain } = normalizeLeadUrl(websiteUrl);

    const domainCount = recordAttempt(domainAttempts, normalizedDomain, now);
    if (domainCount > DOMAIN_MAX_SUBMISSIONS) {
      return createJsonResponse(
        429,
        { message: 'This website was submitted too many times recently.' },
        origin,
      );
    }

    const duplicate = await findRecentDuplicate(normalizedUrl);
    if (duplicate) {
      return createJsonResponse(
        200,
        {
          message: 'This website was already queued recently. We skipped the duplicate submission.',
        },
        origin,
      );
    }

    const lead = await queueLead(normalizedUrl);
    await triggerDemoWebhook(lead);

    return createJsonResponse(
      200,
      {
        message: demoWebhookMode
          ? 'Lead submitted successfully. Queue + demo webhook mode is active.'
          : 'Lead submitted successfully. It is queued for local automation processing.',
      },
      origin,
    );
  } catch (error) {
    console.error('[lead-submit]', error);
    return createJsonResponse(
      400,
      {
        message: error instanceof Error ? error.message : 'Lead submission failed.',
      },
      origin,
    );
  }
}
