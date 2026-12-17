// -----------------------------------------------------------------------------
// Scene actions (manifest `scene_actions`), keyed by the manifest `key`.
// Scene TRIGGERS are fired by the usage service (src/usage.js).
// -----------------------------------------------------------------------------

import { createLogger } from '@gladysassistant/integration-sdk';
import { DEVICE_BLUEPRINTS } from './devices/index.js';
import { usage } from './usage.js';

const logger = createLogger({ name: 'scenes' });

/**
 * Read FortisBC now and publish both fuels. Shared by the scene action and the
 * widget button.
 */
export async function refreshNow(gladys, config) {
  const readings = await usage.refresh(gladys, config, { force: true });
  for (const blueprint of DEVICE_BLUEPRINTS) {
    await blueprint.publish(gladys, config, readings);
  }
  return readings;
}

export const SCENE_ACTIONS = {
  // Throwing fails this action only: the scene logs it and goes on.
  async refresh_usage(gladys, { config }) {
    logger.info('Scene action refresh_usage');
    const readings = await refreshNow(gladys, config);
    return {
      gas_kwh: readings.gas.consumption_kwh,
      electricity_kwh: readings.electricity.consumption_kwh,
      date: readings.gas.date,
    };
  },
};
