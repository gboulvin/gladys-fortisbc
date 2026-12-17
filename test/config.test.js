import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalizeConfig, DEFAULT_CONFIG } from '../src/config.js';

test('normalizeConfig returns the defaults when called with no argument', () => {
  assert.deepEqual(normalizeConfig(), DEFAULT_CONFIG);
});

test('normalizeConfig trims text and coerces numeric strings from a form', () => {
  const config = normalizeConfig({
    email: ' a@b.ca ',
    account_number: ' 123 ',
    poll_frequency: '600',
    alert_threshold_kwh: '40',
  });
  assert.equal(config.email, 'a@b.ca');
  assert.equal(config.account_number, '123');
  assert.equal(config.poll_frequency, 600);
  assert.equal(config.alert_threshold_kwh, 40);
});
