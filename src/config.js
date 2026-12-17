// -----------------------------------------------------------------------------
// Integration configuration, filled in by the user from the manifest
// `config_schema` (`gladys.getConfig()`, `gladys.onConfigUpdated()`).
// -----------------------------------------------------------------------------

// MUST stay consistent with the `default` values of the manifest config_schema.
export const DEFAULT_CONFIG = {
  email: '',
  password: '',
  account_number: '',
  // Seconds between two reads of the FortisBC portal (usage is daily data).
  poll_frequency: 3600,
  // Daily consumption (kWh) above which `high_consumption` fires; 0 = off.
  alert_threshold_kwh: 0,
};

/**
 * Merge the user config with the defaults and force the types.
 * @param {Record<string, unknown>} raw config returned by the SDK
 */
export function normalizeConfig(raw = {}) {
  return {
    ...DEFAULT_CONFIG,
    ...raw,
    email: String(raw.email ?? '').trim(),
    password: String(raw.password ?? ''),
    account_number: String(raw.account_number ?? '').trim(),
    poll_frequency: Number(raw.poll_frequency ?? DEFAULT_CONFIG.poll_frequency),
    alert_threshold_kwh: Number(raw.alert_threshold_kwh ?? DEFAULT_CONFIG.alert_threshold_kwh),
  };
}
