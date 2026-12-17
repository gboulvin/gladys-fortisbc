// -----------------------------------------------------------------------------
// Device types: FORTISBC GAS and FORTISBC ELECTRICITY.
//
// One device per fuel and per account, both fed by the same portal read. The
// platform id is the FortisBC account number (stable, given by the user), plus
// the fuel: an external id never changes once devices exist.
// -----------------------------------------------------------------------------

import {
  createLogger,
  DEVICE_FEATURE_CATEGORIES,
  DEVICE_FEATURE_TYPES,
  DEVICE_FEATURE_UNITS,
  DEVICE_POLL_FREQUENCIES,
} from '@gladysassistant/integration-sdk';
import { usage } from '../usage.js';
import { createClient } from '../fortisbc.js';

const logger = createLogger({ name: 'energy' });

const FEATURE = { CONSUMPTION: 'daily-consumption', COST: 'daily-cost' };

const NAMES = {
  gas: { device: 'FortisBC natural gas', consumption: 'Gas consumption', cost: 'Gas cost' },
  electricity: {
    device: 'FortisBC electricity',
    consumption: 'Electricity consumption',
    cost: 'Electricity cost',
  },
};

const platformId = (config, fuel) => `${config.account_number}-${fuel}`;

export function createEnergyDevice(fuel) {
  const type = `fortisbc-${fuel}`;
  const ids = (gladys, config) => gladys.externalIds(type, platformId(config, fuel));

  return {
    key: type,
    fuel,

    deviceExternalId(gladys, config) {
      return ids(gladys, config).device;
    },

    buildDevice(gladys, config) {
      const id = ids(gladys, config);
      return {
        name: NAMES[fuel].device,
        external_id: id.device,
        // Gladys polls once a minute at most; the user's interval is applied
        // by the poll dispatcher (createPoller in ./index.js).
        should_poll: true,
        poll_frequency: DEVICE_POLL_FREQUENCIES.EVERY_MINUTES,
        features: [
          {
            name: NAMES[fuel].consumption,
            external_id: id.feature(FEATURE.CONSUMPTION),
            category: DEVICE_FEATURE_CATEGORIES.ENERGY_SENSOR,
            type: DEVICE_FEATURE_TYPES.ENERGY_SENSOR.DAILY_CONSUMPTION,
            unit: DEVICE_FEATURE_UNITS.KILOWATT_HOUR,
            min: 0,
            max: 100000,
            read_only: true,
            has_feedback: false,
            keep_history: true,
          },
          {
            name: NAMES[fuel].cost,
            external_id: id.feature(FEATURE.COST),
            category: DEVICE_FEATURE_CATEGORIES.ENERGY_SENSOR,
            type: DEVICE_FEATURE_TYPES.ENERGY_SENSOR.DAILY_CONSUMPTION_COST,
            unit: DEVICE_FEATURE_UNITS.DOLLAR,
            min: 0,
            max: 100000,
            read_only: true,
            has_feedback: false,
            keep_history: true,
          },
        ],
      };
    },

    /** Publish this fuel's reading as device states. */
    async publish(gladys, config, readings) {
      const id = ids(gladys, config);
      const reading = readings[fuel];
      await gladys.publishStates([
        {
          device_feature_external_id: id.feature(FEATURE.CONSUMPTION),
          state: reading.consumption_kwh,
        },
        { device_feature_external_id: id.feature(FEATURE.COST), state: reading.cost },
      ]);
    },

    async onPoll(gladys, config) {
      logger.info(`Polling ${fuel} usage...`);
      await this.publish(gladys, config, await usage.refresh(gladys, config));
    },

    // Feature handles for the dashboard widget (live tiles).
    consumptionFeatureId(gladys, config) {
      return ids(gladys, config).feature(FEATURE.CONSUMPTION);
    },
  };
}

export const gas = createEnergyDevice('gas');
export const electricity = createEnergyDevice('electricity');

/** Manifest action `test_connection`: log in and read, without publishing. */
export async function testConnection(config) {
  try {
    const readings = await createClient(config).fetchUsage();
    return {
      en: `FortisBC OK: ${readings.gas.consumption_kwh} kWh of gas, ${readings.electricity.consumption_kwh} kWh of electricity (${readings.gas.date}).`,
      fr: `FortisBC OK : ${readings.gas.consumption_kwh} kWh de gaz, ${readings.electricity.consumption_kwh} kWh d'électricité (${readings.gas.date}).`,
      de: `FortisBC OK: ${readings.gas.consumption_kwh} kWh Gas, ${readings.electricity.consumption_kwh} kWh Strom (${readings.gas.date}).`,
      es: `FortisBC OK: ${readings.gas.consumption_kwh} kWh de gas, ${readings.electricity.consumption_kwh} kWh de electricidad (${readings.gas.date}).`,
    };
  } catch (err) {
    // The message never carries credentials: only status or reason texts.
    throw new Error(`FortisBC: ${err.message}`, { cause: err });
  }
}
