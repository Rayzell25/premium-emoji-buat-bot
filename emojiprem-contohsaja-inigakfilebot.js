'use strict';

/**
 * ============================================================================
 *  CONTOH PREMIUM / CUSTOM EMOJI DI BOT TELEGRAM  (node-telegram-bot-api)
 *  -- INI CUMA CONTOH / ARSIP, BUKAN FILE BOT BENERAN --
 *  Sudah terbukti WORK. Copy-paste bagian yang dibutuhkan ke project lain.
 *
 *  Ada 2 tempat berbeda, 2 cara berbeda:
 *    1) Label TOMBOL inline  -> pakai field  icon_custom_emoji_id  (Bot API 9.4+)
 *    2) TEKS pesan / caption -> pakai tag    <tg-emoji emoji-id="...">FALLBACK</tg-emoji>
 *
 *  JANGAN ketuker:
 *    - <tg-emoji> TIDAK jalan di label tombol.
 *    - icon_custom_emoji_id TIDAK ada di teks pesan.
 *
 *  SYARAT WAJIB (kalau tidak, emoji tidak muncul):
 *    - Local Bot API server versi 9.4+ (kalau pakai self-hosted BOT_API_ROOT).
 *        update:  docker compose pull telegram-bot-api && docker compose up -d telegram-bot-api
 *      Server lama mengabaikan icon_custom_emoji_id diam-diam (tombol jadi teks polos).
 *    - TIDAK perlu username Fragment. Faktor penentu = versi server Local Bot API.
 *    - node-telegram-bot-api TIDAK perlu di-upgrade (cuma serialize reply_markup jadi JSON).
 *
 *  Cara dapat emoji-id: kirim premium emoji ke bot lalu baca
 *  message.entities[].custom_emoji_id. ID = string angka ~19 digit.
 * ============================================================================
 */

// ====== ID emoji (string angka ~19 digit). Ganti dengan punyamu. ======
const ID = {
  beli:     '5864095106096698177',
  topup:    '5445353829304387411',
  riwayat:  '5215209935188534658',
  harga:    '5231012545799666522',
  tools:    '4920401966946845302',
  bantuan:  '5215538577496090960',
  web:      '5375346433610235523',
  halo:     '5816508088227730739',
};

/* ===========================================================================
 * BAGIAN A — EMOJI DI TOMBOL  (icon_custom_emoji_id)
 * Teks tombol POLOS, emoji-nya ditaruh di field terpisah.
 * =========================================================================== */
function contohKeyboardTombol() {
  return {
    inline_keyboard: [
      [{ text: 'Beli Paket', callback_data: 'menu:order', icon_custom_emoji_id: ID.beli }],
      [{ text: 'Top Up Saldo', callback_data: 'menu:deposit', icon_custom_emoji_id: ID.topup }],
      [
        { text: 'Riwayat', callback_data: 'menu:riwayat', icon_custom_emoji_id: ID.riwayat },
        { text: 'Cek Harga', callback_data: 'menu:stok', icon_custom_emoji_id: ID.harga },
      ],
      [
        { text: 'Tools', callback_data: 'menu:tools', icon_custom_emoji_id: ID.tools },
        { text: 'Bantuan', callback_data: 'menu:bantuan', icon_custom_emoji_id: ID.bantuan },
      ],
      // tombol web_app / url juga bisa pakai icon_custom_emoji_id
      [{ text: 'Buka Web', web_app: { url: 'https://contoh.com/app.html' }, icon_custom_emoji_id: ID.web }],
    ],
  };
}

// CONTOH SALAH (jangan ditiru) -> tag-nya bakal tampil mentah sebagai teks tombol:
//   { text: '<tg-emoji emoji-id="5864...">🛒</tg-emoji> BELI PAKET' }

/* ===========================================================================
 * BAGIAN B — EMOJI DI TEKS PESAN / CAPTION  (<tg-emoji>)
 * Wajib parse_mode: 'HTML'. Sertakan fallback unicode di dalam tag.
 * =========================================================================== */

// map: key -> [emoji-id, fallback-unicode]
const EMOJI_TEKS = {
  halo:    [ID.halo, '👋'],
  beli:    [ID.beli, '🛒'],
  topup:   [ID.topup, '💰'],
  riwayat: [ID.riwayat, '🧾'],
};

// Render satu premium emoji jadi tag HTML <tg-emoji>.
function pe(key) {
  const item = EMOJI_TEKS[key];
  if (!item) return '';
  const [id, fallback] = item;
  return `<tg-emoji emoji-id="${id}">${fallback}</tg-emoji>`;
}

// Hapus semua tag <tg-emoji> -> sisakan fallback unicode-nya.
function stripPremium(html) {
  return String(html).replace(/<tg-emoji[^>]*>([\s\S]*?)<\/tg-emoji>/gi, '$1');
}

// Deteksi apakah teks mengandung premium emoji.
function hasPremium(html) {
  return /<tg-emoji[\s>]/i.test(String(html));
}

// Contoh teks pakai premium emoji (CATATAN: JANGAN bungkus <tg-emoji> di dalam <code>/<pre>).
function contohTeks(nama) {
  return (
    `${pe('halo')} Halo, <b>${nama}</b>\n\n` +
    `${pe('topup')} Saldo : Rp 0\n` +
    `${pe('riwayat')} Transaksi : 0`
  );
}

// Kirim aman: kalau custom emoji ditolak server, kirim ulang tanpa tag (jadi unicode biasa).
async function safeSend(bot, chatId, text, opts) {
  try {
    return await bot.sendMessage(chatId, text, opts);
  } catch (e) {
    const msg = String((e && e.message) || '').toLowerCase();
    const emojiErr = msg.includes('emoji') || msg.includes('entit') || msg.includes("can't parse");
    if (hasPremium(text) && emojiErr) {
      return bot.sendMessage(chatId, stripPremium(text), opts); // fallback unicode
    }
    throw e;
  }
}

/* ===========================================================================
 * CONTOH PEMAKAIAN (uncomment kalau mau dijalankan beneran)
 * =========================================================================== */
// const TelegramBot = require('node-telegram-bot-api');
// const opts = { polling: true };
// if (process.env.BOT_API_ROOT) opts.baseApiUrl = process.env.BOT_API_ROOT; // Local Bot API 9.4+
// const bot = new TelegramBot(process.env.BOT_TOKEN, opts);
//
// bot.onText(/^\/start/, (msg) => {
//   // A) tombol pakai icon_custom_emoji_id
//   bot.sendMessage(msg.chat.id, 'Menu:', { reply_markup: contohKeyboardTombol() });
//   // B) teks pakai <tg-emoji> + fallback aman
//   safeSend(bot, msg.chat.id, contohTeks(msg.from.first_name || 'kawan'), { parse_mode: 'HTML' });
// });
// bot.on('callback_query', (q) => bot.answerCallbackQuery(q.id).catch(() => {}));

module.exports = { ID, contohKeyboardTombol, pe, stripPremium, hasPremium, contohTeks, safeSend };
