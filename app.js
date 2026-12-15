let dataDasar = buatDataSintetis(437);
let hasilUji = [];

function acakSeed(seed) {
  return function () {
    seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function buatDataSintetis(jumlah) {
  const acak = acakSeed(2026);
  const kota = ["Jakarta", "Yogyakarta", "Bandung", "Semarang", "Surabaya"];
  const kategori = ["Budaya", "Taman Hiburan", "Cagar Alam", "Bahari", "Pusat Perbelanjaan", "Tempat Ibadah"];
  const data = [];
  for (let i = 0; i < jumlah; i++) {
    const rating = 34 + Math.floor(acak() * 17);
    data.push({
      id: i + 1,
      nama: "Destinasi Sintetis " + (i + 1),
      kategori: kategori[Math.floor(acak() * kategori.length)],
      kota: kota[Math.floor(acak() * kota.length)],
      ratingKey: rating,
    });
  }
  return data;
}

function parseCsv(teks) {
  const baris = [];
  let row = [], field = "", dalamKutip = false;
  for (let i = 0; i < teks.length; i++) {
    const c = teks[i];
    if (dalamKutip) {
      if (c === '"') {
        if (teks[i + 1] === '"') { field += '"'; i++; } else dalamKutip = false;
      } else field += c;
    } else if (c === '"') dalamKutip = true;
    else if (c === ",") { row.push(field); field = ""; }
    else if (c === "\n") { row.push(field); baris.push(row); row = []; field = ""; }
    else if (c !== "\r") field += c;
  }
  if (field !== "" || row.length) { row.push(field); baris.push(row); }
  return baris;
}

function muatCsv(teks) {
  const baris = parseCsv(teks);
  const header = baris[0].map(h => h.trim());
  const kol = nama => header.indexOf(nama);
  const iId = kol("Place_Id"), iNama = kol("Place_Name"), iKat = kol("Category"),
        iKota = kol("City"), iRating = kol("Rating");
  if (iNama < 0 || iRating < 0) {
    throw new Error("Kolom Place_Name atau Rating tidak ditemukan di file CSV.");
  }
  const data = [];
  for (let r = 1; r < baris.length; r++) {
    const b = baris[r];
    if (b.length <= iRating) continue;
    const rating = parseFloat(b[iRating]);
    if (isNaN(rating)) continue;
    data.push({
      id: iId >= 0 ? Number(b[iId]) : r,
      nama: b[iNama],
      kategori: iKat >= 0 ? b[iKat] : "-",
      kota: iKota >= 0 ? b[iKota] : "-",
      ratingKey: Math.round(rating * 10),
    });
  }
  return data;
}

function bentukData(n) {
  const data = new Array(n);
  for (let i = 0; i < n; i++) {
    const asal = dataDasar[i % dataDasar.length];
    data[i] = { id: asal.id, nama: asal.nama, kategori: asal.kategori, kota: asal.kota, ratingKey: asal.ratingKey };
  }
  data.sort((a, b) => a.ratingKey - b.ratingKey);
  return data;
}

function siapkanTarget(data, skenario, jumlah) {
  const n = data.length;
  if (skenario === "terbaik") {
    return [data[Math.floor((n - 1) / 2)].ratingKey];
  }
  if (skenario === "terburuk") {
    return [data[n - 1].ratingKey + 1];
  }
  const acak = acakSeed(n);
  const target = [];
  for (let i = 0; i < Math.min(jumlah, 1000); i++) {
    target.push(data[Math.floor(acak() * n)].ratingKey);
  }
  return target;
}

let sink = 0;

function ukurIteratif(data, target, ulang) {
  const t0 = performance.now();
  for (let i = 0; i < ulang; i++) {
    sink += binarySearchIteratif(data, target[i % target.length]);
  }
  return ((performance.now() - t0) / ulang) * 1000;
}

function ukurRekursif(data, target, ulang) {
  const t0 = performance.now();
  const high = data.length - 1;
  for (let i = 0; i < ulang; i++) {
    sink += binarySearchRekursif(data, target[i % target.length], 0, high);
  }
  return ((performance.now() - t0) / ulang) * 1000;
}

function hitungLangkah(fnCari, data, target) {
  let total = 0;
  for (const t of target) {
    const counter = { langkah: 0 };
    fnCari(data, t, counter);
    total += counter.langkah;
  }
  return total / target.length;
}

function median(arr) {
  const s = [...arr].sort((a, b) => a - b);
  return s[Math.floor(s.length / 2)];
}

const jeda = () => new Promise(r => setTimeout(r, 0));

async function jalankanPengujian() {
  const pakaiIter = document.getElementById("pakaiIteratif").checked;
  const pakaiRek = document.getElementById("pakaiRekursif").checked;
  if (!pakaiIter && !pakaiRek) { alert("Pilih minimal satu algoritma."); return; }

  const ukuran = document.getElementById("ukuranInput").value
    .split(",").map(s => parseInt(s.trim(), 10)).filter(n => n > 0);
  if (ukuran.length === 0) { alert("Isi ukuran input dengan benar, misalnya 1, 10, 100."); return; }

  const skenario = document.getElementById("skenario").value;
  const ulang = Math.max(1000, parseInt(document.getElementById("pengulangan").value, 10) || 200000);
  const status = document.getElementById("status");
  document.getElementById("btnUji").disabled = true;

  hasilUji = [];
  const ronde = 5;

  for (const n of ukuran) {
    status.textContent = `Menguji n = ${n.toLocaleString("id-ID")} ...`;
    await jeda();

    const data = bentukData(n);
    const target = siapkanTarget(data, skenario, ulang);

    ukurIteratif(data, target, 1000);
    ukurRekursif(data, target, 1000);

    const waktuIter = [], waktuRek = [];
    for (let r = 0; r < ronde; r++) {
      if (r % 2 === 0) {
        if (pakaiIter) waktuIter.push(ukurIteratif(data, target, ulang));
        if (pakaiRek) waktuRek.push(ukurRekursif(data, target, ulang));
      } else {
        if (pakaiRek) waktuRek.push(ukurRekursif(data, target, ulang));
        if (pakaiIter) waktuIter.push(ukurIteratif(data, target, ulang));
      }
    }

    hasilUji.push({
      n,
      iteratif: pakaiIter ? median(waktuIter) : null,
      rekursif: pakaiRek ? median(waktuRek) : null,
      langkah: hitungLangkah(binarySearchIteratif, data, target),
    });
    tampilkanTabel(skenario);
    gambarGrafik();
  }

  status.textContent = `Selesai. Skenario: ${skenario}, ${ulang.toLocaleString("id-ID")} pencarian per ukuran, median dari ${ronde} ronde.`;
  document.getElementById("btnUji").disabled = false;
  document.getElementById("btnCsv").disabled = false;
  document.getElementById("btnPng").disabled = false;
}

function format(x) {
  return x === null ? "-" : x.toFixed(4);
}

function tampilkanTabel() {
  const pakaiIter = hasilUji.some(h => h.iteratif !== null);
  const pakaiRek = hasilUji.some(h => h.rekursif !== null);
  let html = "<tr><th class='angka'>n</th><th class='angka'>log₂ n</th><th class='angka'>Langkah perbandingan</th>";
  if (pakaiIter) html += "<th class='angka'>Iteratif (µs)</th>";
  if (pakaiRek) html += "<th class='angka'>Rekursif (µs)</th>";
  if (pakaiIter && pakaiRek) html += "<th class='angka'>Rekursif lebih lambat (%)</th>";
  html += "</tr>";
  for (const h of hasilUji) {
    html += `<tr><td class='angka'>${h.n.toLocaleString("id-ID")}</td>`;
    html += `<td class='angka'>${Math.log2(h.n).toFixed(2)}</td>`;
    html += `<td class='angka'>${h.langkah.toFixed(1)}</td>`;
    if (pakaiIter) html += `<td class='angka'>${format(h.iteratif)}</td>`;
    if (pakaiRek) html += `<td class='angka'>${format(h.rekursif)}</td>`;
    if (pakaiIter && pakaiRek) {
      const selisih = h.iteratif > 0 ? ((h.rekursif - h.iteratif) / h.iteratif) * 100 : 0;
      html += `<td class='angka'>${selisih.toFixed(1)}</td>`;
    }
    html += "</tr>";
  }
  document.getElementById("tabelHasil").innerHTML = html;
}

function unduhCsv() {
  let csv = "n,log2_n,langkah,iteratif_us,rekursif_us\n";
  for (const h of hasilUji) {
    csv += `${h.n},${Math.log2(h.n).toFixed(4)},${h.langkah.toFixed(2)},` +
           `${h.iteratif === null ? "" : h.iteratif.toFixed(6)},${h.rekursif === null ? "" : h.rekursif.toFixed(6)}\n`;
  }
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
  a.download = "hasil_running_time.csv";
  a.click();
}

const WARNA_ITER = "#1f6feb";
const WARNA_REK = "#d9480f";

function gambarGrafik() {
  const canvas = document.getElementById("grafik");
  const ctx = canvas.getContext("2d");
  const W = canvas.width, H = canvas.height;
  const kiri = 80, kanan = 30, atas = 50, bawah = 60;
  const lebar = W - kiri - kanan, tinggi = H - atas - bawah;

  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, W, H);
  if (hasilUji.length === 0) return;

  const skalaLog = document.getElementById("skalaLog").checked;
  const fx = n => (skalaLog ? Math.log10(n) : n);
  const xs = hasilUji.map(h => fx(h.n));
  let xMin = Math.min(...xs), xMax = Math.max(...xs);
  if (xMin === xMax) { xMin -= 1; xMax += 1; }
  const semuaY = hasilUji.flatMap(h => [h.iteratif, h.rekursif]).filter(v => v !== null);
  const yMax = Math.max(...semuaY) * 1.15 || 1;

  const px = v => kiri + ((fx(v) - xMin) / (xMax - xMin)) * lebar;
  const py = v => atas + tinggi - (v / yMax) * tinggi;

  ctx.fillStyle = "#222";
  ctx.font = "bold 16px Segoe UI, Arial";
  ctx.fillText("Running time Binary Search: iteratif vs rekursif", kiri, 28);

  ctx.font = "12px Segoe UI, Arial";
  ctx.strokeStyle = "#e5e5e5";
  ctx.fillStyle = "#555";
  for (let i = 0; i <= 5; i++) {
    const v = (yMax / 5) * i, y = py(v);
    ctx.beginPath(); ctx.moveTo(kiri, y); ctx.lineTo(kiri + lebar, y); ctx.stroke();
    ctx.fillText(v.toFixed(3), 20, y + 4);
  }

  ctx.textAlign = "center";
  for (const h of hasilUji) ctx.fillText(h.n.toLocaleString("id-ID"), px(h.n), atas + tinggi + 20);
  ctx.fillText(skalaLog ? "Ukuran input n (skala logaritmik)" : "Ukuran input n", kiri + lebar / 2, H - 12);
  ctx.save();
  ctx.translate(16, atas + tinggi / 2 + 40);
  ctx.rotate(-Math.PI / 2);
  ctx.fillText("Waktu per pencarian (µs)", 0, 0);
  ctx.restore();
  ctx.textAlign = "left";

  ctx.strokeStyle = "#888";
  ctx.beginPath(); ctx.moveTo(kiri, atas); ctx.lineTo(kiri, atas + tinggi); ctx.lineTo(kiri + lebar, atas + tinggi); ctx.stroke();

  const garis = (kunci, warna) => {
    const titik = hasilUji.filter(h => h[kunci] !== null);
    if (titik.length === 0) return;
    ctx.strokeStyle = warna; ctx.fillStyle = warna; ctx.lineWidth = 2.5;
    ctx.beginPath();
    titik.forEach((h, i) => (i === 0 ? ctx.moveTo(px(h.n), py(h[kunci])) : ctx.lineTo(px(h.n), py(h[kunci]))));
    ctx.stroke();
    titik.forEach(h => { ctx.beginPath(); ctx.arc(px(h.n), py(h[kunci]), 4, 0, Math.PI * 2); ctx.fill(); });
    ctx.lineWidth = 1;
  };
  garis("iteratif", WARNA_ITER);
  garis("rekursif", WARNA_REK);

  let lx = kiri + lebar - 200;
  [["Iteratif", WARNA_ITER, "iteratif"], ["Rekursif", WARNA_REK, "rekursif"]].forEach(([nama, warna, kunci]) => {
    if (!hasilUji.some(h => h[kunci] !== null)) return;
    ctx.fillStyle = warna; ctx.fillRect(lx, 40, 14, 14);
    ctx.fillStyle = "#222"; ctx.fillText(nama, lx + 20, 52);
    lx += 100;
  });
}

function unduhPng() {
  const a = document.createElement("a");
  a.href = document.getElementById("grafik").toDataURL("image/png");
  a.download = "grafik_running_time.png";
  a.click();
}

function cariDestinasi() {
  const rating = parseFloat(document.getElementById("ratingCari").value);
  const metode = document.getElementById("metodeCari").value;
  const info = document.getElementById("hasilCariInfo");
  const tabel = document.getElementById("tabelCari");
  if (isNaN(rating)) { info.textContent = "Isi rating dengan angka, misalnya 4.5."; tabel.innerHTML = ""; return; }

  const data = [...dataDasar].sort((a, b) => a.ratingKey - b.ratingKey);
  const target = Math.round(rating * 10);

  const [awal, akhir] = cariSemuaDenganRating(data, target, metode);

  const jumlah = akhir - awal;
  if (jumlah === 0) {
    info.textContent = `Tidak ada destinasi dengan rating ${rating.toFixed(1)} (metode ${metode}).`;
    tabel.innerHTML = "";
    return;
  }
  info.textContent = `${jumlah} destinasi dengan rating ${rating.toFixed(1)} ditemukan di indeks ${awal}–${akhir - 1} ` +
                     `dari ${data.length} data (metode ${metode}).`;
  let html = "<tr><th>No</th><th>Nama Destinasi</th><th>Kategori</th><th>Kota</th><th class='angka'>Rating</th></tr>";
  data.slice(awal, akhir).forEach((d, i) => {
    html += `<tr><td>${i + 1}</td><td>${esc(d.nama)}</td><td>${esc(d.kategori)}</td><td>${esc(d.kota)}</td>` +
            `<td class='angka'>${(d.ratingKey / 10).toFixed(1)}</td></tr>`;
  });
  tabel.innerHTML = html;
}

function esc(s) {
  return String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

document.getElementById("fileCsv").addEventListener("change", e => {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    try {
      dataDasar = muatCsv(reader.result);
      document.getElementById("infoData").textContent =
        `Memakai ${dataDasar.length} destinasi dari file ${file.name}.`;
      cariDestinasi();
    } catch (err) {
      alert(err.message);
    }
  };
  reader.readAsText(file);
});
document.getElementById("btnCari").addEventListener("click", cariDestinasi);
document.getElementById("btnUji").addEventListener("click", jalankanPengujian);
document.getElementById("btnCsv").addEventListener("click", unduhCsv);
document.getElementById("btnPng").addEventListener("click", unduhPng);
document.getElementById("skalaLog").addEventListener("change", gambarGrafik);

document.getElementById("infoData").textContent =
  `Memakai ${dataDasar.length} destinasi sintetis (unggah CSV untuk data asli).`;
cariDestinasi();
gambarGrafik();
