# Studio Kantor Virtual AI v26 (Next-Gen AI 2026 Edition)

Aplikasi produksi video pendek vertikal (9:16) berbasis AI lokal + cloud gratis dengan kantor virtual 3D (`Three.js`), pipeline FFmpeg otomatis, takarir karaoke kontras tinggi, SFX & BGM melodis auto-ducking, serta Meja QC & Auto-Pilot.

## Fitur Utama
1. **Storytelling 5 Tahap & Kesinambungan Adegan**: Pass 1 (Deep Research & Story Director) + Pass 2 (Pro Art Director Compiler) dengan `Character Bible`, `World Anchor`, `Vision DNA Lock`, dan `continuityBridge` antar adegan.
2. **Gerakan Karakter & Kamera Anti-Slideshow**:
   - Cloud I2V (`ZeroGPU Wan 2.2 / LTX-2.5` + opsi Colab T4 `Wan 2.2 TI2V-5B`).
   - Fallback lokal **3-Beat / 2-Beat Micro-Cut** + **2-Phase Kinetic Cut** dengan easing zoom/pan & micro-breathing camera drift.
   - Dukungan **3-Shot Veo Pro** (`Unduh PNG`, `Prompt Veo`, `+Veo MP4` batching tanpa rakit berulang, & `Rakit Film Final`).
3. **Subtitle Karaoke Kontras Tinggi**: Pill gelap kontras tinggi (`BorderStyle=3`) di zona aman vertikal (`y~1360`), maksimal 3 kata per baris, dan sorotan kata aktif warna emas.
4. **SFX & BGM Melodis Otomatis**: 8 efek suara sinematik (`boom_impact`, `whoosh`, `transition_swish`, `pop`, `ding_chime`, `riser_transition`, `sparkle_magic`, `ending_sting`) + 4 BGM progresi 4-akord sesuai audiens dengan `sidechaincompress` auto-ducking.
5. **Opening & Closing Kuat**: Banner Hook kinetik 3 detik pertama + `boom_impact`/`whoosh`, serta pertanyaan interaktif + CTA pill + `ending_sting` di akhir video.

## Cara Menjalankan
1. Pastikan **Node.js (v18+)** siap (FFmpeg/FFprobe otomatis tersedia lewat dependency `ffmpeg-static` & `ffprobe-static` saat `npm install`).
2. Clone & instal dependensi:
   ```powershell
   git clone https://github.com/irvansyah1206/generator_animation_ai.git
   cd generator_animation_ai
   npm install
   ```
3. Isi API Key (lihat bagian **Cara Mengisi API Key & Pindah Device** di bawah).
4. Jalankan `MULAI-STUDIO.bat` atau via terminal:
   ```powershell
   npm start
   ```
5. Buka `http://localhost:3000` (atau port yang tertulis di `ACTIVE_URL.txt`).

## Cara Mengisi API Key & Pindah Device

> Demi keamanan, file `.env` dan API key asli tidak disertakan di repository GitHub ini.

### A. Pindah Device (Sudah Punya `.env` atau Key Lama)
Jika Anda sudah pernah menjalankan aplikasi ini di laptop/PC lama dan ingin pindah ke perangkat baru:
1. **Cara paling cepat (Salin file `.env` lama):**
   - Ambil file `.env` dari folder project di perangkat lama (atau ambil file `studio_vault.json` yang berada satu tingkat di atas folder project lama).
   - Di perangkat baru, tempel `.env` ke folder root `generator_animation_ai` (sejajar dengan `server.js` dan `package.json`) — atau tempel `studio_vault.json` satu level di atas folder `generator_animation_ai`.
   - Jalankan `MULAI-STUDIO.bat` / `npm start`. Server otomatis mendeteksi dan memulihkan semua key lama (`GEMINI_API_KEY`, `GEMINI_API_KEYS`, `CLOUDFLARE_*`, `HUGGINGFACE_*`, token publikasi, dll.).
2. **Atau tempel key lama secara manual:** gunakan salah satu cara pada bagian **B** di bawah ini.

### B. Input Key Baru / Manual
- **Opsi 1 — Lewat Tampilan Web (Paling Mudah):**
  1. Jalankan `MULAI-STUDIO.bat` atau `npm start`, lalu buka `http://localhost:3000`.
  2. Klik ikon/menu **Pengaturan** (*Pengaturan Google Gemini API & Akun Publikasi*).
  3. Masukkan **Gemini API Key** utama (dan opsional kolam multi-key rotasi, `Cloudflare Account ID / Token`, `HuggingFace Token`, `Pexels/Pixabay`), klik **Tes Koneksi**, lalu simpan. Pengaturan otomatis tertulis permanen ke `.env` lokal dan `../studio_vault.json`.
- **Opsi 2 — Edit File `.env`:**
  1. Salin `.env.example` menjadi `.env`:
     ```powershell
     Copy-Item .env.example .env
     ```
  2. Buka `.env` dan isi minimal `GEMINI_API_KEY=...` (plus key visual/medsos lain bila digunakan).

> **Catatan:** Mode animasi lokal **Remotion (Komik 2D / 3D WebGL / Mekanisme Objek / Hybrid)** tetap bisa merender video MP4 secara lokal di CPU/GPU laptop; `GEMINI_API_KEY` dipakai untuk riset topik AI, penyusunan naskah sutradara JSON, dan TTS Gemini.

## Pengujian & Verifikasi
```powershell
npm run check
npm test
```

## Tab Aplikasi
- **Riset & Buat**: Input ide/link viral -> `1. Riset & Buat Blueprint` -> edit narasi/prompt jika perlu -> `2. Render Video Sesuai Blueprint -> Meja QC`.
- **Edit HP**: Auto-editor rekaman video HP (jump-cut hening, color grading, narasi AI).
- **BGM/Aset**: Unggah BGM kustom (`musik_bgm/`) atau klip/gambar tambahan (`aset_tambahan/`).
- **Jadwal Auto-Pilot**: Produksi otomatis terjadwal harian dengan batas harian (`maxPostsPerDay`).
- **Meja QC**: Review video, Reroll 1 adegan/semua adegan, pasang klip Veo Pro, atau publikasikan ke FB Page / TikTok / IG Reels.

## Mode Komik 2D (ala Si Nopal / Tahilalats • Remotion)
Pilih gaya visual **Komik 2D Lucu** di Studio untuk merender video dialog 2 tokoh (**Udin** & **Sari**) langsung di CPU laptop via **Remotion** tanpa GPU dan tanpa kuota AI video:
- **Preview & Render Mandiri (Prototipe 15s):**
  ```powershell
  npm.cmd run komik:sample
  npm.cmd run komik:studio   # buka Remotion Studio di browser untuk preview live
  npm.cmd run komik:render   # render ke output/komik_sample.mp4
  ```
- **Daftar Enum Komik 2D:**
  - `mood`: `normal`, `senang`, `kaget_melotot`, `curiga`, `datar`, `marah`, `sedih_nangis`, `ngakak`, `panik`, `bingung`
  - `pose`: `diam`, `nunjuk`, `angkat_bahu`, `pegang_kepala`, `tangan_pinggang`, `dadah`, `nunjuk_diri`, `angkat_tangan`
  - `camera`: `two_shot`, `closeup`, `snap_zoom`, `snap_zoom_shake`, `shake`, `slow_push`, `whip`
  - `bg`: `kamar_kos`, `kantor`, `kelas`, `warung`, `taman`, `dapur`, `polos`
  - `sfx`: `vine_boom`, `bonk`, `jangkrik`, `whoosh`, `rimshot`, `tet_tot`, `record_scratch`, `pop`, `ding`, `boing`, `none`
- **Mengganti Karakter:** Edit [cast.js](remotion/src/characters/cast.js) dan [Character.jsx](remotion/src/characters/Character.jsx) untuk mengganti warna, rambut, atau memasang gambar SVG/PNG sendiri.
