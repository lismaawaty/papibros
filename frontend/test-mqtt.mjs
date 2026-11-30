import mqtt from "mqtt";
const client = mqtt.connect("wss://broker.emqx.io:8084/mqtt", { clientId: "pbtest_"+Math.random().toString(16).slice(2), reconnectPeriod: 0, connectTimeout: 8000 });
const timer = setTimeout(() => { console.log("TIMEOUT"); process.exit(1); }, 12000);
client.on("connect", () => { console.log("CONNECTED"); clearTimeout(timer); client.end(true); process.exit(0); });
client.on("error", (e) => { console.log("ERROR", e.message); clearTimeout(timer); process.exit(1); });
