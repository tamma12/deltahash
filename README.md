# ⛏ DeltaHash Auto Mining Bot

> **Enhanced Edition v3.0** — Multi-account, auto device detection, auto-recovery

Automated mining bot for [DeltaHash](https://portal.deltahash.ai) with support for multiple accounts, proxy rotation, Android/Desktop auto-detection, and heartbeat stall recovery.

---

## ✨ Features

| Feature | Description |
|---|---|
| 👥 Multi-account | Run unlimited accounts simultaneously from one terminal |
| 🤖 Auto Device Detection | Detects if account is registered as Android or Desktop and adapts automatically |
| 📱 Android + Desktop Profiles | 14 Desktop profiles + 7 Android profiles with realistic fingerprints |
| 🔁 Heartbeat Auto-Recovery | Detects mining stall after 10 epochs without heartbeat → auto reconnect |
| 🌐 Proxy Support | Per-account proxy (HTTP/HTTPS), multiple formats supported |
| 🔐 Fingerprint Spoofing | Unique stable fingerprint per account (`dth_fp` cookie) |
| 📊 Live Account Labels | Each log line shows real username e.g. `Acc#1(mamase33)` |
| 🎁 Daily Bonus | Auto-claims daily bonus on startup |
| 🔌 WebSocket | Real-time epoch/miner count via WebSocket |

---

## 📋 Requirements

- **Node.js** v18 or higher
- npm packages: `axios`, `ws`, `https-proxy-agent`, `dotenv`

---

## 🚀 Installation

**1. Clone repository**
```bash
git clone https://github.com/yourusername/deltahash-bot.git
cd deltahash-bot
```

**2. Install dependencies**
```bash
npm install axios ws https-proxy-agent dotenv
```

**3. Create `.env` file**
```bash
cp .env.example .env
```

---

## ⚙️ Configuration

### `.env` — Token Setup

Add your session tokens. Each account needs its own `TOKEN_N` entry:

```env
TOKEN_1=s%3AyourSessionToken1Here.signature
TOKEN_2=s%3AyourSessionToken2Here.signature
TOKEN_3=s%3AyourSessionToken3Here.signature
```

> **How to get your token:**
> 1. Login to [portal.deltahash.ai](https://portal.deltahash.ai)
> 2. Open DevTools → Application → Cookies
> 3. Copy the value of `connect.sid`
> 4. Paste into `.env` (with or without the `connect.sid=` prefix, both work)

### `proxy.txt` — Proxy Setup (Optional)

Create a `proxy.txt` file. One proxy per line. Proxies are assigned per account in order (Account 1 → Proxy 1, Account 2 → Proxy 2, etc.).

**Supported formats:**
```
# Format 1: host:port (no auth)
192.168.1.1:8080

# Format 2: host:port:user:pass
192.168.1.1:8080:username:password

# Format 3: user:pass@host:port
username:password@192.168.1.1:8080

# Lines starting with # are ignored
```

> If you have fewer proxies than accounts, remaining accounts will run without proxy.

---

## ▶️ Running

```bash
node main.js
```

**Example output on startup:**
```
--------------------------------------
 DeltaHash Auto Bot - Airdrop Insiders
 Enhanced Edition v3.0
--------------------------------------
[✓] Found 3 account(s) to mine
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
[ℹ]   [Acc #1] Token: ...abc123def456 | Proxy: no proxy
[ℹ]   [Acc #2] Token: ...xyz789ghi012 | Proxy: 192.168.1.1:8080
[ℹ]   [Acc #3] Token: ...qwe456rty789 | Proxy: no proxy
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
[13:26:07] Acc#1(mamase33)    ✓ Device already connected ✓
[13:26:07] Acc#2(makanmiee1)  🤖 Switched to Android mode
[13:26:07] Acc#3(user3)       ✓ Device registered as Computer ✓
```

**Example mining log:**
```
[13:36:36] Acc#1(mamase33)  ♥ Heartbeat #12 | Earned: 0.121000 | Balance: 7.123456 | Epoch 1674
[13:36:39] Acc#1(mamase33)  ℹ Epoch: 1674 | Miners: 3471 | Est: 1777.15 DTH [⏱ 1/10]
```

---

## 🔄 Auto-Recovery Flow

When no heartbeat is received for **10 consecutive epochs**:

```
[⚠] No heartbeat for 10 epochs — reconnecting mining...
    │
    ├─ POST /api/mining/disconnect  ✓
    ├─ Wait 5 seconds
    ├─ POST /api/mining/connect     ✓
    └─ Restart heartbeat            ✓
```

If reconnect fails, the bot will do a full `startMining()` restart after 10 seconds.

---

## 📱 Device Mismatch Handling

DeltaHash locks accounts to the device type used on first registration (Android or Computer). The bot handles this **automatically**:

```
Account registered as Android?
  └─ YES → Switch to Android User-Agent → Mine normally ✓
  └─ NO  → Use Desktop User-Agent → Mine normally ✓

Got "Device mismatch" error during mining?
  └─ "registered with Android" → switchToAndroidMode() → retry ✓
  └─ "registered with Computer" → switchToDesktopMode() → retry ✓
```

No manual intervention needed.

---

## 📁 File Structure

```
deltahash-bot/
├── main.js          # Main bot script
├── .env             # Your account tokens (DO NOT commit this!)
├── .env.example     # Template for .env
├── proxy.txt        # Proxy list (optional)
├── .gitignore       # Prevents .env from being committed
└── README.md        # This file
```

---

## 📄 `.env.example`

```env
# DeltaHash Bot - Token Configuration
# Add your connect.sid tokens below
# Get from: DevTools → Application → Cookies → connect.sid

TOKEN_1=s%3AyourTokenHere.signature
# TOKEN_2=s%3AyourSecondTokenHere.signature
# TOKEN_3=s%3AyourThirdTokenHere.signature
```

---

## 🚫 `.gitignore`

Make sure your `.gitignore` includes:

```
.env
proxy.txt
node_modules/
*.log
```

---

## ⚠️ Disclaimer

This bot is for **educational purposes only**. Use at your own risk. The developers are not responsible for any account bans or losses. Always review the Terms of Service of the platform before using automation tools.

---

## 📜 Changelog

### v3.0
- ✅ Added Android device profiles (7 profiles: Samsung, Xiaomi, Realme, OPPO, Vivo, Google Pixel)
- ✅ Auto Android/Desktop mode switching — no more device mismatch errors
- ✅ Account labels now show real username: `Acc#1(mamase33)`
- ✅ Startup shows account list with token suffix and proxy info
- ✅ Heartbeat stall recovery uses proper `POST /api/mining/disconnect` flow
- ✅ Stall counter reduced to 10 epochs, turns red at 7
- ✅ Blue color changed to bright blue for better terminal readability

### v2.0
- ✅ Multi-account support
- ✅ Proxy support (per-account)
- ✅ Device fingerprint generation
- ✅ Auto device connect on startup
- ✅ 14 Desktop device profiles (Windows, macOS, Linux)
- ✅ WebSocket real-time updates
- ✅ Heartbeat monitor (30s interval)

### v1.0
- ✅ Basic single-account mining
- ✅ WebSocket connection
- ✅ Auto-reconnect

---

## 🤝 Contributing

Pull requests welcome. For major changes, please open an issue first.

---

*Made with ❤️ by Tamadung*
