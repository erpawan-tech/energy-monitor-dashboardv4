# 3-Phase Energy Monitor Dashboard

Live web dashboard for a 3-phase pump energy monitor built on an **ESP32** with a **SIMCom A7670C** LTE modem. The device publishes readings over MQTT; this page subscribes from the browser and shows them in real time. No backend server is needed.

**Live demo:** https://erpawan-tech.github.io/energy-monitor-dashboardv4/ (shows OFFLINE unless the device is powered and publishing)

![HTML](https://img.shields.io/badge/HTML5-E34F26?style=flat&logo=html5&logoColor=white)
![CSS](https://img.shields.io/badge/CSS3-1572B6?style=flat&logo=css3&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=flat&logo=javascript&logoColor=black)
![MQTT](https://img.shields.io/badge/MQTT-660066?style=flat&logo=mqtt&logoColor=white)
![ESP32](https://img.shields.io/badge/ESP32-E7352C?style=flat&logo=espressif&logoColor=white)

## How it works

```
CTs + ZMPT101B ──> ESP32 (measures V, I, P, PF) ──> A7670C (LTE) ──MQTT──> broker.emqx.io ──WebSocket──> this dashboard
```

| Shown | Details |
| --- | --- |
| Pump status | RUNNING / STOPPED from the device |
| Per phase (R, Y, B) | Voltage, current, power, power factor |
| Totals | Total power (W), energy (Wh) |
| Link health | GSM/LTE registration, device MQTT, broker connection, LTE signal (dBm) |
| Alerts | Device alert text, shown in a banner |

- The device's `status` topic (with an MQTT last-will message) marks it ONLINE or OFFLINE at once.
- If no data arrives for 30 s, the page clears the values and shows OFFLINE, so stale readings never look live.
- Power factor shows N/A until the device reports that real power is validated.

## MQTT

| Setting | Value |
| --- | --- |
| Broker | `wss://broker.emqx.io:8084/mqtt` (public test broker) |
| Data topic | `Device999/pumpDevice999` (JSON) |
| Status topic | `Device999/pumpDevice999/status` (`ONLINE` / `OFFLINE`) |

Example data message (fields the page reads):

```json
{
  "deviceID": "pumpDevice999",
  "vR": 231.4, "vY": 229.8, "vB": 230.6,
  "iR": 3.12, "iY": 3.05, "iB": 3.20,
  "pR": 640.2, "pY": 625.7, "pB": 655.1,
  "pfR": 0.89, "pfY": 0.89, "pfB": 0.89,
  "realPowerValidated": true,
  "totalRealPower": 1921.0, "energyWh": 845.3,
  "sigDbm": -71, "pumpState": "RUN",
  "networkRegistered": true, "dataAttached": true, "pdpActive": true,
  "mqttConnected": true, "batteryEnabled": false, "alert": "none"
}
```

The broker is public, so anyone who knows the topic can read or publish to it. Use a private broker with authentication for a real deployment.

## Run it

Static files only: open `index.html` in a browser, or serve the folder (it is published with GitHub Pages; `.nojekyll` keeps Pages from processing it).

To point it at another device, change `MQTT_URL`, `DATA_TOPIC` and `STATUS_TOPIC` at the top of `app.js`.

## Related

- [ZMPT101B-to-ESP32-connection](https://github.com/erpawan-tech/ZMPT101B-to-ESP32-connection): voltage sensor to ESP32 ADC protection circuit
- Earlier dashboard versions: [v1](https://github.com/erpawan-tech/energy-monitor-dashboard), [v2](https://github.com/erpawan-tech/energy-monitor-dashboardv2), [v3](https://github.com/erpawan-tech/energy-monitor-dashboardv3)

## License

[MIT](LICENSE) (c) 2026 Pawan Singh.
