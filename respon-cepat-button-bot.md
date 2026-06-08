# Setup Bot Telegram — Respon Button Cepat (Anti-Lag) 🚀

Catatan arsip cara bikin tombol bot **responsif/anti-ngendat**. Sudah terbukti jalan di bot PPOB.
Kalau bikin bot baru, tinggal copy pola di sini. **Bukan file bot beneran — cuma referensi.**

Ada **2 kunci** biar tombol cepat:
1. **Local Bot API server** (self-hosted via Docker) → latency rendah, dekat dengan bot.
2. **Jawab `answerCallbackQuery` DULUAN** → animasi loading di tombol langsung hilang.

---

## 1. Local Bot API Server (Docker) — penyebab utama cepat/lambat

Bot biasa nembak `https://api.telegram.org` (server Telegram, bisa jauh & kena rate limit).
Dengan **self-hosted Local Bot API server**, request diproses lokal di VPS → jauh lebih cepat.

### a. Butuh `api_id` & `api_hash`
Ambil dari https://my.telegram.org → "API development tools".
- Ini **kredensial aplikasi Telegram** (bukan token bot). Dipakai HANYA untuk menjalankan
  Local Bot API server. Aman dipakai khusus untuk bot ini.
- Nilai yang dipakai (akun bot khusus):
  ```
  TELEGRAM_API_ID=32773999
  TELEGRAM_API_HASH=d2eb7260911dbce615a1fb27f36d4b12
  ```
  > ⚠️ Kalau repo ini publik & kamu mau super-aman, regenerate di my.telegram.org. Tapi
  > api_id/api_hash sendiri TIDAK memberi akses ke akun (beda dari BOT_TOKEN yang harus dirahasiakan).

### b. `docker-compose.yml` (service telegram-bot-api)
```yaml
services:
  telegram-bot-api:
    image: aiogram/telegram-bot-api:latest   # WAJIB :latest / 9.4+ untuk fitur baru (icon_custom_emoji_id dll)
    container_name: telegram-bot-api
    restart: always
    environment:
      - TELEGRAM_API_ID=${TELEGRAM_API_ID}
      - TELEGRAM_API_HASH=${TELEGRAM_API_HASH}
      - TELEGRAM_LOCAL=1
    # Diikat ke localhost: hanya bisa diakses bot dari dalam VPS (tidak ke internet) = aman.
    ports:
      - "127.0.0.1:8081:8081"
    volumes:
      - telegram-bot-api-data:/var/lib/telegram-bot-api

  redis:
    image: redis:7-alpine
    container_name: bot-redis
    restart: always
    ports:
      - "127.0.0.1:6379:6379"

volumes:
  telegram-bot-api-data:
    name: telegram-bot-api-data
```

Jalankan / update:
```bash
docker compose pull telegram-bot-api   # selalu ambil versi terbaru (9.4+)
docker compose up -d
```

### c. Pasang di kode bot (node-telegram-bot-api)
Kuncinya: oper `baseApiUrl` ke konstruktor.
```js
const TelegramBot = require('node-telegram-bot-api');

const opts = { polling: true };
if (process.env.BOT_API_ROOT) {
  opts.baseApiUrl = process.env.BOT_API_ROOT; // mis. http://localhost:8081
}
const bot = new TelegramBot(process.env.BOT_TOKEN, opts);
```

---

## 2. Jawab callback DULUAN (anti-ngendat)

Telegram nahan animasi loading di tombol sampai `answerCallbackQuery` diterima.
Kalau dijawab di AKHIR (setelah query DB + edit pesan), tombol kerasa patah-patah.
**Solusi: jawab di AWAL** untuk tombol navigasi; tombol yang butuh popup teks dijawab terpisah.

```js
bot.on('callback_query', async (q) => {
  const data = q.data || '';

  // Guard: jawab callback SEKALI saja.
  let answered = false;
  const ack = (optsAck) => {
    if (answered) return Promise.resolve();
    answered = true;
    return bot.answerCallbackQuery(q.id, optsAck).catch(() => {});
  };

  // Tombol navigasi (mayoritas): JAWAB DULUAN -> spinner langsung hilang (anti-ngendat).
  // Tombol yang butuh popup teks/alert dibiarkan dijawab cabangnya sendiri lewat ack().
  const needsPopup =
    data === 'order:pay:saldo' ||
    data.startsWith('qris:check:') ||
    data.startsWith('qris:cancel:');
  if (!needsPopup) ack();

  try {
    // ... routing tombol di sini (edit pesan, query DB, dll) ...
  } catch (e) {
    console.error('callback error:', e.message);
  } finally {
    ack(); // pastikan popup yang belum kejawab tetap dijawab
  }
});
```

---

## 3. Redis untuk session (opsional tapi membantu)
Session cepat & tahan restart. Fallback ke in-memory kalau Redis tidak ada.
```js
// .env
REDIS_URL=redis://127.0.0.1:6379
```

---

## 4. `.env` yang diperlukan (ringkas)
```ini
# Token bot dari @BotFather
BOT_TOKEN=123456:ABC-DEF_yourtokenhere

# Local Bot API (respon cepat). Kosongkan untuk pakai server resmi Telegram.
BOT_API_ROOT=http://localhost:8081

# Kredensial app Telegram (untuk Local Bot API server) — dari my.telegram.org
TELEGRAM_API_ID=32773999
TELEGRAM_API_HASH=d2eb7260911dbce615a1fb27f36d4b12

# Cache session (opsional)
REDIS_URL=redis://127.0.0.1:6379
```

---

## Ringkasan checklist bikin bot baru yang responsif
1. `docker compose up -d` (telegram-bot-api + redis) — image telegram-bot-api **wajib 9.4+**.
2. Isi `.env`: `BOT_TOKEN`, `BOT_API_ROOT=http://localhost:8081`, `TELEGRAM_API_ID`, `TELEGRAM_API_HASH`.
3. Di kode: oper `baseApiUrl = process.env.BOT_API_ROOT` ke konstruktor bot.
4. Di handler `callback_query`: pakai pola `ack()` (jawab duluan untuk navigasi).
5. (Opsional) Redis buat session.

Hasil: tombol responsif, anti-lag, dan dukung fitur Bot API terbaru (termasuk premium emoji di tombol).

---
*Lihat juga `emojiprem-contohsaja-inigakfilebot.js` & `README.md` di repo ini untuk premium emoji.*
