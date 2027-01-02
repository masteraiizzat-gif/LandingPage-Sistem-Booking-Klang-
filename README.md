# Rest & Relax Reflexsologi PSD, by Pak Su Den (Klang)

Laman dwibahasa, tempahan dalam talian dan panel admin untuk cawangan Klang.
Next.js, TypeScript, Tailwind CSS dan Supabase (PostgreSQL, Auth, Storage).

| Dokumen | Untuk |
|---|---|
| [docs/PANDUAN-ADMIN.md](docs/PANDUAN-ADMIN.md) | Pemilik, admin dan terapis |
| [docs/SENARAI-PELANCARAN.md](docs/SENARAI-PELANCARAN.md) | Perkara yang pemilik perlu lengkapkan sebelum pelancaran |
| [docs/DATA.md](docs/DATA.md) | Sandaran, pemulihan, tempoh simpanan dan pemadaman data |

## Halaman

| Alamat | Kandungan |
|---|---|
| `/`, `/en` | Laman utama BM dan EN |
| `/tempah`, `/en/tempah` | Borang tempahan empat langkah |
| `/privasi`, `/en/privasi` | Notis privasi |
| `/admin` | Panel admin (BM sahaja, tidak diindeks) |

## Cuba demo dahulu (tanpa pangkalan data)

Demo ialah satu fail HTML dengan data rekaan dalam memori. Ia tidak menghubungi pelayan dan mengunci medan nama serta telefon.

```bash
npm install
```

```bash
npm run demo:build
```

Buka `demo-dist/index.html` dalam pelayar.

## Versi satu fail (HTML, CSS dan JavaScript vanila)

`satu-fail/index.html` ialah laman dan borang tempahan dalam satu fail, tanpa pustaka, binaan atau panel admin. Klik dua kali untuk membukanya.

Pelanggan memilih servis, tarikh dan masa, kemudian menekan "Hantar ke WhatsApp". Mesej siap ditulis dibuka untuk nombor `WA_TEMPAH`, dan pelanggan menekan Hantar sendiri. Laman ini tidak menyimpan tempahan dan tidak mengetahui slot yang sudah penuh, jadi setiap masa disahkan melalui balasan WhatsApp.

Nombor WhatsApp, waktu operasi, tarikh tutup, harga, pencapaian dan teks BM/EN disunting dalam bahagian `KANDUNGAN`. Fon dan gambar berada di hujung fail. Ujian:

```bash
node tests/e2e/satu-fail.mjs
```

## Pasang pada komputer sendiri

Perlu Node.js 20.9 atau lebih baharu dan Docker.

1. Pasang pakej, kemudian hidupkan Supabase setempat. Migrasi dan data contoh dimasukkan secara automatik.

   ```bash
   npm install
   ```

   ```bash
   npx supabase start
   ```

2. Salin `.env.example` kepada `.env.local`. Isi URL, kunci publishable dan kunci secret yang dipaparkan oleh `supabase start`. Untuk `RATE_LIMIT_SALT`, jana nilai rawak:

   ```bash
   openssl rand -hex 32
   ```

3. Cipta pemilik pertama. Kata laluan ditaip secara tersembunyi.

   ```bash
   npm run owner:create -- --email=anda@contoh.my --nama="Nama Anda"
   ```

4. Jalankan laman, kemudian buka `http://localhost:3000` dan `http://localhost:3000/admin`.

   ```bash
   npm run dev
   ```

## Terbitkan

Guna projek Supabase **baharu** untuk produksi, berasingan daripada ujian.

1. **Cipta projek Supabase.** Pilih rantau Singapura jika ada. Dalam tetapan Authentication, matikan pendaftaran awam (sign-ups).
2. **Jalankan fail SQL.** Sambungkan projek, kemudian hantar migrasi:

   ```bash
   npx supabase login
   ```

   ```bash
   npx supabase link
   ```

   ```bash
   npx supabase db push
   ```

   Cara lain: tampal empat fail dalam `supabase/migrations/` ke SQL Editor mengikut turutan nama. **Jangan** jalankan `supabase/seed.sql` dalam produksi. Fail itu mengandungi terapis rekaan.
3. **Cipta pemilik pertama.** Letakkan URL dan kunci secret projek produksi dalam `.env.local` buat sementara, jalankan `npm run owner:create`, kemudian pulihkan `.env.local`.
4. **Terbitkan aplikasi** pada hos yang menyokong Next.js, contohnya Vercel. Masukkan pemboleh ubah persekitaran di bawah sebelum binaan.
5. **Ikut** [senarai pelancaran](docs/SENARAI-PELANCARAN.md), kemudian buat satu tempahan percubaan dari telefon.

| Pemboleh ubah | Nilai |
|---|---|
| `SUPABASE_URL` | URL projek |
| `SUPABASE_PUBLISHABLE_KEY` | Kunci publishable (anon). Tertakluk kepada RLS |
| `SUPABASE_SECRET_KEY` | **Rahsia.** Pelayan sahaja. Jangan beri awalan `NEXT_PUBLIC_` |
| `RATE_LIMIT_SALT` | Rentetan rawak panjang |
| `SITE_URL` | Alamat sebenar, contohnya `https://klang.contoh.my`, tanpa `/` di hujung |

Jika `SITE_URL` ditukar, bina semula laman supaya sitemap, hreflang dan pratonton perkongsian betul. Selagi pangkalan data belum disambungkan, laman tetap memaparkan harga dan halaman tempahan menawarkan "hubungi admin".

Had kadar bergantung pada pengepala alamat IP yang ditetapkan oleh hos. Jika anda menggunakan pelayan sendiri, pastikan proksi di hadapan aplikasi menulis semula `X-Real-IP` dan `X-Forwarded-For`, bukan meneruskan nilai daripada pelawat.

## Fail SQL

| Fail (`supabase/migrations/`) | Isi |
|---|---|
| `..._schema.sql` | Jadual, kekangan dan halangan pertindihan masa (`EXCLUDE USING gist`) |
| `..._functions.sql` | Ketersediaan, tempahan, pengesahan, bayaran, pemadaman |
| `..._security.sql` | RLS, kebenaran dan storan imej |
| `..._seed_catalog.sql` | 7 kategori, 40 pilihan harga, 22 pencapaian, tetapan, templat |

`seed_catalog.sql` dijana daripada `src/data/seed.ts` melalui `npm run seed:gen`. Selepas pelancaran, ubah katalog melalui panel, bukan melalui fail ini.

## Cara tempahan dilindungi

- Pelayan mengira semula harga daripada katalog. Jika jumlah pada pelayar berbeza, permintaan ditolak dan harga sebenar dipaparkan.
- Pengesahan berlaku dalam satu transaksi. Kekangan pangkalan data menghalang dua tempahan disahkan bertindih bagi terapis atau bilik yang sama, walaupun dua admin menekan butang serentak.
- Setiap permintaan membawa kunci idempotensi, jadi klik berulang atau cubaan semula menghasilkan satu rekod.
- Nama servis dan harga disalin ke dalam rekod tempahan. Perubahan katalog tidak mengubah rekod lama.
- Tiada carian awam berdasarkan kod rujukan.

## Ujian

```bash
npm run typecheck
```

```bash
npm test
```

```bash
npm run build
```

Ujian demo perlu Playwright dan `npm run demo:build` dahulu:

```bash
npm run test:demo
```

Dua ujian berikut **memadam semua tempahan** dalam pangkalan data dan hanya menerima alamat setempat. Ujian e2e perlu binaan produksi yang sedang berjalan (`npm run build`, kemudian `npm start`).

```bash
npm run test:db
```

```bash
npm run test:e2e
```

Playwright tidak disenaraikan sebagai kebergantungan projek. Jika belum ada, jalankan `npm install --no-save playwright` dan `npx playwright install chromium`.

## Struktur

```
src/app/          Laluan Next.js dan API pelayan
src/components/   Paparan pelanggan; admin/ untuk panel
src/data/seed.ts  Sumber data awal
src/demo/         Enjin dan cangkerang demo (tidak digunakan dalam produksi)
src/lib/          Teks BM/EN, format, pengesahan input, WhatsApp
supabase/         Migrasi, konfigurasi dan data contoh setempat
scripts/          Pemilik pertama, demo, sandaran, pemulihan
tests/            unit, db, e2e
```
