# Prosedur data

Cadangan untuk semakan pemilik. Dapatkan nasihat tentang kewajipan di bawah Akta Perlindungan Data Peribadi 2010 (PDPA) sebelum pelancaran.

## Data yang disimpan

Nama, telefon, jantina (boleh tidak dinyatakan), nota pilihan, servis, masa, harga, bayaran dan sejarah perubahan. Tiada nombor kad pengenalan, diagnosis atau gambar perubatan diminta.

Alamat IP tidak disimpan. Hanya cincangan (hash) bergaram digunakan untuk had kadar.

## Sandaran

Cadangan: setiap hari, simpan 30 salinan terkini, dan sekurang-kurangnya satu salinan di luar akaun Supabase. Semak juga sandaran automatik yang ditawarkan oleh pelan Supabase anda.

Perlu alat pelanggan PostgreSQL 17 atau lebih baharu. Ambil sambungan pangkalan data daripada panel Supabase dan simpan dalam pemboleh ubah `DB_URL`.

```bash
scripts/sandar.sh "$DB_URL"
```

Fail disimpan dalam `sandaran/`, yang tidak masuk ke Git.

- **Fail ini mengandungi data peribadi dan cincangan kata laluan.** Simpan di tempat disulitkan dan hadkan akses.
- **Imej yang dimuat naik tidak termasuk.** Muat turun bucket `site` dari Supabase Storage secara berasingan.

## Pemulihan

Pulihkan ke projek Supabase **baharu**, bukan ke projek yang sedang digunakan.

1. Cipta projek baharu dan jalankan semua migrasi. Jangan cipta pemilik.
2. Jalankan:

   ```bash
   scripts/pulih.sh "$DB_URL_BAHARU" sandaran/klang-TARIKH.sql
   ```

   Skrip berhenti jika projek sasaran sudah ada tempahan atau akaun. Pemulihan berlaku dalam satu transaksi: berjaya sepenuhnya atau tiada perubahan.
3. Muat naik semula imej ke bucket `site`. Alamat imej mengandungi URL projek lama, jadi pilih semula gambar melalui panel.
4. Tukar pemboleh ubah persekitaran pada hos, bina semula laman, log masuk dan bandingkan jumlah tempahan.

Latih prosedur ini sekali sebelum pelancaran dan setiap enam bulan. Prosedur sudah diuji pada Supabase setempat, belum pada projek Supabase dalam talian.

## Tempoh simpanan

Nilai awal 24 bulan ialah cadangan sahaja. Pemilik boleh menukarnya di **Tetapan**.

Pemadaman **tidak berlaku secara automatik**. Pemilik perlu membuka Tetapan dan menekan "Ya, padam data tamat tempoh". Cadangan: sekali sebulan.

Pemadaman membuang nama, telefon, jantina, nota dan sebab yang ditulis dalam sejarah bagi tempahan selesai, batal atau tidak hadir. Servis, masa dan nilai kekal tanpa identiti untuk rekod perniagaan.

## Permintaan pelanggan untuk memadam data

1. Sahkan identiti melalui nombor telefon yang sama.
2. Cari tempahan mengikut telefon. Tempahan aktif perlu diselesaikan atau dibatalkan dahulu.
3. Pemilik membuka setiap rekod dan memilih **Padam data peribadi**.
4. Beritahu pelanggan bahawa salinan dalam sandaran lama akan luput mengikut kitaran sandaran.

Pemadaman tidak boleh dibatalkan. Jika sandaran lama dipulihkan, ulang pemadaman yang dibuat selepas tarikh sandaran itu.

## Jika berlaku kebocoran

1. Tukar kunci secret Supabase dan `RATE_LIMIT_SALT`, kemudian terbitkan semula.
2. Tetapkan semula semua kata laluan admin dan nyahaktifkan akaun yang diragui.
3. Simpan log Supabase dan hos sebelum luput.
4. Semak kewajipan pemberitahuan di bawah PDPA.
