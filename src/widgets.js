// -----------------------------------------------------------------------------
// Dashboard widget: yesterday's gas and electricity at a glance.
// -----------------------------------------------------------------------------

import { createLogger, WIDGET_COLORS } from '@gladysassistant/integration-sdk';
import { gas, electricity } from './devices/energy.js';
import { refreshNow } from './scenes.js';
import { usage } from './usage.js';

const logger = createLogger({ name: 'widgets' });

export const ENERGY_STATUS_WIDGET = 'energy_status';
const ACTIONS = { REFRESH: 'refresh' };

export const WIDGETS = {
  [ENERGY_STATUS_WIDGET]: {
    async get(gladys, { config }) {
      logger.debug(`onWidgetGet <- ${ENERGY_STATUS_WIDGET}`);
      const components = [];
      // Live tiles only make sense once the account (hence the ids) is known.
      if (config.account_number) {
        components.push(
          {
            type: 'value',
            label: { en: 'Gas', fr: 'Gaz', de: 'Gas', es: 'Gas' },
            icon: 'flame',
            device_feature: gas.consumptionFeatureId(gladys, config),
          },
          {
            type: 'value',
            label: { en: 'Electricity', fr: 'Électricité', de: 'Strom', es: 'Electricidad' },
            icon: 'zap',
            device_feature: electricity.consumptionFeatureId(gladys, config),
          },
        );
      }
      const latest = usage.latest();
      components.push({
        type: 'status',
        items: [
          {
            label: {
              en: 'Last reading',
              fr: 'Dernier relevé',
              de: 'Letzte Ablesung',
              es: 'Última lectura',
            },
            icon: 'calendar',
            value: latest
              ? latest.gas.date
              : { en: 'None yet', fr: 'Aucun pour l’instant', de: 'Noch keine', es: 'Ninguna aún' },
            color: latest ? WIDGET_COLORS.SUCCESS : WIDGET_COLORS.NEUTRAL,
          },
        ],
      });
      components.push({
        type: 'button',
        label: {
          en: 'Refresh now',
          fr: 'Actualiser',
          de: 'Jetzt aktualisieren',
          es: 'Actualizar ahora',
        },
        icon: 'refresh-cw',
        style: 'secondary',
        action: { key: ACTIONS.REFRESH },
      });
      return { ttl_seconds: 300, components };
    },

    async action(gladys, { actionKey, config }) {
      logger.info(`onWidgetAction <- ${ENERGY_STATUS_WIDGET}.${actionKey}`);
      if (actionKey !== ACTIONS.REFRESH) {
        throw new Error(`Unknown widget action: ${actionKey}`);
      }
      await refreshNow(gladys, config);
      return {
        en: 'FortisBC data refreshed.',
        fr: 'Données FortisBC actualisées.',
        de: 'FortisBC-Daten aktualisiert.',
        es: 'Datos de FortisBC actualizados.',
      };
    },
  },
};

/** Nudge the core to re-pull every widget now instead of waiting for the TTL. */
export function refreshWidgets(gladys) {
  for (const key of Object.keys(WIDGETS)) {
    gladys.requestWidgetRefresh(key);
  }
}
