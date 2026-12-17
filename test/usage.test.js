import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateWidgetContent } from '@gladysassistant/integration-sdk';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { readFile } from 'node:fs/promises';
import {
  DEVICE_BLUEPRINTS,
  buildDiscoveredDevices,
  createPoller,
  findBlueprintByDevice,
} from '../src/devices/index.js';
import { createUsageService, usage } from '../src/usage.js';
import { SCENE_ACTIONS } from '../src/scenes.js';
import { ENERGY_STATUS_WIDGET, WIDGETS, refreshWidgets } from '../src/widgets.js';
import { testConnection } from '../src/devices/energy.js';
import { normalizeConfig } from '../src/config.js';

const manifest = JSON.parse(
  await readFile(new URL('../gladys-assistant-integration.json', import.meta.url), 'utf8'),
);
const config = normalizeConfig({
  email: 'a@b.ca',
  password: 'pw',
  account_number: '123',
  alert_threshold_kwh: 30,
});

const reading = (date, gas, electricity) => ({
  gas: { date, consumption_kwh: gas, cost: 4 },
  electricity: { date, consumption_kwh: electricity, cost: 1.5 },
});
// A service whose portal answers the given readings, one per read.
function service(...answers) {
  let i = 0;
  return createUsageService({ clientFactory: () => ({ fetchUsage: async () => answers[i++] }) });
}

test('discovery publishes one device per fuel, valid for Gladys, only once the account is set', async () => {
  assert.deepEqual(buildDiscoveredDevices(createFakeGladys(), normalizeConfig()), []);
  const gladys = createFakeGladys();
  await gladys.publishDiscoveredDevices(buildDiscoveredDevices(gladys, config));
  assert.equal(gladys.fake.discoveredDevices.length, 2);
  const ids = gladys.fake.discoveredDevices.map((d) => d.external_id);
  assert.equal(new Set(ids).size, 2);
  for (const device of gladys.fake.discoveredDevices) {
    for (const f of device.features) {
      assert.ok(f.name && Number.isFinite(f.min) && Number.isFinite(f.max) && f.min <= f.max);
      assert.equal(typeof f.read_only, 'boolean');
      assert.equal(typeof f.has_feedback, 'boolean');
    }
  }
});

test('a device is routed back to its blueprint from its external_id', () => {
  const gladys = createFakeGladys();
  for (const bp of DEVICE_BLUEPRINTS) {
    const external_id = bp.deviceExternalId(gladys, config);
    assert.equal(findBlueprintByDevice(gladys, { external_id }, config), bp);
  }
  assert.equal(findBlueprintByDevice(gladys, { external_id: 'nope' }, config), undefined);
});

test('polling publishes the consumption and cost of the polled fuel', async (t) => {
  t.mock.timers.enable({ apis: ['Date'] });
  const gladys = createFakeGladys();
  const gas = DEVICE_BLUEPRINTS[0];
  // The shared singleton talks to the portal: stub its read.
  t.mock.method(usage, 'refresh', async () => reading('2026-12-16', 10, 5));
  const poll = createPoller();
  const device = { external_id: gas.deviceExternalId(gladys, config) };
  assert.equal(await poll(gladys, device, config), true);
  assert.equal(await poll(gladys, device, config), false, 'skipped within the interval');
  const prefix = `${device.external_id}:`;
  assert.equal(gladys.fake.lastState(`${prefix}daily-consumption`), 10);
  assert.equal(gladys.fake.lastState(`${prefix}daily-cost`), 4);
});

test('new_reading fires on a new day only, not on the first read', async () => {
  const gladys = createFakeGladys();
  const svc = service(reading('d1', 1, 1), reading('d1', 2, 2), reading('d2', 3, 3));
  for (let i = 0; i < 3; i += 1) await svc.refresh(gladys, config, { force: true });
  const events = gladys.fake.sceneEvents.filter((e) => e.key === 'new_reading');
  assert.equal(events.length, 2, 'gas and electricity, for d2 only');
  assert.deepEqual(events[0].data, { fuel: 'gas', date: 'd2', consumption_kwh: 3, cost: 4 });
});

test('high_consumption fires once per day and fuel above the threshold', async () => {
  const gladys = createFakeGladys();
  const svc = service(reading('d1', 50, 5), reading('d1', 60, 5), reading('d2', 70, 5));
  for (let i = 0; i < 3; i += 1) await svc.refresh(gladys, config, { force: true });
  const alerts = gladys.fake.sceneEvents.filter((e) => e.key === 'high_consumption');
  assert.deepEqual(
    alerts.map((e) => [e.data.fuel, e.data.date]),
    [
      ['gas', 'd1'],
      ['gas', 'd2'],
    ],
  );
  const off = createFakeGladys();
  await service(reading('d1', 999, 999)).refresh(off, normalizeConfig({ account_number: '1' }));
  assert.equal(off.fake.sceneEvents.length, 0, 'threshold 0 disables the alert');
});

test('event data only carries keys the triggers declare', async () => {
  const gladys = createFakeGladys();
  await service(reading('d1', 50, 50), reading('d2', 50, 50)).refresh(gladys, config);
  const svc = service(reading('d1', 50, 50), reading('d2', 50, 50));
  await svc.refresh(gladys, config, { force: true });
  await svc.refresh(gladys, config, { force: true });
  for (const { key, data } of gladys.fake.sceneEvents) {
    const trigger = manifest.scene_triggers.find((tr) => tr.key === key);
    const declared = [...trigger.fields, ...trigger.variables].map((f) => f.key);
    for (const k of Object.keys(data)) assert.ok(declared.includes(k), `${key}.${k}`);
  }
});

test('reads within the reuse window share one portal call', async () => {
  let calls = 0;
  const svc = createUsageService({
    clientFactory: () => ({
      fetchUsage: async () => {
        calls += 1;
        return reading('d1', 1, 1);
      },
    }),
  });
  const gladys = createFakeGladys();
  await Promise.all([svc.refresh(gladys, config), svc.refresh(gladys, config)]);
  await svc.refresh(gladys, config);
  assert.equal(calls, 1);
  await svc.refresh(gladys, config, { force: true });
  assert.equal(calls, 2);
});

test('refresh_usage reads now, publishes both fuels and returns declared outputs', async (t) => {
  t.mock.method(usage, 'refresh', async () => reading('d1', 10, 5));
  const gladys = createFakeGladys();
  const outputs = await SCENE_ACTIONS.refresh_usage(gladys, { fields: {}, config });
  assert.deepEqual(outputs, { gas_kwh: 10, electricity_kwh: 5, date: 'd1' });
  const declared = manifest.scene_actions[0].outputs.map((o) => o.key);
  for (const key of Object.keys(outputs)) assert.ok(declared.includes(key));
  assert.equal(gladys.fake.states.length, 4);
});

test('the widget is valid, its tiles are published features, its button refreshes', async (t) => {
  t.mock.method(usage, 'refresh', async () => reading('d1', 10, 5));
  const gladys = createFakeGladys();
  const widget = WIDGETS[ENERGY_STATUS_WIDGET];
  const content = await widget.get(gladys, { settings: {}, language: 'en', config });
  assert.deepEqual(validateWidgetContent(content), []);
  const featureIds = new Set(
    buildDiscoveredDevices(gladys, config).flatMap((d) => d.features.map((f) => f.external_id)),
  );
  const tiles = content.components.filter((c) => c.device_feature);
  assert.equal(tiles.length, 2);
  for (const tile of tiles) assert.ok(featureIds.has(tile.device_feature));
  const { action } = content.components.find((c) => c.type === 'button');
  const toast = await widget.action(gladys, { actionKey: action.key, params: {}, config });
  assert.ok(toast.en && toast.fr && toast.de && toast.es);
  await assert.rejects(widget.action(gladys, { actionKey: 'x', params: {}, config }), /Unknown/);
  const bare = await widget.get(gladys, {
    settings: {},
    language: 'en',
    config: normalizeConfig(),
  });
  assert.deepEqual(validateWidgetContent(bare), []);
  assert.equal(bare.components.filter((c) => c.device_feature).length, 0);
});

test('refreshWidgets nudges every widget', () => {
  const gladys = createFakeGladys();
  refreshWidgets(gladys);
  assert.deepEqual(gladys.fake.widgetRefreshes, Object.keys(WIDGETS));
});

test('testConnection answers in four languages, and wraps failures without credentials', async (t) => {
  t.mock.method(globalThis, 'fetch', async (url) => {
    const u = String(url);
    if (u.endsWith('/auth/login')) return { ok: true, json: async () => ({ token: 't' }) };
    return {
      ok: true,
      json: async () => ({ date: '2026-12-16', unit: 'kWh', consumption: 7 }),
    };
  });
  const message = await testConnection(config);
  for (const lang of ['en', 'fr', 'de', 'es']) assert.match(message[lang], /7/);
  globalThis.fetch.mock.mockImplementation(async () => ({ ok: false, status: 500 }));
  await assert.rejects(testConnection(config), (e) => /FortisBC: .*500/.test(e.message));
});
