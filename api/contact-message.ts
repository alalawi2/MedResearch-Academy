import type { VercelRequest, VercelResponse } from '@vercel/node';
import { createHash } from 'node:crypto';
import { contactSubjects } from '../shared/contact-subjects.js';

const inbox = 'info@medresearch-academy.om';
const origins = new Set(['https://www.medresearch-academy.om', 'https://medresearch-academy.om']);
const tenMinutes = 10 * 60_000;
const buckets = new Map<string, { until: number; count: number }>();

function rateLimited(key: string, limit: number, now: number) {
  const current = buckets.get(key);
  if (current && current.until > now) {
    if (current.count >= limit) return true;
    current.count++;
  } else {
    buckets.set(key, { until: now + tenMinutes, count: 1 });
  }
  return false;
}

function value(input: unknown, max: number) {
  return typeof input === 'string' && input.length <= max && !input.includes('\0') ? input.trim() : '';
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method not allowed.' });
  }
  const origin = req.headers.origin;
  const previewOrigin = process.env.VERCEL_ENV === 'preview' && process.env.VERCEL_URL
    ? 'https://' + process.env.VERCEL_URL : undefined;
  if (!origin || (!origins.has(origin) && origin !== previewOrigin)) {
    return res.status(403).json({ error: 'Invalid request origin.' });
  }
  const contentType = req.headers['content-type'];
  if (typeof contentType !== 'string' || contentType.split(';')[0].trim().toLowerCase() !== 'application/json') {
    return res.status(415).json({ error: 'Expected a JSON submission.' });
  }
  const body = req.body;
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return res.status(400).json({ error: 'Invalid contact message.' });
  }
  const name = value(body.name, 200);
  const email = value(body.email, 200);
  const subject = value(body.subject, 100);
  const message = value(body.message, 5000);
  const requestId = value(body.requestId, 36);
  if (typeof body.website === 'string' && body.website) return res.status(200).json({ ok: true });
  if (!name || /[\r\n]/.test(name) || !/^[^\s<>@,;]+@[^\s<>@,;]+\.[^\s<>@,;]+$/.test(email)
    || !contactSubjects.some(choice => choice === subject) || !message || !/^[\da-f]{8}(-[\da-f]{4}){3}-[\da-f]{12}$/i.test(requestId)) {
    return res.status(400).json({ error: 'Check the required fields.' });
  }
  const token = process.env.RESEND_API_KEY;
  if (!token) return res.status(503).json({ error: 'Email service is unavailable.' });

  // Best-effort protection within each instance. No sender addresses or IPs are logged.
  const now = Date.now();
  for (const [key, bucket] of buckets) if (bucket.until <= now) buckets.delete(key);
  const forwarded = req.headers['x-vercel-forwarded-for'];
  const ip = (typeof forwarded === 'string' ? forwarded.split(',')[0].trim() : req.socket?.remoteAddress) || 'unknown';
  if (rateLimited('ip:' + ip, 5, now) || rateLimited('all', 40, now)) {
    res.setHeader('Retry-After', '600');
    return res.status(429).json({ error: 'Too many messages. Please try again later.' });
  }
  const idempotencyKey = createHash('sha256').update(JSON.stringify([requestId, name, email, subject, message])).digest('hex');
  try {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      signal: AbortSignal.timeout(10_000),
      headers: {
        Authorization: 'Bearer ' + token,
        'Content-Type': 'application/json',
        'Idempotency-Key': 'academy-contact/' + idempotencyKey,
      },
      body: JSON.stringify({
        from: 'MedResearch Academy <' + inbox + '>',
        to: [inbox],
        reply_to: email,
        subject: 'Academy contact: ' + subject,
        text: ['Name: ' + name, 'Email: ' + email, 'Topic: ' + subject, '', message].join('\n'),
      }),
    });
    if (response.ok && (await response.json()).id) return res.status(200).json({ ok: true });
    console.warn('Academy contact email rejected by provider:', response.status);
  } catch {
    console.warn('Academy contact email provider unavailable.');
  }
  return res.status(503).json({ error: 'Email could not be sent. Please try again.' });
}
