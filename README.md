# Simulasi Monte Carlo Cahaya Merah pada Model Kulit Satu Lapis

Proyek UAS Metode Monte Carlo (Fisika UNY, peminatan ELINS). Situs statis: HTML, CSS, JavaScript. Semua perhitungan berjalan di peramban; tidak ada server, Python, atau alat ukur.

## Pertanyaan
Pada model kulit homogen satu lapis dan panjang gelombang 660 nm, bagaimana ketebalan dan sifat optik jaringan memengaruhi fraksi paket foton yang terserap (A), kembali keluar dari permukaan (R), dan menembus lapisan (T)?

## Menjalankan secara lokal
Buka `index.html` di peramban, atau jalankan `python3 -m http.server` di folder ini lalu buka `http://localhost:8000`.

## Menerbitkan ke GitHub Pages (belum dilakukan)
1. Buat repositori `monte-carlo-led-skin` di GitHub dan unggah keempat berkas.
2. Settings → Pages → Source: branch `main`, folder `/ (root)`.
3. Tunggu beberapa menit; situs tersedia di `https://<nama-pengguna>.github.io/monte-carlo-led-skin/`.

## Model dan batasnya
- Satu lapis homogen, lebar tak hingga; tanpa Fresnel; tanpa tata letak LED; satu panjang gelombang; tanpa efek biologis.
- μs = μs′/(1−g); hamburan Henyey–Greenstein; μt = μa + μs.
- R adalah kembali karena hamburan, bukan pantulan permukaan. U (paket belum selesai) dilaporkan terpisah dan masuk neraca A+R+T+U = N.
- Grafik kedalaman adalah fraksi paket awal yang terserap per lapis, bukan fluens.

## Validasi
- Neraca A+R+T+U = N.
- μs = 0: T_MC dibandingkan exp(−μa d) (kasus khusus saja).
- Benih sama menghasilkan hasil sama.

## Sumber nilai awal
μa = 0,03316 ± 0,00670 mm⁻¹ dan μs′ = 1,88212 ± 0,15179 mm⁻¹ (660 nm) adalah rata-rata Tabel 2 pada Girasol dkk. (2026), Lasers Med Sci 41:109, DOI 10.1007/s10103-026-04911-7 (kulit perut individu Kaukasia, metode Inverse Adding-Doubling). g = 0,91 adalah asumsi artikel tersebut, bukan hasil ukur. Artikel memakai laser, memodelkan Fresnel (n = 1,37) dan lapisan otot, serta memakai MCX 3D; model ini tidak.

Metode: Wang, Jacques & Zheng (1995), Comput. Methods Programs Biomed. 47, 131–146.
