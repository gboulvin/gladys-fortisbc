# FortisBC

Natural gas and electricity usage from your FortisBC account (British Columbia).

## Installation

In Gladys, open **Integrations**, then the external integrations store, search for **FortisBC** and click **Install**. Wait for the container to start.

## Configuration

Open the **Configuration** tab and fill in the email and password of your FortisBC My Account, and your account number (printed on the bill). The password is stored as a secret and never logged. Use **Test the connection** to check them. FortisBC publishes usage once a day, so the default refresh interval is one hour. Set a daily kWh limit to enable the _High consumption_ trigger (0 disables it).

## Devices

Two devices are created: **FortisBC natural gas** and **FortisBC electricity**. Each has the daily consumption (kWh; gas is converted from gigajoules) and the daily cost (CAD).

## Scenes and dashboards

- Trigger **New usage reading**: FortisBC published a new day (filter by fuel). Variables: fuel, date, consumption_kwh, cost.
- Trigger **High consumption**: a day is above your limit, once per day and fuel.
- Action **Refresh FortisBC usage**: reads now; outputs gas_kwh, electricity_kwh, date.
- Widget **FortisBC usage**: live gas and electricity tiles, last reading date, a refresh button.

## Good to know

This integration uses the FortisBC online portal (cloud only, Canada). FortisBC offers no documented public API: if the portal changes, readings may fail until the integration is updated. Nothing is stored on disk.
