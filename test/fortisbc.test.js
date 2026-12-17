import { test } from 'node:test';
import assert from 'node:assert/strict';
import { KWH_PER_GJ, createClient } from '../src/fortisbc.js';

const config = { email: 'a@b.ca', password: 'pw', account_number: '123' };

function fakeFetch(handlers) {
  const calls = [];
  const impl = async (url, init) => {
    calls.push({ url, init });
    const path = new URL(url).pathname + new URL(url).search;
    const handler = handlers[path];
    if (!handler) return { ok: false, status: 404, json: async () => ({}) };
    return handler(init);
  };
  impl.calls = calls;
  return impl;
}
const ok = (body) => () => ({ ok: true, status: 200, json: async () => body });

const portal = () =>
  fakeFetch({
    '/api/auth/login': ok({ token: 'tok' }),
    '/api/accounts/123/usage?fuel=gas': ok({
      date: '2026-12-16',
      unit: 'GJ',
      consumption: 0.36,
      cost: 5.234,
    }),
    '/api/accounts/123/usage?fuel=electricity': ok({
      date: '2026-12-16',
      unit: 'kWh',
      consumption: 12.5,
    }),
  });

test('fetchUsage logs in, reads both fuels and converts gas from GJ to kWh', async () => {
  const fetchImpl = portal();
  const readings = await createClient(config, {
    fetchImpl,
    baseUrl: 'https://x.test/api',
  }).fetchUsage();
  assert.equal(readings.gas.consumption_kwh, Number((0.36 * KWH_PER_GJ).toFixed(2)));
  assert.equal(readings.gas.cost, 5.23);
  assert.equal(readings.electricity.consumption_kwh, 12.5);
  assert.equal(readings.electricity.cost, 0);
  assert.equal(fetchImpl.calls[1].init.headers.Authorization, 'Bearer tok');
});

test('a refused login or a bad payload fails without leaking the credentials', async () => {
  const refused = fakeFetch({
    '/api/auth/login': () => ({ ok: false, status: 401, json: async () => ({}) }),
  });
  await assert.rejects(
    createClient(config, { fetchImpl: refused, baseUrl: 'https://x.test/api' }).fetchUsage(),
    (err) => /HTTP 401/.test(err.message) && !err.message.includes('pw'),
  );
  const bad = fakeFetch({
    '/api/auth/login': ok({ token: 'tok' }),
    '/api/accounts/123/usage?fuel=gas': ok({ date: '2026-12-16', consumption: 'n/a' }),
  });
  await assert.rejects(
    createClient(config, { fetchImpl: bad, baseUrl: 'https://x.test/api' }).fetchUsage(),
    /Unreadable gas usage/,
  );
});

test('missing credentials fail before any request', async () => {
  const fetchImpl = portal();
  await assert.rejects(
    createClient({ ...config, password: '' }, { fetchImpl }).fetchUsage(),
    /Missing credentials/,
  );
  assert.equal(fetchImpl.calls.length, 0);
});
