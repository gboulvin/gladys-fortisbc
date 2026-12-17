// -----------------------------------------------------------------------------
// Shared usage cache.
//
// Gas and electricity come from the same portal session: one refresh reads
// both fuels, whoever asks (a poll of either device, a scene action, the
// dashboard widget). Scene triggers are fired here, once per fact:
//   - `new_reading`      the portal moved on to a new day for a fuel;
//   - `high_consumption` the day's consumption is above the configured limit.
// -----------------------------------------------------------------------------

import { createLogger } from '@gladysassistant/integration-sdk';
import { FUELS, createClient } from './fortisbc.js';

const logger = createLogger({ name: 'usage' });

export const NEW_READING_TRIGGER = 'new_reading';
export const HIGH_CONSUMPTION_TRIGGER = 'high_consumption';
export const SCENE_TRIGGER_KEYS = [NEW_READING_TRIGGER, HIGH_CONSUMPTION_TRIGGER];

// Two pollers (gas + electricity) tick together: the second reuses the read.
const REUSE_WINDOW_MS = 30_000;

export function createUsageService({ clientFactory = createClient } = {}) {
  let readings = null;
  let readAt = 0;
  let inflight = null;
  const lastDate = {}; // fuel -> last reading date seen
  const alertedDate = {}; // fuel -> date already alerted

  async function fireEvents(gladys, config, next) {
    for (const fuel of FUELS) {
      const reading = next[fuel];
      const data = { fuel, date: reading.date, consumption_kwh: reading.consumption_kwh };
      data.cost = reading.cost;
      // The first read after a start is a baseline, not news.
      if (lastDate[fuel] !== undefined && lastDate[fuel] !== reading.date) {
        await gladys.publishSceneEvent(NEW_READING_TRIGGER, data);
      }
      lastDate[fuel] = reading.date;
      if (
        config.alert_threshold_kwh > 0 &&
        reading.consumption_kwh > config.alert_threshold_kwh &&
        alertedDate[fuel] !== reading.date
      ) {
        alertedDate[fuel] = reading.date;
        await gladys.publishSceneEvent(HIGH_CONSUMPTION_TRIGGER, data);
      }
    }
  }

  async function read(gladys, config) {
    const next = await clientFactory(config).fetchUsage();
    readings = next;
    readAt = Date.now();
    try {
      await fireEvents(gladys, config, next);
    } catch (err) {
      // A refused event must not lose the reading.
      logger.error('Publishing a scene event failed', err);
    }
    return next;
  }

  return {
    /** Latest readings, read from FortisBC unless a fresh read exists. */
    async refresh(gladys, config, { force = false } = {}) {
      if (!force && readings && Date.now() - readAt < REUSE_WINDOW_MS) {
        return readings;
      }
      inflight ??= read(gladys, config).finally(() => {
        inflight = null;
      });
      return inflight;
    },
    /** Last readings known, or null before the first successful read. */
    latest() {
      return readings;
    },
    lastReadAt() {
      return readAt || null;
    },
  };
}

export const usage = createUsageService();
