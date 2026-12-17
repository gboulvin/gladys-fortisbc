// -----------------------------------------------------------------------------
// FortisBC cloud client (gas and electricity, British Columbia).
//
// FortisBC publishes no documented public API: the paths below are the ones
// this integration ASSUMES for the customer portal (login, then the latest
// daily usage of an account). They live in one place, behind an injectable
// `fetch`, so they can be corrected without touching the rest of the code.
// The tests never reach the network.
// -----------------------------------------------------------------------------

export const FUELS = ['gas', 'electricity'];

// Natural gas is billed in gigajoules, Gladys stores energy in kWh.
export const KWH_PER_GJ = 1000 / 3.6;

const DEFAULT_BASE_URL = 'https://www.fortisbc.com/api/myaccount';
const REQUEST_TIMEOUT_MS = 20_000;

const toKwh = (value, unit) => (unit === 'GJ' ? value * KWH_PER_GJ : value);
const round = (value, digits = 2) => Number(value.toFixed(digits));

export class FortisBcError extends Error {}

/**
 * Create a client. Credentials come from the config, the token is kept in
 * memory only (never logged, never written to disk).
 * @param {{ email: string, password: string, account_number: string }} config
 * @param {{ fetchImpl?: typeof fetch, baseUrl?: string }} [options]
 */
export function createClient(config, { fetchImpl = globalThis.fetch, baseUrl } = {}) {
  const root = baseUrl ?? process.env.FORTISBC_API_URL ?? DEFAULT_BASE_URL;
  let token = null;

  async function request(path, init = {}) {
    const response = await fetchImpl(`${root}${path}`, {
      ...init,
      headers: {
        Accept: 'application/json',
        ...(init.body ? { 'Content-Type': 'application/json' } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
    if (!response.ok) {
      throw new FortisBcError(`FortisBC answered HTTP ${response.status}`);
    }
    return response.json();
  }

  async function login() {
    if (!config.email || !config.password || !config.account_number) {
      throw new FortisBcError('Missing credentials');
    }
    const body = await request('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email: config.email, password: config.password }),
    });
    if (!body?.token) {
      throw new FortisBcError('FortisBC returned no session token');
    }
    token = body.token;
  }

  async function fetchFuel(fuel) {
    const account = encodeURIComponent(config.account_number);
    const body = await request(`/accounts/${account}/usage?fuel=${fuel}`);
    const consumption = Number(body?.consumption);
    if (!body?.date || !Number.isFinite(consumption)) {
      throw new FortisBcError(`Unreadable ${fuel} usage`);
    }
    const cost = Number(body.cost);
    return {
      date: String(body.date),
      consumption_kwh: round(toKwh(consumption, body.unit)),
      cost: Number.isFinite(cost) ? round(cost) : 0,
    };
  }

  return {
    /** Latest daily reading of every fuel: `{ gas: {...}, electricity: {...} }`. */
    async fetchUsage() {
      await login();
      const readings = {};
      for (const fuel of FUELS) {
        readings[fuel] = await fetchFuel(fuel);
      }
      return readings;
    },
  };
}
