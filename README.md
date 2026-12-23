# FloorGuard Card

Compare supply and return temperatures across **2–12 underfloor heating circuits** on one Home Assistant dashboard. Each column represents one loop, so you can see which rooms return cooler water at a glance.

![Five heating circuits with red supply, blue return and green dew point readings](https://raw.githubusercontent.com/Iceman12rico/HA_FloorGuard_Card/main/preview.svg)

*Illustration with sample readings. The header shows room temperature, relative humidity and air pressure.*

<!-- ha-marketplace:exclude-start -->

## Install with Home Assistant Marketplace (2026.11+)

[![Open FloorGuard in Home Assistant Marketplace](https://my.home-assistant.io/badges/marketplace_repository.svg)](https://my.home-assistant.io/redirect/marketplace_repository/?owner=Iceman12rico&repository=HA_FloorGuard_Card&category=plugin)

1. Open the link, choose your Home Assistant instance and confirm adding this custom repository as a dashboard plugin.
2. Install FloorGuard. If you previously added a FloorGuard resource manually, remove only that old CDN or manual resource after installation. Keep the Marketplace-managed entry.
3. Reload your dashboard and choose **Add card → FloorGuard**. Use the test readings below if you have no sensors yet.

<!-- ha-marketplace:exclude-end -->

## Read the manifold

- **Red supply pipes** carry water from right to left along the upper rail and down into each loop. The warm-colored numbers show supply temperatures.
- **Blue return pipes** lead up from each loop and to the right along the lower rail. The blue numbers show return temperatures. In the example, the kitchen drops from 33.1 °C to 27.3 °C.
- **Mint** shows the dew point supplied by your sensors. In cooling mode, compare it with the pipe temperatures to see how close they are to the dew point.

The moving highlights illustrate the pipe directions only. They do not measure flow or indicate whether a pump is running. Enable reduced motion on your device to stop the animation.

Hover over a column or focus it with the keyboard to follow one circuit. A reading briefly brightens when it changes, unless you prefer reduced motion. A dash means the reading is missing or unavailable. On narrow screens, scroll sideways to see every circuit.

## Configure your card

1. **Choose a device or use Manual.** Selecting a device fills in readings it can identify. Check the matches and fill any gaps. Manual mode lets you combine sensors from different devices or manufacturers.
2. **Choose the circuit count.** Start with five or select any count from 2 to 12. Reducing the count removes the last circuits and their assignments.
3. **Name each loop.** Enter a room name or leave it blank for a numbered header such as 01.
4. **Assign supply, return and dew point** for each loop. You can reuse one dew point entity for circuits sharing the same air. The card does not calculate dew point.
5. **Choose the room sensors** for temperature, humidity and pressure in the header.

## Try it without hardware

Enter a number instead of an entity in any field. For example, type `33.2` or `33,2` for a supply temperature. Fixed readings use °C, % or hPa and show an asterisk. You can mix them with live sensors. Saving keeps these values, so try a new card to preserve existing assignments.

<details>
<summary>Copy a five-room example into a Manual card</summary>

```yaml
type: custom:floorguard-card
temperature: 21.5
humidity: 50
pressure: 1013
circuits:
  - {name: Living room, supply: 33.2, return: 28.1, dew_point: 10.6}
  - {name: Kitchen, supply: 33.1, return: 27.3, dew_point: 10.6}
  - {name: Bathroom, supply: 32.9, return: 29, dew_point: 10.6}
  - {name: Office, supply: 33.3, return: 28.6, dew_point: 10.6}
  - {name: Hall, supply: 33, return: 27.8, dew_point: 10.6}
```

</details>

<details>
<summary>Automatic sensor matching for DIY devices</summary>

Select one device to fill matching sensors from its Home Assistant registry entries. The editor checks sensor IDs and friendly names. Use one device per manifold. Suggested entity suffixes for future firmware or DIY integrations (independent of MQTT topics):

- room_temperature, room_humidity, room_pressure
- circuit_01_supply, circuit_01_return, circuit_01_dew_point
- Repeat for consecutive circuit numbers up to 12.

The prefix can vary. German terms such as Vorlauf, Rücklauf and Taupunkt also work. The highest matched circuit number sets the initial count for a blank configuration. Ambiguous or unrecognized readings require manual review. IDs are saved at setup. To refresh after adding sensors, switch to Manual and select the device again. This clears automatic entries while retaining manual overrides. Reducing the circuit count removes trailing mappings.

</details>

<!-- ha-marketplace:exclude-start -->
<details>
<summary>Install manually without Marketplace</summary>

1. Copy floorguard-card.js into /config/www/ in Home Assistant. If you just created www, restart Home Assistant.
2. In dashboard resources add /local/floorguard-card.js as a JavaScript module. Reload the browser.
3. Edit a dashboard, add FloorGuard and choose a device or leave Manual selected. Review the assignments before saving. For narrow cards, scroll horizontally to see additional circuits.

</details>
<!-- ha-marketplace:exclude-end -->
