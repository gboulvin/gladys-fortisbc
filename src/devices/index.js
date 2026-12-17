// -----------------------------------------------------------------------------
// Device registry: the FortisBC gas and electricity devices (see ./energy.js).
// Each blueprint exposes key, deviceExternalId(gladys, config),
// buildDevice(gladys, config) and onPoll(gladys, config). Every feature
// carries `name`, `min`, `max`, `read_only` and `has_feedback`.
// -----------------------------------------------------------------------------

import { DEVICE_POLL_FREQUENCIES } from '@gladysassistant/integration-sdk';
import { gas, electricity } from './energy.js';

export const DEVICE_BLUEPRINTS = [gas, electricity];

/**
 * Build the discovery payload for Gladys. Nothing is published until the user
 * gave the account number: the external ids are built from it.
 */
export function buildDiscoveredDevices(gladys, config) {
  if (!config.account_number) {
    return [];
  }
  return DEVICE_BLUEPRINTS.map((bp) => bp.buildDevice(gladys, config));
}

/** Find the blueprint that owns a device, from its external_id. */
export function findBlueprintByDevice(gladys, device, config) {
  if (!config.account_number) {
    return undefined;
  }
  return DEVICE_BLUEPRINTS.find((bp) => bp.deviceExternalId(gladys, config) === device.external_id);
}

// Gladys' poll ticks drift by a few milliseconds: a read due within the next
// half-minute runs now, so a 3600 s interval does not slip to 3660 s.
const POLL_TOLERANCE_MS = DEVICE_POLL_FREQUENCIES.EVERY_MINUTES / 2;

/**
 * Create the `onPoll` dispatcher: route the poll to the owner blueprint, at
 * the refresh interval the user chose (`poll_frequency`, in seconds). Gladys
 * polls once a minute; the slower interval is applied by skipping polls.
 * Resolves `true` when read, `false` when skipped. A failed read is retried at
 * the next poll.
 */
export function createPoller() {
  const lastReads = new Map();
  return async function pollDevice(gladys, device, config) {
    const blueprint = findBlueprintByDevice(gladys, device, config);
    if (!blueprint) {
      return false;
    }
    const now = Date.now();
    const lastRead = lastReads.get(device.external_id);
    if (
      lastRead !== undefined &&
      now - lastRead < config.poll_frequency * 1000 - POLL_TOLERANCE_MS
    ) {
      return false;
    }
    await blueprint.onPoll(gladys, config);
    lastReads.set(device.external_id, now);
    return true;
  };
}
