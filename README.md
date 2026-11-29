[![make.fun](https://make.fun/badge/best-physics-sandbox-game-20261129-0300.svg)](https://make.fun/c/best-physics-sandbox-game-20261129-0300)
[![rank](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/Samot72/best-physics-sandbox-game-20261129-0300-entry/rank.svg)](https://make.fun/c/best-physics-sandbox-game-20261129-0300)
[![reward](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/Samot72/best-physics-sandbox-game-20261129-0300-entry/reward.svg)](https://make.fun/c/best-physics-sandbox-game-20261129-0300)

# Tumbleforge — Physics Sandbox

Bangun menara, jembatan, dan kendaraan dari balok kayu, balok baja, batu,
roda, bola, dan balon — lalu uji sampai runtuh. Tembak dengan meriam,
ledakkan dengan bom, guncang dengan gempa, atau jatuhkan bola penghancur,
dan lihat apakah konstruksimu bertahan. Mesin fisika 2D ditulis sendiri
(gravitasi, tumbukan SAT, gesekan, sendi las) tanpa library apa pun.

## Cara main

Serve `game/` dengan server statis apa pun (`node serve.ts`, lalu buka
http://localhost:8080) atau buka `game/index.html` di desktop Chrome.
Tanpa network request, tanpa library — Canvas 2D dan WebAudio murni.

| Input | Aksi |
| --- | --- |
| Klik toolbar / tombol 1–9, 0 | Pilih bagian (kayu, baja, batu, roda, bola, balon, meriam, bom, peti emas, las, hapus) |
| Klik di lapangan | Pasang bagian di posisi itu |
| Seret | Pindahkan bagian yang sudah dipasang |
| R / roda mouse | Putar bagian sebelum dipasang |
| Spasi / Enter | Jalankan fisika / kembali ke mode bangun |
| F | Tembak semua meriam |
| Q | Gempa — guncang seluruh arena |
| G | Balik gravitasi |
| T | Slow motion |
| C | Bersihkan semua bagian pemain |
| Klik bom (mode jalan) | Ledakkan bom itu |

## Tantangan

1. **Raih Bintang (+300)** — bangun menara sampai menyentuh bintang di ketinggian.
2. **Jatuhkan 3 Peti Emas (+150 tiap peti)** — runtuhkan peti emas dari podiumnya dengan meriam, bom, atau bola penghancur.
3. **Jembatan Selat (+300)** — bentangkan jembatan di atas selat agar bola hijau sampai ke bendera finish.

Skor juga mencatat tinggi tertinggi yang pernah dicapai konstruksimu.

## Fitur

- **Mesin fisika sendiri** — benda lingkaran dan persegi berotasi, tumbukan
  SAT, impuls + gesekan dengan respons sudut, sendi pin (las) antar bagian,
  balon yang mengapung, dan bom dengan sumbu waktu.
- **Mode bangun & jalan** — pasang dan las konstruksi selagi beku, lalu
  jalankan fisika dan saksikan ia berdiri atau runtuh.
- **Alat penghancur** — meriam, bom, bola penghancur, dan gempa; partikel
  debu, api, dan asap plus guncangan layar saat benturan keras.
- **Suara synth** — dentuman, klik, ledakan, dan fanfare saat tantangan
  selesai, semuanya dari WebAudio tanpa file audio.
- **Tiga tantangan + sandbox bebas** — menara bintang, peti emas, dan
  jembatan selat, atau sekadar membangun dan meruntuhkan sesuka hati.
