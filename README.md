# premium-emoji-buat-bot

Contoh **arsip** cara pasang premium / custom emoji di bot Telegram (node-telegram-bot-api).
Sudah terbukti **WORK**. Bukan bot beneran — cuma referensi copy-paste untuk dipakai lagi nanti.

File utama: [`emojiprem-contohsaja-inigakfilebot.js`](./emojiprem-contohsaja-inigakfilebot.js)

## 2 tempat, 2 cara (jangan ketuker)

| Tempat | Cara | Catatan |
|---|---|---|
| Label **TOMBOL** inline | field `icon_custom_emoji_id` (Bot API 9.4+) | teks tombol POLOS, tanpa `<tg-emoji>` |
| **TEKS** pesan / caption | tag `<tg-emoji emoji-id="...">FALLBACK</tg-emoji>` | wajib `parse_mode: 'HTML'` |

## Syarat WAJIB
1. **Local Bot API server versi 9.4+** (kalau pakai self-hosted `BOT_API_ROOT`):
   ```bash
   docker compose pull telegram-bot-api
   docker compose up -d telegram-bot-api
   ```
   Server lama **mengabaikan** `icon_custom_emoji_id` diam-diam → tombol jadi teks polos (tanpa error).
2. **TIDAK perlu username Fragment.** Faktor penentu = versi server Local Bot API.
3. `node-telegram-bot-api` **tidak perlu** di-upgrade (cuma serialize `reply_markup` jadi JSON).

## A. Tombol (`icon_custom_emoji_id`)
```js
{ text: 'Beli Paket', callback_data: 'menu:order', icon_custom_emoji_id: '5864095106096698177' }
```

## B. Teks pesan (`<tg-emoji>`)
```js
function pe(key) {
  const [id, fallback] = EMOJI_TEKS[key];
  return `<tg-emoji emoji-id="${id}">${fallback}</tg-emoji>`;
}
// kirim: bot.sendMessage(chatId, `${pe('halo')} Halo`, { parse_mode: 'HTML' });
// fallback: kalau ditolak -> stripPremium() -> jadi unicode biasa (lihat safeSend di file .js)
```

## Tabel ID contoh
| Nama | emoji-id |
|---|---|
| Beli Paket | `5864095106096698177` |
| Top Up | `5445353829304387411` |
| Riwayat | `5215209935188534658` |
| Cek Harga | `5231012545799666522` |
| Tools | `4920401966946845302` |
| Bantuan | `5215538577496090960` |
| Buka Web | `5375346433610235523` |
| Halo (👋) | `5816508088227730739` |

## Larangan (penyebab error / "bocor")
- JANGAN taruh `<tg-emoji>` di label tombol → tampil mentah jadi teks.
- JANGAN taruh ID emoji sebagai teks polos di pesan → muncul angka mentah; bungkus pakai `pe()`.
- JANGAN bungkus `<tg-emoji>` di dalam `<code>` / `<pre>` → tidak render.

## Troubleshooting
| Gejala | Penyebab | Solusi |
|---|---|---|
| Tombol teks polos tanpa emoji (tanpa error) | Local Bot API server < 9.4 | `docker compose pull telegram-bot-api` + restart |
| Di teks muncul angka mentah (mis. `5816...`) | ID ditaruh sbg teks polos, bukan dalam `<tg-emoji>` | bungkus pakai `pe(key)` |
| Di teks jadi unicode biasa (👋) bukan animasi | custom emoji ditolak → fallback `stripPremium` | pastikan server 9.4+; ini perilaku aman |

## Cara dapat emoji-id
Kirim premium emoji ke bot, lalu baca `message.entities[].custom_emoji_id`. ID = string angka ~19 digit (pakai sebagai string/di-quote).
