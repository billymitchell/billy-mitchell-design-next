import { put } from '@vercel/blob';
import { randomUUID, createHash } from 'node:crypto';
import { mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { checkBotId } from 'botid/server';
import { scoreInquiry } from './spam-score';

export const runtime = 'nodejs';

const fieldLimits = { name: 100, email: 254, organization: 120, service: 80, timing: 120, brief: 1000 };
const hour = 60 * 60 * 1000;
// People take longer than this to fill in the form; scripts usually don't.
const minFillTime = 3000;

// Shown in the subject line so likely spam is easy to spot and filter.
function subjectFor(review) {
  if (!review) return 'New project inquiry';
  if (review.score >= 70) return `[Likely spam ${review.score}] New project inquiry`;
  if (review.score >= 40) return `[Check ${review.score}] New project inquiry`;
  return 'New project inquiry';
}

function reviewLines(review) {
  if (!review) return ['Spam check: not scored', ''];
  return [
    `Spam score: ${review.score}/100 (${review.verdict})`,
    ...review.reasons.map((reason) => `- ${reason}`),
    '',
    '---',
    '',
  ];
}

async function notifyInbox(inquiry, review) {
  const apiKey = process.env.RESEND_API_KEY;
  const to = process.env.INQUIRY_TO_EMAIL || 'hello@billymitchell.design';
  if (!apiKey) throw new Error('Email unavailable');

  const text = [
    ...reviewLines(review),
    `Name: ${inquiry.name}`,
    `Email: ${inquiry.email}`,
    `Service: ${inquiry.service}`,
    `Organization: ${inquiry.organization || '—'}`,
    `Timing: ${inquiry.timing || '—'}`,
    '',
    inquiry.brief,
  ].join('\n');

  const key = createHash('sha256').update(JSON.stringify({ to, text })).digest('hex');
  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
      'Idempotency-Key': `project-inquiry/${key}`,
    },
    body: JSON.stringify({
      from: 'Mitchell Design <inquiries@notify.billymitchell.design>',
      to: [to],
      reply_to: inquiry.email,
      subject: subjectFor(review),
      text,
    }),
    signal: AbortSignal.timeout(10000),
  });
  if (!response.ok) throw new Error('Resend did not accept the email.');
}

// Only the production deployment writes real contact data to the private store.
async function archive(folder, record) {
  if (process.env.VERCEL_ENV !== 'production') return false;
  const day = record.at.slice(0, 10);
  const path = `${folder}/${day}/${record.at.slice(11, 19).replaceAll(':', '-')}-${record.id}.json`;
  try {
    await put(path, JSON.stringify(record, null, 2), {
      access: 'private', contentType: 'application/json',
      abortSignal: AbortSignal.timeout(5000),
    });
    return true;
  } catch {
    console.error('inquiry_archive_failed', { id: record.id, folder });
    return false;
  }
}

export async function POST(request) {
  const event = { id: randomUUID(), at: new Date().toISOString() };
  const inquiry = {};
  const validEmail = () => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(inquiry.email || '');

  async function reject(reason, status, message) {
    const entry = { ...event, reason, status };
    console.warn('inquiry_rejected', entry);
    // Never persist raw requests, IPs, hidden fields or malformed payloads.
    if (validEmail() && inquiry.name && inquiry.brief) {
      await archive('rejected/' + reason, {
        ...entry, name: inquiry.name, email: inquiry.email,
        service: inquiry.service, excerpt: inquiry.brief.slice(0, 200),
      });
    }
    return Response.json({ message, reference: event.id }, { status });
  }

  if (request.headers.get('sec-fetch-site') === 'cross-site') {
    return reject('cross-site', 403, 'Please submit from the contact page.');
  }

  let fields;
  try {
    if (Number(request.headers.get('content-length')) > 8192) {
      return reject('oversize', 413, 'This inquiry is too long.');
    }
    const body = await request.text();
    if (body.length > 8192) return reject('oversize', 413, 'This inquiry is too long.');
    fields = JSON.parse(body);
    if (!fields || typeof fields !== 'object' || Array.isArray(fields)) throw new Error();
  } catch {
    return reject('malformed', 400, 'Please check your entries and try again.');
  }
  let tooLong = false;
  for (const [field, limit] of Object.entries(fieldLimits)) {
    const value = typeof fields[field] === 'string' ? fields[field].trim() : '';
    if (value.length > limit) tooLong = true;
    inquiry[field] = value.slice(0, limit);
  }
  if (tooLong) return reject('field-length', 400, 'Please shorten your entries and try again.');
  if (!inquiry.name || !inquiry.service || !inquiry.brief || !validEmail()) {
    return reject('validation', 400, 'Enter your name, a valid email, a service, and a project brief.');
  }
  if (fields.website) return reject('honeypot', 422, 'Please clear any autofilled hidden fields or email us directly.');
  const elapsed = typeof fields.elapsed === 'number' ? fields.elapsed : NaN;
  if (!Number.isFinite(elapsed) || elapsed < minFillTime) {
    return reject('timing', 422, 'Please wait a few seconds and send again.');
  }
  try {
    if ((await checkBotId()).isBot) {
      return reject('botid', 403, 'This inquiry could not be accepted. Please email us directly.');
    }
  } catch {
    return reject('verification-unavailable', 503, 'Verification unavailable. Please try again or email us directly.');
  }

  const saved = await archive('accepted', { ...event, inquiry });
  const links = (Object.values(inquiry).join(' ').match(/https?:\/\/|www\./gi) || []).length;
  const signals = [`form filled in ${Math.round(elapsed / 1000)} seconds`, `${links} link(s) in the message`];
  const review = await scoreInquiry(inquiry, signals);

  const configuredPath = process.env.INQUIRY_DB_PATH;
  if (!configuredPath && process.env.NODE_ENV === 'production') {
    try {
      await notifyInbox(inquiry, review);
      console.info('inquiry_sent', { id: event.id, saved });
      return Response.json({ received: true, reference: event.id }, { status: 201 });
    } catch {
      console.error('inquiry_email_failed', { id: event.id, saved });
      if (saved) await archive('email-failed', event);
      const message = saved
        ? 'Your inquiry was saved, but the email notification failed. Please email us directly to follow up.'
        : 'We couldn’t send your inquiry. Please try again or email us directly.';
      return Response.json({ message, reference: event.id }, { status: 502 });
    }
  }

  let db;
  try {
    const path = configuredPath || resolve('.private', 'inquiries.sqlite');
    mkdirSync(dirname(path), { recursive: true, mode: 0o700 });
    db = new DatabaseSync(path);
    db.exec(`
      PRAGMA busy_timeout = 3000;
      CREATE TABLE IF NOT EXISTS inquiries (
        id INTEGER PRIMARY KEY,
        created_at INTEGER NOT NULL,
        email TEXT NOT NULL COLLATE NOCASE,
        details TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS inquiries_created_at ON inquiries(created_at);
      BEGIN IMMEDIATE;
    `);

    const now = Date.now();
    const recent = db.prepare(`
      SELECT COUNT(*) AS total, COUNT(CASE WHEN email = ? THEN 1 END) AS sender
      FROM inquiries WHERE created_at > ?
    `).get(inquiry.email, now - hour);
    if (recent.total >= 30 || recent.sender >= 3) {
      return reject('rate-limit', 429, 'Too many recent inquiries. Please try later or email us directly.');
    }

    db.prepare('INSERT INTO inquiries (created_at, email, details) VALUES (?, ?, ?)')
      .run(now, inquiry.email, JSON.stringify(inquiry));
    db.exec('COMMIT');
    try {
      if (process.env.RESEND_API_KEY) await notifyInbox(inquiry, review);
    } catch {
      console.error('Inquiry saved but email notification failed.');
      return Response.json({
        message: 'Your inquiry was saved, but the email notification failed. Please email us directly to follow up.',
      }, { status: 502 });
    }
    return Response.json({ received: true }, { status: 201 });
  } catch {
    return Response.json({ message: 'We couldn’t save your inquiry. Please try again or email us directly.' }, { status: 503 });
  } finally {
    db?.close();
  }
}
