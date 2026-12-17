/* Live 3-Phase Energy Monitor
   Matched to ESP32/A7670C final firmware V4.
*/
"use strict";

const MQTT_URL = "wss://broker.emqx.io:8084/mqtt";
const DATA_TOPIC = "Device999/pumpDevice999";
const STATUS_TOPIC = "Device999/pumpDevice999/status";
const OFFLINE_TIMEOUT_MS = 30000;

let client = null;
let lastDataAt = 0;

const $ = (id) => document.getElementById(id);

function setText(id, value) {
  const el = $(id);
  if (el) el.textContent = value;
}

function fmt(value, digits = 2) {
  const n = Number(value);
  return Number.isFinite(n) ? n.toFixed(digits) : "--";
}

function setOnline() {
  const dot = $("deviceDot");
  if (dot) dot.className = "dot online";
  setText("deviceStatus", "ONLINE");
}

function clearLiveValues() {
  setText("pumpState", "--");
  ["R", "Y", "B"].forEach((p) => {
    setText("v" + p, "--");
    setText("i" + p, "--");
    setText("p" + p, "--");
    setText("pf" + p, "--");
  });
  setText("totalPower", "--");
  setText("signal", "--");
  setText("gsm", "OFFLINE");
  setText("deviceMqtt", "OFFLINE");
}

function setOffline(reason = "No device data") {
  const dot = $("deviceDot");
  if (dot) dot.className = "dot offline";
  setText("deviceStatus", "OFFLINE");
  clearLiveValues();
  setText("lastUpdate", reason);
}

function updateDashboard(d) {
  setText("deviceId", d.deviceID || "pumpDevice999");

  ["R", "Y", "B"].forEach((p) => {
    setText("v" + p, fmt(d["v" + p]));
    setText("i" + p, fmt(d["i" + p]));

    const power = Number(d["p" + p]);
    const apparent = Number(d["v" + p]) * Number(d["i" + p]);
    setText("p" + p, fmt(Number.isFinite(power) ? power : apparent) + " W");

    const pf = Number(d["pf" + p]);
    setText("pf" + p,
      Number.isFinite(pf) && d.realPowerValidated ? pf.toFixed(2) : "N/A");
  });

  setText("totalPower", fmt(d.totalRealPower ?? d.totalApparentPower));
  setText("energy", fmt(d.energyWh));

  const signal = Number(d.sigDbm);
  setText("signal", Number.isFinite(signal) ? String(signal) : "--");

  const running = String(d.pumpState || "").toUpperCase() === "RUN";
  setText("pumpState", running ? "RUNNING" : "STOPPED");

  setText("battery", d.batteryEnabled ? "ENABLED" : "DISABLED");
  const networkOk = d.networkRegistered === true &&
                    d.dataAttached === true &&
                    d.pdpActive === true;
  const deviceMqttOk = d.mqttConnected === true;
  setText("gsm", networkOk ? "ONLINE" : "OFFLINE");
  setText("deviceMqtt", deviceMqttOk ? "ONLINE" : "OFFLINE");

  const alert = String(d.alert || "").trim();
  setText("alertText", alert || "No alert");
  const panel = $("alertPanel");
  if (panel) panel.classList.toggle(
    "hidden",
    !alert || alert.toLowerCase() === "none"
  );

  setOnline();
  setText("lastUpdate", new Date().toLocaleTimeString());
  lastDataAt = Date.now();
}

function handleStatus(value) {
  const status = String(value).trim().toUpperCase();
  if (status === "ONLINE") {
    setOnline();
    setText("deviceMqtt", "ONLINE");
  } else if (status === "OFFLINE") {
    setOffline("Device reported OFFLINE");
  }
}

function connect() {
  if (typeof mqtt === "undefined") {
    setOffline("MQTT library unavailable");
    setText("mqtt", "ERROR");
    return;
  }

  const clientId =
    "dashboard_pumpDevice999_" + Math.random().toString(16).slice(2);

  client = mqtt.connect(MQTT_URL, {
    clientId,
    clean: true,
    keepalive: 30,
    connectTimeout: 10000,
    reconnectPeriod: 3000
  });

  client.on("connect", () => {
    setText("mqtt", "CONNECTED");

    client.subscribe([DATA_TOPIC, STATUS_TOPIC], { qos: 0 }, (err) => {
      if (err) {
        console.error("MQTT subscribe:", err);
        setText("mqtt", "SUBSCRIBE ERROR");
      } else {
        console.log("Subscribed:", DATA_TOPIC, STATUS_TOPIC);
      }
    });
  });

  client.on("reconnect", () => setText("mqtt", "RECONNECTING"));
  client.on("offline", () => setText("mqtt", "DISCONNECTED"));
  client.on("close", () => setText("mqtt", "DISCONNECTED"));
  client.on("error", (err) => console.error("MQTT:", err));

  client.on("message", (topic, message) => {
    const text = message.toString();

    if (topic === STATUS_TOPIC) {
      handleStatus(text);
      return;
    }

    if (topic === DATA_TOPIC) {
      try {
        updateDashboard(JSON.parse(text));
      } catch (e) {
        console.error("Invalid JSON from device:", text, e);
      }
    }
  });
}

// If no sensor packet arrives for OFFLINE_TIMEOUT_MS, don't leave stale values
// displayed as ONLINE. LWT also handles unexpected MQTT disconnects.
setInterval(() => {
  if (lastDataAt && Date.now() - lastDataAt > OFFLINE_TIMEOUT_MS) {
    setOffline(`No device data for ${OFFLINE_TIMEOUT_MS / 1000} seconds`);
  }
}, 1000);

setOffline("Waiting for device...");
connect();
