import express from 'express';
import path from 'node:path';
import fs from 'node:fs';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const DIST_DIR = path.join(ROOT_DIR, 'dist');
const DATA_DIR = path.join(ROOT_DIR, 'data');
const EVENTS_FILE = path.join(DATA_DIR, 'webhook-events.json');

const PORT = Number(process.env.PORT || 3000);
const META_VERIFY_TOKEN = process.env.META_VERIFY_TOKEN || '';
const META_APP_SECRET = process.env.META_APP_SECRET || '';
const META_PAGE_ACCESS_TOKEN = process.env.META_PAGE_ACCESS_TOKEN || '';
const META_PAGE_ID = process.env.META_PAGE_ID || '';
const IG_BUSINESS_ACCOUNT_ID = process.env.IG_BUSINESS_ACCOUNT_ID || '';
const WHATSAPP_ACCESS_TOKEN = process.env.WHATSAPP_ACCESS_TOKEN || '';
const WHATSAPP_PHONE_NUMBER_ID = process.env.WHATSAPP_PHONE_NUMBER_ID || '';
const TIKTOK_CLIENT_KEY = process.env.TIKTOK_CLIENT_KEY || '';

function ensureDataFile() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(EVENTS_FILE)) {
    fs.writeFileSync(EVENTS_FILE, JSON.stringify([], null, 2), 'utf8');
  }
}

function readStoredEvents() {
  try {
    ensureDataFile();
    const raw = fs.readFileSync(EVENTS_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveStoredEvents(events) {
  try {
    ensureDataFile();
    fs.writeFileSync(EVENTS_FILE, JSON.stringify(events.slice(0, 200), null, 2), 'utf8');
  } catch {
    // Non-fatal in ephemeral containers
  }
}

function verifyMetaSignature(rawBody, signatureHeader) {
  if (!META_APP_SECRET) return true; // Skip only when not configured yet
  if (!signatureHeader || !signatureHeader.startsWith('sha256=')) return false;
  const expected =
    'sha256=' +
    crypto.createHmac('sha256', META_APP_SECRET).update(rawBody).digest('hex');
  const a = Buffer.from(signatureHeader);
  const b = Buffer.from(expected);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

function normalizeMetaPayload(body) {
  const normalized = [];
  const entries = Array.isArray(body?.entry) ? body.entry : [];

  for (const entry of entries) {
    // Facebook Page & Instagram comments/messages
    const changes = Array.isArray(entry.changes) ? entry.changes : [];
    for (const change of changes) {
      const value = change.value || {};
      if (change.field === 'feed' && value.item === 'comment' && value.message) {
        normalized.push({
          id: `meta-fb-${value.comment_id || Date.now()}`,
          platform: 'facebook',
          type: 'commentaire',
          externalId: value.comment_id || null,
          author: value.from?.name || 'Client Facebook',
          handle: value.from?.id || 'facebook-user',
          text: value.message,
          productId: null,
          postTitle: value.post_id ? `Post ${value.post_id}` : 'Page Facebook',
          sentiment: /prix|combien|livraison|dispo|stock|commander|nheb/i.test(value.message)
            ? 'intention_achat'
            : 'neutre',
          status: 'non_repondu',
          createdAt: value.created_time
            ? new Date(value.created_time * 1000).toISOString()
            : new Date().toISOString(),
          replies: [],
        });
      }

      if (change.field === 'comments' && value.text) {
        normalized.push({
          id: `meta-ig-${value.id || Date.now()}`,
          platform: 'instagram',
          type: 'commentaire',
          externalId: value.id || null,
          author: value.from?.username || 'Client Instagram',
          handle: value.from?.username ? `@${value.from.username}` : '@instagram',
          text: value.text,
          productId: null,
          postTitle: value.media?.id ? `Media ${value.media.id}` : 'Instagram',
          sentiment: /prix|combien|livraison|dispo|stock|commander|nheb/i.test(value.text)
            ? 'intention_achat'
            : 'neutre',
          status: 'non_repondu',
          createdAt: new Date().toISOString(),
          replies: [],
        });
      }

      // WhatsApp Cloud API incoming messages
      if (change.field === 'messages' && Array.isArray(value.messages)) {
        const contacts = Array.isArray(value.contacts) ? value.contacts : [];
        for (const msg of value.messages) {
          const text = msg.text?.body || msg.button?.text || `[${msg.type || 'message'}]`;
          const contact = contacts.find((c) => c.wa_id === msg.from);
          normalized.push({
            id: `meta-wa-${msg.id || Date.now()}`,
            platform: 'whatsapp',
            type: 'message',
            externalId: msg.id || null,
            author: contact?.profile?.name || msg.from || 'Client WhatsApp',
            handle: msg.from ? `+${msg.from}` : 'WhatsApp',
            text,
            productId: null,
            postTitle: 'WhatsApp Business',
            sentiment: /prix|combien|livraison|dispo|stock|commander|nheb/i.test(text)
              ? 'intention_achat'
              : 'neutre',
            status: 'non_repondu',
            createdAt: msg.timestamp
              ? new Date(Number(msg.timestamp) * 1000).toISOString()
              : new Date().toISOString(),
            replies: [],
          });
        }
      }
    }

    // Messenger / Instagram DMs (messaging array)
    const messaging = Array.isArray(entry.messaging) ? entry.messaging : [];
    for (const evt of messaging) {
      if (evt.message?.text && !evt.message?.is_echo) {
        const isIg = body.object === 'instagram';
        normalized.push({
          id: `meta-dm-${evt.message.mid || Date.now()}`,
          platform: isIg ? 'instagram' : 'facebook',
          type: 'message',
          externalId: evt.sender?.id || null,
          author: isIg ? 'Client Instagram DM' : 'Client Messenger',
          handle: evt.sender?.id || (isIg ? '@instagram' : 'messenger'),
          text: evt.message.text,
          productId: null,
          postTitle: isIg ? 'DM Instagram' : 'Messenger',
          sentiment: /prix|combien|livraison|dispo|stock|commander|nheb/i.test(
            evt.message.text
          )
            ? 'intention_achat'
            : 'neutre',
          status: 'non_repondu',
          createdAt: evt.timestamp
            ? new Date(evt.timestamp).toISOString()
            : new Date().toISOString(),
          replies: [],
        });
      }
    }
  }

  return normalized;
}

const app = express();

// Capture raw body for Meta webhook signature verification
app.use(
  express.json({
    verify: (req, _res, buf) => {
      req.rawBody = buf;
    },
  })
);

// Health & readiness endpoint (never exposes secrets)
app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    service: 'socialhub-backend',
    timestamp: new Date().toISOString(),
    integrations: {
      facebook: Boolean(META_PAGE_ACCESS_TOKEN && META_PAGE_ID),
      instagram: Boolean(META_PAGE_ACCESS_TOKEN && IG_BUSINESS_ACCOUNT_ID),
      whatsapp: Boolean(WHATSAPP_ACCESS_TOKEN && WHATSAPP_PHONE_NUMBER_ID),
      tiktok: Boolean(TIKTOK_CLIENT_KEY),
      webhookVerifyConfigured: Boolean(META_VERIFY_TOKEN),
      signatureVerificationEnabled: Boolean(META_APP_SECRET),
    },
    receivedEventsCount: readStoredEvents().length,
  });
});

app.get('/api/integrations', (_req, res) => {
  res.json({
    webhookUrlPath: '/api/webhooks/meta',
    channels: {
      instagram: {
        configured: Boolean(META_PAGE_ACCESS_TOKEN && IG_BUSINESS_ACCOUNT_ID),
        requiredEnv: ['META_PAGE_ACCESS_TOKEN', 'IG_BUSINESS_ACCOUNT_ID', 'META_VERIFY_TOKEN'],
      },
      facebook: {
        configured: Boolean(META_PAGE_ACCESS_TOKEN && META_PAGE_ID),
        requiredEnv: ['META_PAGE_ACCESS_TOKEN', 'META_PAGE_ID', 'META_VERIFY_TOKEN'],
      },
      whatsapp: {
        configured: Boolean(WHATSAPP_ACCESS_TOKEN && WHATSAPP_PHONE_NUMBER_ID),
        requiredEnv: ['WHATSAPP_ACCESS_TOKEN', 'WHATSAPP_PHONE_NUMBER_ID', 'META_VERIFY_TOKEN'],
      },
      tiktok: {
        configured: Boolean(TIKTOK_CLIENT_KEY),
        requiredEnv: ['TIKTOK_CLIENT_KEY', 'TIKTOK_CLIENT_SECRET'],
      },
    },
  });
});

// Meta Webhook Verification (GET) — used by Facebook, Instagram & WhatsApp Cloud API
app.get('/api/webhooks/meta', (req, res) => {
  const mode = req.query['hub.mode'];
  const token = req.query['hub.verify_token'];
  const challenge = req.query['hub.challenge'];

  if (!META_VERIFY_TOKEN) {
    return res
      .status(503)
      .send('META_VERIFY_TOKEN is not configured on the server.');
  }

  if (mode === 'subscribe' && token === META_VERIFY_TOKEN) {
    return res.status(200).send(String(challenge));
  }

  return res.status(403).send('Verification token mismatch.');
});

// Meta Webhook Receiver (POST)
app.post('/api/webhooks/meta', (req, res) => {
  const signature = req.get('x-hub-signature-256');
  if (!verifyMetaSignature(req.rawBody || Buffer.from(''), signature)) {
    return res.status(401).json({ error: 'Invalid Meta signature' });
  }

  const incoming = normalizeMetaPayload(req.body);
  if (incoming.length > 0) {
    const existing = readStoredEvents();
    const knownIds = new Set(existing.map((e) => e.id));
    const merged = [
      ...incoming.filter((e) => !knownIds.has(e.id)),
      ...existing,
    ];
    saveStoredEvents(merged);
  }

  return res.status(200).json({ received: incoming.length });
});

// List normalized webhook messages received from Meta/WhatsApp
app.get('/api/inbox', (_req, res) => {
  res.json({ items: readStoredEvents() });
});

// Send a real reply via Meta Graph API (Facebook/Instagram comment or WhatsApp message)
app.post('/api/meta/reply', async (req, res) => {
  const { platform, externalId, message } = req.body || {};
  if (!platform || !externalId || !message?.trim()) {
    return res
      .status(400)
      .json({ error: 'platform, externalId and message are required' });
  }

  try {
    if (platform === 'whatsapp') {
      if (!WHATSAPP_ACCESS_TOKEN || !WHATSAPP_PHONE_NUMBER_ID) {
        return res.status(503).json({
          error: 'WhatsApp Cloud API credentials are not configured yet.',
        });
      }
      const response = await fetch(
        `https://graph.facebook.com/v21.0/${WHATSAPP_PHONE_NUMBER_ID}/messages`,
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${WHATSAPP_ACCESS_TOKEN}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            messaging_product: 'whatsapp',
            to: String(externalId).replace(/[^\d]/g, ''),
            type: 'text',
            text: { body: message.trim() },
          }),
        }
      );
      const data = await response.json();
      if (!response.ok) return res.status(response.status).json(data);
      return res.json({ ok: true, data });
    }

    if (platform === 'facebook' || platform === 'instagram') {
      if (!META_PAGE_ACCESS_TOKEN) {
        return res.status(503).json({
          error: 'META_PAGE_ACCESS_TOKEN is not configured yet.',
        });
      }
      const response = await fetch(
        `https://graph.facebook.com/v21.0/${encodeURIComponent(externalId)}/replies`,
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${META_PAGE_ACCESS_TOKEN}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ message: message.trim() }),
        }
      );
      const data = await response.json();
      if (!response.ok) return res.status(response.status).json(data);
      return res.json({ ok: true, data });
    }

    return res.status(400).json({ error: `Unsupported platform: ${platform}` });
  } catch (err) {
    return res.status(500).json({
      error: err instanceof Error ? err.message : 'Failed to reach Meta API',
    });
  }
});

// Serve built React/Vite frontend
if (fs.existsSync(DIST_DIR)) {
  app.use(express.static(DIST_DIR));
  app.use((req, res, next) => {
    if (req.method !== 'GET' || req.path.startsWith('/api/')) return next();
    res.sendFile(path.join(DIST_DIR, 'index.html'));
  });
}

app.listen(PORT, '0.0.0.0', () => {
  console.log(`SocialHub server listening on http://0.0.0.0:${PORT}`);
});
