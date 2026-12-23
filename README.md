# FloorGuard Card

Free, manufacturer-independent Home Assistant dashboard module. Read-only. No build, broker credentials, account with a vendor or network requests required by the card.

<!-- ha-marketplace:exclude-start -->

## Install through Marketplace (Home Assistant 2026.11+)

[![Open FloorGuard in Home Assistant Marketplace](https://my.home-assistant.io/badges/marketplace_repository.svg)](https://my.home-assistant.io/redirect/marketplace_repository/?owner=Iceman12rico&repository=HA_FloorGuard_Card&category=plugin)

1. Open the link, choose your Home Assistant instance and confirm adding this custom repository as a dashboard plugin.
2. Install FloorGuard. If you previously added a FloorGuard resource manually, remove only that old CDN or manual resource after installation. Keep the Marketplace-managed entry.
3. Reload your dashboard and choose **Add card → FloorGuard**. Use the test readings below if you have no sensors yet.

## Alternative manual installation

1. Copy floorguard-card.js into /config/www/ in Home Assistant. If you just created www, restart Home Assistant.
2. In dashboard resources add /local/floorguard-card.js as a JavaScript module. Reload the browser.
3. Edit a dashboard, add FloorGuard and choose a device or leave Manual selected. Review the assignments before saving. For narrow cards, scroll horizontally to see additional circuits.

<!-- ha-marketplace:exclude-end -->

## Device setup

Select one device to fill matching sensors from its Home Assistant registry entries. The editor checks sensor IDs and friendly names. Use one device per manifold. Suggested entity suffixes for future firmware or DIY integrations (independent of MQTT topics):

- room_temperature, room_humidity, room_pressure
- circuit_01_supply, circuit_01_return, circuit_01_dew_point
- Repeat for consecutive circuit numbers up to 12.

The prefix can vary. German terms such as Vorlauf, Rücklauf and Taupunkt also work. The highest matched circuit number sets the initial count for a blank configuration. Ambiguous or unrecognized readings require manual review. IDs are saved at setup. To refresh after adding sensors, switch to Manual and select the device again. This clears automatic entries while retaining manual overrides. Reducing the circuit count removes trailing mappings.

## Manual setup

Choose 2–12 circuits. Enter any numeric entity IDs, including entities from different devices. Leave the name blank to show the circuit number. Missing or unavailable readings display a dash. Dew points must be supplied by entities. A single shared room dew point may be assigned to several circuits. No water flow is inferred.

Minimal YAML example with illustrative IDs:

```yaml
type: custom:floorguard-card
temperature: sensor.room_temperature
humidity: sensor.room_humidity
pressure: sensor.room_pressure
circuits:
  - name: Kitchen
    supply: sensor.kitchen_supply
    return: sensor.kitchen_return
    dew_point: sensor.room_dew_point
  - supply: sensor.hall_supply
    return: sensor.hall_return
    dew_point: sensor.room_dew_point
```

## Verification

Run node test.cjs with Node 20 or newer. Tests use simulated entities and a minimal DOM substitute. Verify actual rendering, picker behavior and readings on your Home Assistant installation before deployment.

## Test readings (0.1.2)

Type a number without units in any sensor field. Both 33.2 and 33,2 work in the editor. In YAML use a decimal point. Fixed readings show an asterisk and use °C, % or hPa. They are saved with the card and replace that field's entity until you change it back. To preserve your existing mappings, test in a new card or cancel the edit without saving. No device or Home Assistant state is changed.

```yaml
type: custom:floorguard-card
temperature: 21.5
humidity: 50
pressure: 1013
circuits:
  - {supply: 33.2, return: 28.1, dew_point: 10.6}
  - {supply: 33.1, return: 27.3, dew_point: 10.6}
  - {supply: 32.9, return: 29, dew_point: 10.6}
  - {supply: 33.3, return: 28.6, dew_point: 10.6}
  - {supply: 33, return: 27.8, dew_point: 10.6}
```
