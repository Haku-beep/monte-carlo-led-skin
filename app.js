// Simulasi Monte Carlo transpor cahaya merah (660 nm) pada model kulit satu lapis.
// Semua perhitungan dijalankan di browser. Satuan panjang: mm; koefisien: mm^-1.

// ---------- 1. Pembangkit bilangan acak berbenih (mulberry32) ----------
function buatAcak(benih) {
  let a = benih >>> 0;
  return function () {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296; // [0,1)
  };
}

// ---------- 2. Inti simulasi ----------
// p: {N, d, mua, musp, g, seed, mus (opsional, menimpa musp), bins, maxSteps}
function simulasi(p) {
  const g = p.g;
  const mus = (p.mus !== undefined) ? p.mus : p.musp / (1 - g); // mu_s = mu_s' / (1-g)
  const mut = p.mua + mus;
  const peluangSerap = mut > 0 ? p.mua / mut : 0;
  const bins = p.bins || 40;
  const maxSteps = p.maxSteps || 100000;
  const acak = buatAcak(p.seed);
  let A = 0, R = 0, T = 0, U = 0;
  const serapZ = new Array(bins).fill(0);

  for (let i = 0; i < p.N; i++) {
    let z = 0, uz = 1, langkah = 0, nasib = 'U';
    while (langkah < maxSteps) {
      const s = -Math.log(1 - acak()) / mut;      // panjang langkah bebas
      z += uz * s;                                // gerak sepanjang sumbu z
      if (z < 0) { nasib = 'R'; break; }          // keluar lewat permukaan atas
      if (z > p.d) { nasib = 'T'; break; }        // menembus sisi bawah
      if (acak() < peluangSerap) {                // terserap di kedalaman z
        nasib = 'A';
        serapZ[Math.min(bins - 1, Math.floor(z / p.d * bins))]++;
        break;
      }
      // dihamburkan: cos(theta) dari Henyey-Greenstein
      let cosT;
      const xi = acak();
      if (Math.abs(g) < 1e-6) cosT = 2 * xi - 1;
      else {
        const q = (1 - g * g) / (1 - g + 2 * g * xi);
        cosT = (1 + g * g - q * q) / (2 * g);
      }
      cosT = Math.max(-1, Math.min(1, cosT));
      const sinT = Math.sqrt(1 - cosT * cosT);
      const phi = 2 * Math.PI * acak();
      const sinUz = Math.sqrt(Math.max(0, 1 - uz * uz));
      uz = uz * cosT - sinUz * sinT * Math.cos(phi);
      uz = Math.max(-1, Math.min(1, uz));
      langkah++;
    }
    if (nasib === 'A') A++; else if (nasib === 'R') R++; else if (nasib === 'T') T++; else U++;
  }
  const N = p.N;
  const se = (c) => Math.sqrt((c / N) * (1 - c / N) / N);
  return {
    N, A, R, T, U, mus, mut,
    fA: A / N, fR: R / N, fT: T / N, fU: U / N,
    seA: se(A), seR: se(R), seT: se(T), seU: se(U),
    serapZ: serapZ.map(c => c / N)   // fraksi paket awal yang terserap per lapis kedalaman
  };
}



// ---------- 2b. Pelacak visual (hanya ilustrasi, TIDAK dipakai untuk hasil A/R/T) ----------
// Melacak x dan z satu foton dengan arah 3D penuh agar jejaknya bisa digambar.
function jejakFoton(p, acak) {
  const g = p.g, mus = p.musp / (1 - g), mut = p.mua + mus, ps = p.mua / mut;
  let x = 0, y = 0, z = 0, ux = 0, uy = 0, uz = 1, nasib = 'U';
  const pts = [[0, 0]];
  for (let k = 0; k < 4000; k++) {
    const s = -Math.log(1 - acak()) / mut;
    const zLama = z, xLama = x;
    x += ux * s; y += uy * s; z += uz * s;
    if (z < 0 || z > p.d) {                 // potong langkah terakhir tepat di batas lapisan
      const zb = z < 0 ? 0 : p.d, f = (zb - zLama) / (z - zLama);
      pts.push([xLama + (x - xLama) * f, zb]); nasib = z < 0 ? 'R' : 'T'; break;
    }
    pts.push([x, z]);
    if (acak() < ps) { nasib = 'A'; break; }
    const xi = acak();
    let c = Math.abs(g) < 1e-6 ? 2 * xi - 1 : (1 + g * g - Math.pow((1 - g * g) / (1 - g + 2 * g * xi), 2)) / (2 * g);
    c = Math.max(-1, Math.min(1, c));
    const sn = Math.sqrt(1 - c * c), phi = 2 * Math.PI * acak(), cp = Math.cos(phi), sp = Math.sin(phi);
    if (Math.abs(uz) > 0.99999) { ux = sn * cp; uy = sn * sp; uz = Math.sign(uz) * c; }
    else {
      const t = Math.sqrt(1 - uz * uz), nx = sn * (ux * uz * cp - uy * sp) / t + ux * c, ny = sn * (uy * uz * cp + ux * sp) / t + uy * c;
      uz = -sn * cp * t + uz * c; ux = nx; uy = ny;
    }
  }
  return { pts, nasib };
}

// ---------- 3. Antarmuka ----------
const fmt = (x, n = 4) => x.toFixed(n).replace('.', ',');
const pct = (x) => fmt(x * 100, 2).replace(/,?0+$/, (m) => m) + ' %';

function baca() {
  const v = (id) => parseFloat(document.getElementById(id).value);
  return { N: Math.round(v('N')), d: v('d'), mua: v('mua'), musp: v('musp'), g: v('g'), seed: Math.round(v('seed')) };
}
function valid(p) {
  if (!(p.N >= 100 && p.N <= 1000000)) return 'Jumlah paket foton harus 100–1.000.000.';
  if (!(p.d > 0)) return 'Ketebalan harus lebih dari 0.';
  if (!(p.mua > 0)) return 'μa harus lebih dari 0.';
  if (!(p.musp >= 0)) return 'μs′ tidak boleh negatif.';
  if (!(p.g >= 0 && p.g < 1)) return 'g harus pada rentang 0 ≤ g < 1.';
  if (!Number.isFinite(p.seed)) return 'Benih acak harus berupa bilangan.';
  return '';
}
function gambarGrafik(serapZ, d) {
  const c = document.getElementById('grafik'), x = c.getContext('2d');
  const dpr = window.devicePixelRatio || 1, W = c.clientWidth, H = 280;
  c.width = W * dpr; c.height = H * dpr; x.setTransform(dpr, 0, 0, dpr, 0, 0);
  const css = getComputedStyle(document.documentElement);
  const warna = css.getPropertyValue('--aksen').trim(), teks = css.getPropertyValue('--teks').trim(), garis = css.getPropertyValue('--garis').trim();
  x.clearRect(0, 0, W, H); x.font = '12px system-ui, sans-serif';
  const L = 58, B = 40, Tp = 12, Rt = 12, pw = W - L - Rt, ph = H - B - Tp;
  const maks = Math.max(...serapZ, 1e-9) * 1.1;
  x.strokeStyle = garis; x.fillStyle = teks; x.textAlign = 'right';
  for (let i = 0; i <= 4; i++) {
    const y = Tp + ph - ph * i / 4; x.beginPath(); x.moveTo(L, y); x.lineTo(W - Rt, y); x.stroke();
    x.fillText(fmt(maks * i / 4 * 100, 2), L - 6, y + 4);
  }
  const bw = pw / serapZ.length; x.fillStyle = warna;
  serapZ.forEach((f, i) => { const h = ph * f / maks; x.fillRect(L + i * bw + 1, Tp + ph - h, Math.max(1, bw - 2), h); });
  x.fillStyle = teks; x.textAlign = 'center';
  for (let i = 0; i <= 4; i++) x.fillText(fmt(d * i / 4, 2), L + pw * i / 4, H - 22);
  x.fillText('Kedalaman z (mm)', L + pw / 2, H - 6);
  x.save(); x.translate(14, Tp + ph / 2); x.rotate(-Math.PI / 2); x.fillText('Terserap per lapis (% dari paket awal)', 0, 0); x.restore();
}
function tampil(p, r, bl) {
  const set = (id, h) => { document.getElementById(id).innerHTML = h; };
  const kartu = (huruf, f, se, n) => `<div class="nilai">${fmt(f * 100, 2)} %</div><div class="se">± ${fmt(se * 100, 2)} % (${n.toLocaleString('id-ID')} paket)</div>`;
  set('hA', kartu('A', r.fA, r.seA, r.A)); set('hR', kartu('R', r.fR, r.seR, r.R));
  set('hT', kartu('T', r.fT, r.seT, r.T)); set('hU', kartu('U', r.fU, r.seU, r.U));
  set('turunan', `μ<sub>s</sub> = μ<sub>s</sub>′/(1−g) = ${fmt(r.mus, 3)} mm⁻¹ &nbsp;|&nbsp; μ<sub>t</sub> = μ<sub>a</sub> + μ<sub>s</sub> = ${fmt(r.mut, 3)} mm⁻¹ &nbsp;|&nbsp; rata-rata jarak bebas 1/μ<sub>t</sub> = ${fmt(1 / r.mut, 3)} mm`);
  set('neraca', `A + R + T + U = ${(r.A + r.R + r.T + r.U).toLocaleString('id-ID')} dari N = ${r.N.toLocaleString('id-ID')} paket (${r.A + r.R + r.T + r.U === r.N ? 'seimbang' : 'TIDAK seimbang'}).`);
  const teori = Math.exp(-p.mua * p.d), selisih = bl.fT - teori, z = bl.seT > 0 ? Math.abs(selisih) / bl.seT : 0;
  set('bl', `Dengan μ<sub>s</sub> = 0 (tanpa hamburan), kode yang sama memberi T<sub>MC</sub> = ${fmt(bl.fT, 4)} ± ${fmt(bl.seT, 4)}, sedangkan exp(−μ<sub>a</sub>d) = ${fmt(teori, 4)}. Selisih = ${fmt(selisih, 4)} (${fmt(z, 2)} kali galat baku; selisih sekitar 2 kali galat baku atau kurang masih wajar secara statistik).`);
  gambarGrafik(r.serapZ, p.d);
}
let terakhir = null;
function jalankan() {
  const p = baca(), err = valid(p), pesan = document.getElementById('pesan');
  pesan.textContent = err; if (err) return;
  const tombol = document.getElementById('jalan'); tombol.disabled = true; pesan.textContent = 'Menghitung…';
  setTimeout(() => {
    const t0 = performance.now();
    const r = simulasi(p);
    const bl = simulasi({ N: p.N, d: p.d, mua: p.mua, mus: 0, g: p.g, seed: p.seed });
    terakhir = { p, r, bl }; tampil(p, r, bl);
    pesan.textContent = `Selesai dalam ${fmt((performance.now() - t0) / 1000, 2)} detik.`; tombol.disabled = false;
  }, 20);
}
function setAwal() {
  const n = { N: 50000, d: 2, mua: 0.03316, musp: 1.88212, g: 0.91, seed: 42 };
  Object.keys(n).forEach((k) => { document.getElementById(k).value = n[k]; });
}

// ---------- 4. Animasi jejak foton ----------
let animId = null;
function animasiFoton() {
  const p = baca(), err = valid(p); if (err) { document.getElementById('pesan').textContent = err; return; }
  const jumlah = Math.round(parseFloat(document.getElementById('nAnim').value)) || 20;
  const acak = buatAcak(p.seed + 99);
  const jejak = []; for (let i = 0; i < jumlah; i++) jejak.push(jejakFoton(p, acak));
  const c = document.getElementById('jejak'), x = c.getContext('2d');
  const dpr = window.devicePixelRatio || 1, W = c.clientWidth, H = 320;
  c.width = W * dpr; c.height = H * dpr; x.setTransform(dpr, 0, 0, dpr, 0, 0);
  const css = getComputedStyle(document.documentElement);
  const W_ = { T: css.getPropertyValue('--hijau').trim(), R: css.getPropertyValue('--aksen').trim(), A: css.getPropertyValue('--abu').trim(), U: '#999' };
  const teks = css.getPropertyValue('--teks').trim(), garis = css.getPropertyValue('--garis').trim();
  const top = 30, skala = (H - top - 20) / p.d, x0 = W / 2;
  function latar() {
    x.clearRect(0, 0, W, H); x.fillStyle = css.getPropertyValue('--lapis').trim();
    x.fillRect(0, top, W, p.d * skala); x.strokeStyle = garis; x.strokeRect(0, top, W, p.d * skala);
    x.fillStyle = teks; x.font = '12px system-ui,sans-serif'; x.textAlign = 'left';
    x.fillText('Udara / sumber cahaya (z = 0)', 8, top - 10); x.fillText('Bawah lapisan (z = d)', 8, top + p.d * skala + 14);
  }
  const maju = jejak.map(() => 0), hitung = { A: 0, R: 0, T: 0, U: 0 }, selesai = jejak.map(() => false);
  let i0 = 0;
  if (animId) cancelAnimationFrame(animId);
  function bingkai() {
    // satu foton aktif per beberapa bingkai agar urutannya terlihat
    i0 = Math.min(jumlah, i0 + 0.25);
    latar();
    for (let i = 0; i < Math.floor(i0 + 1) && i < jumlah; i++) {
      const j = jejak[i], n = j.pts.length;
      maju[i] = Math.min(n, maju[i] + Math.max(2, Math.ceil(n / 60)));
      x.strokeStyle = W_[j.nasib]; x.globalAlpha = 0.75; x.lineWidth = 1.2; x.beginPath();
      for (let k = 0; k < maju[i]; k++) { const px = x0 + j.pts[k][0] * skala, pz = top + j.pts[k][1] * skala; k ? x.lineTo(px, pz) : x.moveTo(px, pz); }
      x.stroke(); x.globalAlpha = 1;
      if (maju[i] >= n) {
        if (!selesai[i]) { selesai[i] = true; hitung[j.nasib]++; }
        if (j.nasib === 'A') { const q = j.pts[n - 1]; x.fillStyle = W_.A; x.beginPath(); x.arc(x0 + q[0] * skala, top + q[1] * skala, 3.5, 0, 6.3); x.fill(); }
      }
    }
    document.getElementById('hitungAnim').textContent = `Terserap ${hitung.A} | Kembali keluar ${hitung.R} | Menembus ${hitung.T} | Belum selesai ${hitung.U} (dari ${jumlah} foton)`;
    if (selesai.some((s) => !s) || i0 < jumlah) animId = requestAnimationFrame(bingkai);
  }
  bingkai();
}

if (typeof document !== 'undefined') {
  document.getElementById('animasi').addEventListener('click', animasiFoton);
  document.getElementById('jalan').addEventListener('click', jalankan);
  document.getElementById('reset').addEventListener('click', () => { setAwal(); jalankan(); });
  window.addEventListener('resize', () => { if (terakhir) gambarGrafik(terakhir.r.serapZ, terakhir.p.d); });
  setAwal(); jalankan();
}
if (typeof module !== 'undefined') module.exports = { simulasi, buatAcak };
