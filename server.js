import express from "express";
import cors from "cors";
import bodyParser from "body-parser";
import axios from "axios";

const app = express();
const VERIFY_TOKEN = "luxvel_secure_token_2025";
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(bodyParser.json());

// ✅ Webhook Verification (GET)
app.get("/webhook", (req, res) => {
  const mode = req.query["hub.mode"];
  const token = req.query["hub.verify_token"];
  const challenge = req.query["hub.challenge"];

  if (mode && token && mode === "subscribe" && token === VERIFY_TOKEN) {
    console.log("✅ Webhook verified");
    res.status(200).send(challenge);
  } else {
    console.warn("❌ Webhook verification failed");
    res.sendStatus(403);
  }
});

// ✅ Webhook Listener for incoming messages (POST)
app.post("/webhook", (req, res) => {
  console.log("📩 WhatsApp Webhook Event:", JSON.stringify(req.body, null, 2));
  res.sendStatus(200);
});

// ✅ Your original submit route
app.post("/submit", async (req, res) => {
  try {
    const forwarded = req.headers["x-forwarded-for"];
    const ip = forwarded ? forwarded.split(",")[0] : req.socket.remoteAddress;

    // 🌐 Get location using ipinfo.io
    let location = "Unknown";
    try {
      const ipinfoRes = await axios.get(
        `https://ipinfo.io/${ip}?token=247030d971d499`
      );
      const data = ipinfoRes.data;
      location = `${data.city || "Unknown"}, ${data.region || ""}, ${data.country || ""}`;
    } catch (geoErr) {
      console.warn("🌍 IP Geolocation failed:", geoErr.message);
    }

    const query = new URLSearchParams({
      email: req.body.email || "",
      whatsapp: req.body.whatsapp || "",
      businessType: req.body.businessType || "",
      challenge: req.body.challenge || "",
      ip: ip || "",
      location: location,
    }).toString();

    const scriptURL = `https://script.google.com/macros/s/AKfycbw9dZS4b1gBwFpI_rAfLE59x6m7Wnl4fSK5_bDMBOZKPT90HOWBn7Y8biy2QxmGnqG7tw/exec?${query}`;
    const response = await axios.get(scriptURL);

    console.log("✅ Data sent to Google Sheets");
    res.json({ success: true });
  } catch (err) {
    console.error("❌ Error:", err.message);
    res.status(500).json({ success: false, error: err.message });
  }
});

app.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
});
