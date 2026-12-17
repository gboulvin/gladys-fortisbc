# FortisBC

Gas- und Stromverbrauch Ihres FortisBC-Kontos (British Columbia).

## Installation

Öffnen Sie in Gladys **Integrationen** und den Store für externe Integrationen, suchen Sie **FortisBC** und klicken Sie auf **Installieren**. Warten Sie, bis der Container gestartet ist.

## Konfiguration

Öffnen Sie den Tab **Konfiguration** und geben Sie E-Mail und Passwort Ihres FortisBC-Kontos sowie Ihre Kontonummer (auf der Rechnung) ein. Das Passwort wird als Geheimnis gespeichert und nie protokolliert. **Verbindung testen** prüft die Angaben. FortisBC veröffentlicht den Verbrauch einmal täglich, daher beträgt das Standardintervall eine Stunde. Legen Sie ein Tageslimit in kWh fest, um den Auslöser _Hoher Verbrauch_ zu aktivieren (0 deaktiviert ihn).

## Geräte

Es werden zwei Geräte angelegt: **FortisBC Erdgas** und **FortisBC Strom**. Jedes liefert den Tagesverbrauch (kWh; Gas wird aus Gigajoule umgerechnet) und die Tageskosten (CAD).

## Szenen und Dashboards

- Auslöser **Neue Verbrauchsablesung**: FortisBC hat einen neuen Tag veröffentlicht (Filter nach Energieart). Variablen: fuel, date, consumption_kwh, cost.
- Auslöser **Hoher Verbrauch**: ein Tag liegt über Ihrem Limit, einmal pro Tag und Energieart.
- Aktion **FortisBC-Verbrauch aktualisieren**: liest sofort; Ausgaben gas_kwh, electricity_kwh, date.
- Widget **FortisBC-Verbrauch**: Live-Kacheln für Gas und Strom, Datum der letzten Ablesung, Aktualisieren-Schaltfläche.

## Wissenswert

Diese Integration nutzt das FortisBC-Onlineportal (nur Cloud, Kanada). FortisBC bietet keine dokumentierte öffentliche API: Ändert sich das Portal, können Ablesungen bis zu einem Update fehlschlagen. Es wird nichts auf die Festplatte geschrieben.
