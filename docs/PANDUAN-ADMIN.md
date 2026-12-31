# Panduan ringkas panel admin

Buka `/admin` pada alamat laman anda dan log masuk dengan e-mel serta kata laluan. Panel boleh digunakan pada telefon.

## Siapa boleh buat apa

| | Pemilik | Admin operasi | Terapis |
|---|---|---|---|
| Tempahan, jadual, walk-in, bayaran | Ya | Ya | Tidak |
| Terapis, syif, cuti, tarikh tutup, bilik | Ya | Ya | Tidak |
| Harga, servis, gambar, pencapaian, templat, tetapan | Ya | Tidak | Tidak |
| Akaun dan akses, padam data peribadi | Ya | Tidak | Tidak |
| Jadual tugasan sendiri | | | Ya |

Terapis hanya melihat nama pertama pelanggan, servis, masa, bilik dan rujukan.

## Kali pertama (pemilik)

1. **Terapis & syif**: tambah setiap terapis, tandakan kemahiran, tetapkan syif dan waktu rehat. Tempahan tidak boleh disahkan tanpa langkah ini.
2. **Tarikh tutup & bilik**: masukkan hari perayaan. Tambah bilik hanya jika bilangan bilik mengehadkan sesi serentak.
3. **Katalog & harga**: isi tempoh setiap servis.
4. **Tetapan**: tetapkan sela antara sesi. Apabila semuanya lengkap, tandakan "Tunjukkan slot sebenar kepada pelanggan".
5. **Akses**: buat akaun berasingan untuk setiap orang. Jangan kongsi kata laluan.

## Dua cara pelanggan memilih masa

- **Mohon masa pilihan**: digunakan jika tempoh, terapis atau jadual belum lengkap. Pelanggan diberitahu bahawa masa dan tempoh akan disahkan oleh admin.
- **Slot sebenar**: hanya masa yang lapang dipaparkan. Permintaan masih perlu disahkan.

Dalam kedua-dua cara, **slot hanya dikunci selepas anda menekan Sahkan**.

## Mengurus permintaan baharu

1. Buka **Tempahan**. Senarai bermula dengan rekod yang perlu tindakan. Panel menyemak permintaan baharu setiap 30 saat semasa ia terbuka. Tiada bunyi atau pemberitahuan telefon, jadi semak panel secara berkala.
2. Tekan rekod untuk membuka kad dalaman.
3. Isi tempoh jika kosong. Pilih terapis, atau biarkan "Pilih automatik terapis layak yang lapang". Sebab konflik dipaparkan di sebelah nama terapis.
4. Tekan **Sahkan**.
5. Di bahagian WhatsApp, baca pratonton, buka WhatsApp dan **tekan Hantar sendiri**. Sistem tidak menghantar mesej secara automatik.

### Jika masa itu tidak boleh

Tukar tarikh atau masa, kemudian tekan **Cadang masa ini kepada pelanggan** dan hantar mesej WhatsApp. Selepas pelanggan bersetuju, tandakan "Pelanggan sudah bersetuju" dan tekan **Sahkan**. Permintaan asal tidak hilang.

### Tindakan lain

| Tindakan | Bila |
|---|---|
| Simpan jadual baharu | Menukar masa, tempoh, terapis atau bilik bagi tempahan yang sudah disahkan. Konflik disemak semula |
| Batalkan | Pelanggan atau premis membatalkan. Slot dibuka semula |
| Selesai / Tidak hadir | Selepas masa sesi bermula |
| Ubah harga | Jika kos berubah. Sebab dan persetujuan pelanggan wajib direkodkan |
| Rekod bayaran | Setiap kali wang diterima |

**Nilai tempahan** ialah harga servis. **Bayaran sebenar** ialah wang yang sudah diterima dan direkodkan. Kedua-duanya dipaparkan berasingan.

Setiap perubahan direkodkan bersama masa dan nama pelaku di bahagian bawah rekod.

## Walk-in

Buka **Walk-in**, isi servis, masa dan maklumat pelanggan, kemudian sahkan seperti tempahan biasa. Walk-in boleh direkodkan sehingga 24 jam selepas masa mula.

## Menukar harga, gambar dan teks

- Harga baharu dipaparkan kepada pelanggan sebentar selepas disimpan. **Tempahan lama kekal pada harga lama.**
- Untuk menghentikan servis, nyahaktifkan. Jangan cuba memadamnya.
- Gambar: JPG, PNG atau WebP di bawah 4 MB. Gunakan gambar yang anda berhak guna dan ada kebenaran orang di dalamnya.
- Templat WhatsApp hanya menerima token yang disenaraikan. Jenis rawatan, nota dan telefon sengaja tidak dibenarkan.

## Mesej yang mungkin muncul

| Mesej | Maksud |
|---|---|
| Rekod ini baru sahaja diubah oleh orang lain | Admin lain sudah bertindak. Semak semula rekod sebelum meneruskan |
| Tidak boleh disahkan. Sebab: … | Ada konflik. Permintaan masih disimpan. Pilih terapis atau masa lain |
| Tetapkan tempoh dahulu | Servis itu belum mempunyai tempoh |
| Sambungan terganggu | Muat semula dan semak sama ada perubahan sudah disimpan |

## Keselamatan

- Apabila seseorang berhenti kerja, nyahaktifkan akaunnya di **Akses** pada hari yang sama. Akses hilang serta-merta.
- Jangan tulis diagnosis, nombor kad pengenalan atau maklumat kesihatan terperinci dalam mana-mana medan.
- Lihat [DATA.md](DATA.md) untuk sandaran dan pemadaman data.
