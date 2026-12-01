import test from 'node:test';
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { Readable } from 'node:stream';
import express from 'express';
import { SignJWT, createLocalJWKSet, exportJWK, generateKeyPair } from 'jose';
import { createApp } from '../server.js';
import { createAuthMiddleware } from '../middleware/auth.js';
import { createAuthController } from '../controllers/authController.js';
import { registerSchema, createTripSchema } from '../utils/schemas.js';
import { requireTripRole } from '../middleware/authorize.js';
import { validateBody } from '../middleware/validate.js';

function invokeApp(app, { method = 'GET', url = '/', headers = {}, body = null }) {
  return new Promise((resolve, reject) => {
    const rawBody = body ? JSON.stringify(body) : '';
    const reqStream = Readable.from(rawBody ? [Buffer.from(rawBody)] : []);

    const normalizedHeaders = Object.fromEntries(
      Object.entries(headers).map(([k, v]) => [k.toLowerCase(), v])
    );
    if (rawBody) {
      normalizedHeaders['content-type'] = normalizedHeaders['content-type'] || 'application/json';
      normalizedHeaders['content-length'] = String(Buffer.byteLength(rawBody));
    }

    const req = Object.assign(reqStream, {
      method,
      url,
      originalUrl: url,
      headers: normalizedHeaders,
      socket: { remoteAddress: '127.0.0.1' },
      connection: { remoteAddress: '127.0.0.1' },
    });

    const res = new EventEmitter();
    res.statusCode = 200;
    res.headers = {};
    res.locals = {};
    res.setHeader = (k, v) => {
      res.headers[k.toLowerCase()] = v;
    };
    res.getHeader = (k) => res.headers[k.toLowerCase()];
    res.removeHeader = (k) => {
      delete res.headers[k.toLowerCase()];
    };
    res.writeHead = (code, hdrs = {}) => {
      res.statusCode = code;
      for (const [k, v] of Object.entries(hdrs)) res.setHeader(k, v);
      return res;
    };

    const chunks = [];
    res.write = (chunk) => {
      if (chunk) chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
      return true;
    };
    res.end = (chunk) => {
      if (chunk) chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
      const text = Buffer.concat(chunks).toString('utf8');
      let json = null;
      try {
        json = text ? JSON.parse(text) : null;
      } catch {
        json = text;
      }
      resolve({ status: res.statusCode, headers: res.headers, body: json });
    };

    app.handle(req, res, reject);
  });
}

test('GET /api/health returns 200 ok', async () => {
  const app = createApp();
  const res = await invokeApp(app, { method: 'GET', url: '/api/health' });
  assert.equal(res.status, 200);
  assert.equal(res.body.status, 'ok');
  assert.equal(res.body.service, 'TravelMate API');
});

test('CORS preflight OPTIONS allows Vercel frontend origin', async () => {
  const app = createApp();
  const res = await invokeApp(app, {
    method: 'OPTIONS',
    url: '/api/auth/register',
    headers: {
      Origin: 'https://travel-mate-rust.vercel.app',
      'Access-Control-Request-Method': 'POST',
      'Access-Control-Request-Headers': 'Content-Type,Authorization',
    },
  });
  assert.equal(res.status, 204);
  assert.equal(res.headers['access-control-allow-origin'], 'https://travel-mate-rust.vercel.app');
});

test('Protected route rejects missing Bearer token with 401', async () => {
  const app = createApp();
  const res = await invokeApp(app, { method: 'GET', url: '/api/trips' });
  assert.equal(res.status, 401);
});

test('Auth middleware rejects invalid token and enforces roles & Zod validation', async () => {
  const fakeSupabase = {
    auth: {
      async getUser(token) {
        if (token === 'valid-jwt') {
          return {
            data: {
              user: {
                id: 'user-1',
                email: 'test@travelmate.app',
                user_metadata: { full_name: 'Tester' },
              },
            },
            error: null,
          };
        }
        return { data: { user: null }, error: new Error('Invalid token') };
      },
    },
    from(table) {
      if (table === 'profiles') {
        return { upsert: async () => ({ error: null }) };
      }
      if (table === 'trip_members') {
        return {
          select() {
            return this;
          },
          eq() {
            return this;
          },
          maybeSingle: async () => ({
            data: { id: 'tm-1', trip_id: 't-1', user_id: 'user-1', role: 'member' },
            error: null,
          }),
        };
      }
      return {};
    },
  };

  const app = express();
  app.use(express.json());
  const auth = createAuthMiddleware({ supabaseClient: fakeSupabase });

  app.delete('/trips/:id', auth, requireTripRole(['owner']), (_req, res) => {
    res.json({ deleted: true });
  });
  app.post('/trips', auth, validateBody(createTripSchema), (req, res) => {
    res.status(201).json({ body: req.body, userId: req.user.id });
  });

  // Bad token -> 401
  const badRes = await invokeApp(app, {
    method: 'DELETE',
    url: '/trips/t-1',
    headers: { Authorization: 'Bearer bad-jwt' },
  });
  assert.equal(badRes.status, 401);

  // Valid token, role 'member', endpoint requires 'owner' -> 403
  const forbiddenRes = await invokeApp(app, {
    method: 'DELETE',
    url: '/trips/t-1',
    headers: { Authorization: 'Bearer valid-jwt' },
  });
  assert.equal(forbiddenRes.status, 403);

  // Invalid body -> 400
  const invalidBodyRes = await invokeApp(app, {
    method: 'POST',
    url: '/trips',
    headers: { Authorization: 'Bearer valid-jwt' },
    body: { name: 'A', destination: 'B', start_date: 'bad', end_date: '2026-12-10' },
  });
  assert.equal(invalidBodyRes.status, 400);

  // Valid body -> 201 and userId derived strictly from verified token
  const okRes = await invokeApp(app, {
    method: 'POST',
    url: '/trips',
    headers: { Authorization: 'Bearer valid-jwt' },
    body: {
      name: 'Kyoto Crew',
      destination: 'Kyoto, Japan',
      start_date: '2026-12-10',
      end_date: '2026-12-15',
      total_budget: 90000,
    },
  });
  assert.equal(okRes.status, 201);
  assert.equal(okRes.body.userId, 'user-1');
});

test('Auth middleware verifies asymmetric ES256 JWT via JWKS', async () => {
  const { publicKey, privateKey } = await generateKeyPair('ES256');
  const publicJwk = await exportJWK(publicKey);
  publicJwk.kid = 'test-es256-key';
  publicJwk.alg = 'ES256';
  publicJwk.use = 'sig';
  const jwksSet = createLocalJWKSet({ keys: [publicJwk] });

  const issuer = 'https://example.supabase.co/auth/v1';
  const signedJwt = await new SignJWT({
    email: 'jwks@travelmate.app',
    user_metadata: { full_name: 'JWKS User' },
  })
    .setProtectedHeader({ alg: 'ES256', kid: 'test-es256-key' })
    .setSubject('user-jwks-1')
    .setIssuer(issuer)
    .setAudience('authenticated')
    .setIssuedAt()
    .setExpirationTime('10m')
    .sign(privateKey);

  const fakeSupabase = {
    auth: {
      async getUser() {
        throw new Error('getUser should not be called when JWKS verifies token');
      },
    },
    from() {
      return { upsert: async () => ({ error: null }) };
    },
  };

  const app = express();
  app.use(express.json());
  const auth = createAuthMiddleware({ supabaseClient: fakeSupabase, jwksSet, issuer });
  app.get('/whoami', auth, (req, res) => res.json({ user: req.user }));

  const validRes = await invokeApp(app, {
    method: 'GET',
    url: '/whoami',
    headers: { Authorization: `Bearer ${signedJwt}` },
  });
  assert.equal(validRes.status, 200);
  assert.equal(validRes.body.user.id, 'user-jwks-1');
  assert.equal(validRes.body.user.full_name, 'JWKS User');

  const forgedRes = await invokeApp(app, {
    method: 'GET',
    url: '/whoami',
    headers: { Authorization: `Bearer ${signedJwt}tampered` },
  });
  assert.equal(forgedRes.status, 401);
});

test('POST /api/auth/register creates auto-confirmed user and prevents duplicate email', async () => {
  const createdCalls = [];
  const fakeSupabase = {
    auth: {
      admin: {
        async createUser(payload) {
          createdCalls.push(payload);
          if (payload.email === 'exists@travelmate.app') {
            return { data: null, error: { message: 'User already registered', status: 422 } };
          }
          return {
            data: { user: { id: 'new-user-1', email: payload.email } },
            error: null,
          };
        },
      },
    },
    from() {
      return { upsert: async () => ({ error: null }) };
    },
  };

  const app = express();
  app.use(express.json());
  const { register } = createAuthController({ supabaseClient: fakeSupabase });
  app.post('/api/auth/register', validateBody(registerSchema), register);
  app.use((err, _req, res, _next) => {
    res.status(err.statusCode || 500).json({ error: err.message });
  });

  const okRes = await invokeApp(app, {
    method: 'POST',
    url: '/api/auth/register',
    body: {
      fullName: 'Arun Reddy',
      email: 'Arun@TravelMate.app',
      password: 'password123',
    },
  });
  assert.equal(okRes.status, 201);
  assert.equal(okRes.body.user.email, 'arun@travelmate.app');
  assert.equal(createdCalls[0].email_confirm, true);

  const dupRes = await invokeApp(app, {
    method: 'POST',
    url: '/api/auth/register',
    body: {
      fullName: 'Existing User',
      email: 'exists@travelmate.app',
      password: 'password123',
    },
  });
  assert.equal(dupRes.status, 409);
});
