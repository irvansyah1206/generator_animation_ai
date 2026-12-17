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
1. Pastikan **Node.js (v18+)** dan **FFmpeg** (`ffmpeg.exe`, `ffprobe.exe` sudah tersedia di folder root) siap.
2. Jalankan `MULAI-STUDIO.bat` atau via terminal:
   ```powershell
   npm install
   npm start
   ```
3. Buka `http://localhost:3000` (atau port yang tertulis di `ACTIVE_URL.txt`).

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
