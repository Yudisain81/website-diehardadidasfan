(() => {
  "use strict";

  const T = window.TOKO || {};
  const PER = T.perHalaman || 24;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];

  // -----------------------------------------------------------------
  //  Nama toko & teks dari config
  // -----------------------------------------------------------------
  $$("[data-nama-toko]").forEach((el) => (el.textContent = T.nama || "toko"));
  $$("[data-tagline]").forEach((el) => (el.textContent = T.tagline || ""));
  document.title = T.nama || document.title;

  const waBase = T.whatsapp ? `https://wa.me/${T.whatsapp}` : null;
  ["#wa-umum", "#wa-footer"].forEach((s) => {
    const a = $(s);
    if (waBase) a.href = `${waBase}?text=${encodeURIComponent("Halo, saya mau tanya soal barang di katalog.")}`;
    else a.hidden = true;
  });

  // Nama toko di hero dibuat pas selebar kotaknya
  const mark = $(".hero__mark");
  const fitMark = () => {
    const span = mark.firstElementChild;
    mark.style.fontSize = "100px";
    const ratio = mark.clientWidth / span.scrollWidth;
    mark.style.fontSize = `${Math.floor(100 * ratio * 0.995 * 10) / 10}px`;
  };
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitMark);
  fitMark();
  new ResizeObserver(fitMark).observe(mark);

  // -----------------------------------------------------------------
  //  Data
  // -----------------------------------------------------------------
  function parseCSV(text) {
    const rows = [];
    let row = [], field = "", q = false;
    for (let i = 0; i < text.length; i++) {
      const c = text[i];
      if (q) {
        if (c === '"' && text[i + 1] === '"') { field += '"'; i++; }
        else if (c === '"') q = false;
        else field += c;
      } else if (c === '"') q = true;
      else if (c === ",") { row.push(field); field = ""; }
      else if (c === "\n" || c === "\r") {
        if (c === "\r" && text[i + 1] === "\n") i++;
        row.push(field); rows.push(row); row = []; field = "";
      } else field += c;
    }
    if (field || row.length) { row.push(field); rows.push(row); }
    const head = rows.shift().map((h) => h.trim().toLowerCase());
    return rows
      .filter((r) => r.some((v) => v.trim()))
      .map((r) => Object.fromEntries(head.map((h, i) => [h, (r[i] || "").trim()])));
  }

  // Foto bisa berupa:
  //  - link Google Drive biasa → diubah menjadi link gambar langsung
  //  - nama file saja (mis. sh-001-1.jpg) → diambil dari folder foto/ di repo
  //  - link gambar lain (https://...) → dipakai apa adanya
  const driveId = (u) => (u.match(/drive\.google\.com\/(?:file\/d\/|open\?id=|uc\?(?:export=\w+&)?id=|thumbnail\?id=)([\w-]+)/) || u.match(/googleusercontent\.com\/d\/([\w-]+)/) || [])[1];
  function fotoUrl(u) {
    const id = driveId(u);
    if (id) return `https://lh3.googleusercontent.com/d/${id}=w1200`;
    if (!/^(https?:|data:)/.test(u)) return "foto/" + u.replace(/^\/?(foto\/)?/, "");
    return u;
  }

  // Google Drive kadang menolak bila banyak foto diminta bersamaan.
  // Foto yang gagal dicoba lagi beberapa kali, bergantian dengan alamat cadangan Drive.
  document.addEventListener("error", (e) => {
    const img = e.target;
    if (!(img instanceof HTMLImageElement) || img.src.startsWith("data:")) return;
    const coba = Number(img.dataset.coba || 0);
    const id = driveId(img.src);
    if (!id || coba >= 5) {
      if (img.dataset.kat !== undefined) { img.classList.add("is-ph"); img.src = placeholder(img.dataset.kat); }
      return;
    }
    img.dataset.coba = coba + 1;
    img.classList.add("menunggu");
    const alamat = coba % 2 === 0
      ? `https://drive.google.com/thumbnail?id=${id}&sz=w1200`
      : `https://lh3.googleusercontent.com/d/${id}=w1200`;
    setTimeout(() => (img.src = alamat), 600 * 2 ** coba + Math.random() * 400);
  }, true);
  document.addEventListener("load", (e) => e.target.classList?.remove("menunggu"), true);

  const angka = (v) => Number(String(v).replace(/[^\d]/g, "")) || 0;

  function normalisasi(r, i) {
    const status = (r.status || "tersedia").toLowerCase();
    return {
      urutan: i,
      kode: r.kode || `#${i + 1}`,
      kategori: r.kategori || "",
      brand: r.brand || "",
      nama: r.nama || "Tanpa nama",
      size: r.size || "",
      kondisi: Math.max(0, Math.min(10, Math.round(Number(String(r.kondisi).replace(",", ".")) || 0))),
      harga: angka(r.harga),
      status: ["terjual", "sold"].includes(status) ? "terjual" : ["dipesan", "booked", "hold"].includes(status) ? "dipesan" : "tersedia",
      foto: (r.foto || "").split(/[|\n]/).map((s) => s.trim()).filter(Boolean).map(fotoUrl),
      catatan: r.catatan || "",
      tanggal: bacaTanggal(r.tanggal),
    };
  }

  // Tanggal dari Sheet: 2026-12-09, 09/12/2026, 9-12-2026 (hari/bulan/tahun)
  function bacaTanggal(v) {
    v = (v || "").trim();
    let m = v.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/);
    if (m) return new Date(+m[1], m[2] - 1, +m[3]);
    m = v.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{2,4})/);
    if (m) {
      let [d, b] = [+m[1], +m[2]];
      if (b > 12 && d <= 12) [d, b] = [b, d]; // format bulan/hari
      const th = m[3].length === 2 ? 2000 + +m[3] : +m[3];
      return new Date(th, b - 1, d);
    }
    return null;
  }

  const HARI_BARU = T.hariBaru ?? 7;
  const isBaru = (p) =>
    p.status !== "terjual" && p.tanggal && (Date.now() - p.tanggal) / 864e5 < HARI_BARU && p.tanggal <= Date.now() + 864e5;

  const rupiah = (n) => (n ? "Rp" + n.toLocaleString("id-ID") : "Harga menyusul");

  // Gambar pengganti bila foto belum diisi
  const SIL = {
    Sepatu: '<path d="M14 70c0-6 3-11 8-13l20-6c6-2 10-6 13-11l4-7c2-3 6-4 9-2 8 6 18 9 28 9h4c3 0 5 2 5 5v4c0 3 3 6 6 7l13 3c7 2 12 8 12 15v3c0 3-2 5-5 5H19c-3 0-5-2-5-5z" fill="#e6e6e2"/><path d="M14 74h122v3c0 2-2 4-4 4H18c-2 0-4-2-4-4z" fill="#d3d3ce"/><path d="M64 47l22 10M70 41l22 10M58 53l22 10" stroke="#fff" stroke-width="4" stroke-linecap="round"/>',
    Jaket: '<path d="M58 18l17 9 17-9 22 8 14 44-14 5-6-20v60H42V55l-6 20-14-5 14-44z" fill="#e6e6e2"/><path d="M75 27v80" stroke="#fff" stroke-width="2"/><rect x="88" y="44" width="10" height="10" fill="#d3d3ce"/>',
  };
  const placeholder = (kat) =>
    "data:image/svg+xml;utf8," +
    encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 150 120">${SIL[kat] || SIL.Jaket}</svg>`);
  const fotoPertama = (p) => p.foto[0] || placeholder(p.kategori);

  // -----------------------------------------------------------------
  //  State & filter
  // -----------------------------------------------------------------
  let semua = [];
  let tampil = PER;
  const st = { kategori: "", q: "", brand: "", size: "", harga: "", urut: "baru", sembunyikan: false };

  const form = $("#filter");
  const grid = $("#katalog");

  function urutSize(a, b) {
    const na = parseFloat(a), nb = parseFloat(b);
    const huruf = ["XXS", "XS", "S", "M", "L", "XL", "XXL", "XXXL"];
    if (!isNaN(na) && !isNaN(nb)) return na - nb || a.localeCompare(b);
    if (!isNaN(na)) return -1;
    if (!isNaN(nb)) return 1;
    return huruf.indexOf(a.toUpperCase()) - huruf.indexOf(b.toUpperCase());
  }

  function isiPilihan() {
    const basis = semua.filter((p) => !st.kategori || p.kategori === st.kategori);
    const set = (name, values, label) => {
      const sel = form.elements[name];
      const cur = sel.value;
      sel.innerHTML = `<option value="">${label}</option>` + values.map((v) => `<option>${esc(v)}</option>`).join("");
      sel.value = values.includes(cur) ? cur : "";
      st[name] = sel.value;
    };
    set("brand", [...new Set(basis.map((p) => p.brand).filter(Boolean))].sort(), "Semua brand");
    set("size", [...new Set(basis.map((p) => p.size).filter(Boolean))].sort(urutSize), "Semua size");
  }

  function hasilFilter() {
    const q = st.q.toLowerCase();
    const [min, max] = st.harga ? st.harga.split("-").map((v) => (v ? Number(v) : null)) : [null, null];
    const list = semua.filter((p) =>
      (!st.kategori || p.kategori === st.kategori) &&
      (!st.brand || p.brand === st.brand) &&
      (!st.size || p.size === st.size) &&
      (min == null || p.harga >= min) &&
      (max == null || p.harga < max) &&
      (!st.sembunyikan || p.status !== "terjual") &&
      (!q || `${p.nama} ${p.brand} ${p.size} ${p.kode} ${p.kategori}`.toLowerCase().includes(q))
    );
    // Barang terjual selalu di belakang
    const sold = (p) => (p.status === "terjual" ? 1 : 0);
    const cmp = {
      baru: (a, b) => b.urutan - a.urutan,
      murah: (a, b) => a.harga - b.harga,
      mahal: (a, b) => b.harga - a.harga,
      kondisi: (a, b) => b.kondisi - a.kondisi,
    }[st.urut];
    return list.sort((a, b) => sold(a) - sold(b) || cmp(a, b));
  }

  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  const meter = (n) =>
    !n ? "" : `<span class="meter" aria-label="Kondisi ${n} dari 10"><span class="meter__bars" aria-hidden="true">${Array.from({ length: 10 }, (_, i) => `<i class="${i < n ? "on" : ""}"></i>`).join("")}</span>${n}/10</span>`;

  const stamp = (s) => (s === "terjual" ? '<span class="stamp stamp--terjual">Terjual</span>' : s === "dipesan" ? '<span class="stamp stamp--dipesan">Dipesan</span>' : "");

  function kartu(p) {
    const alt = p.foto[1];
    const baru = isBaru(p);
    const kelas = [alt && "has-alt", !p.foto.length && "is-ph"].filter(Boolean).join(" ");
    return `<button class="card is-${p.status}" data-kode="${esc(p.kode)}" aria-label="${esc(p.nama)}, size ${esc(p.size)}, ${rupiah(p.harga)}${baru ? ", baru masuk" : ""}${p.status !== "tersedia" ? ", " + p.status : ""}">
      <div class="card__media">
        <img src="${esc(fotoPertama(p))}" alt="" loading="lazy" decoding="async" class="${kelas}" data-kat="${esc(p.kategori)}">
        ${alt ? `<img data-src="${esc(alt)}" alt="" decoding="async" class="is-alt">` : ""}
        <span class="card__tags"><span class="card__code">${esc(p.kode)}</span>${baru ? '<span class="tag-baru">Baru</span>' : ""}</span>
        ${stamp(p.status)}
      </div>
      <div class="card__body">
        <p class="card__nama">${esc(p.nama)}</p>
        <p class="card__harga">${rupiah(p.harga)}</p>
        <div class="card__meta"><span>${p.size ? "Size " + esc(p.size) : ""}</span>${meter(p.kondisi)}</div>
      </div>
    </button>`;
  }

  function render() {
    const list = hasilFilter();
    const tersedia = semua.filter((p) => p.status !== "terjual").length;
    $("#ringkasan").textContent = `${tersedia} barang tersedia dari ${semua.length} yang pernah dipajang`;
    renderHasil(list.length);

    if (!list.length) {
      grid.innerHTML = `<div class="empty"><p>Tidak ada barang yang cocok dengan filter ini.</p><button type="button" id="reset">Hapus semua filter</button></div>`;
      $("#reset").onclick = reset;
    } else {
      grid.innerHTML = list.slice(0, tampil).map(kartu).join("");
    }
    const sisa = list.length - tampil;
    const btn = $("#tampilkan-lagi");
    btn.hidden = sisa <= 0;
    btn.textContent = `Tampilkan ${Math.min(sisa, PER)} lagi (sisa ${sisa})`;
  }

  // Jumlah hasil + filter yang sedang aktif (bisa dihapus satu per satu)
  const LABEL_HARGA = Object.fromEntries([...form.elements.harga.options].map((o) => [o.value, o.text]));
  function renderHasil(n) {
    const aktif = [
      st.q && ["q", `“${st.q}”`],
      st.brand && ["brand", st.brand],
      st.size && ["size", `Size ${st.size}`],
      st.harga && ["harga", LABEL_HARGA[st.harga]],
      st.sembunyikan && ["sembunyikan", "Tanpa yang terjual"],
    ].filter(Boolean);
    $("#hasil").innerHTML =
      `<p class="hasil__n"><strong>${n}</strong> barang</p>` +
      (aktif.length
        ? `<ul class="hasil__chips">${aktif.map(([k, l]) => `<li><button type="button" data-hapus="${k}" aria-label="Hapus filter ${esc(l)}">${esc(l)}<svg viewBox="0 0 10 10" aria-hidden="true"><path d="M2 2l6 6M8 2L2 8"/></svg></button></li>`).join("")}</ul>` +
          `<button type="button" class="hasil__reset" data-hapus="semua">Hapus semua filter</button>`
        : "");
  }

  $("#hasil").addEventListener("click", (e) => {
    const k = e.target.closest("[data-hapus]")?.dataset.hapus;
    if (!k) return;
    if (k === "semua") return reset();
    if (k === "q") $("#cari").value = "";
    else if (k === "sembunyikan") form.elements.sembunyikan.checked = false;
    else form.elements[k].value = "";
    st[k] = k === "sembunyikan" ? false : "";
    tampil = PER;
    render();
  });

  function reset() {
    form.reset();
    Object.assign(st, { brand: "", size: "", harga: "", urut: "baru", sembunyikan: false, q: "" });
    $("#cari").value = "";
    pilihKategori("");
  }

  function pilihKategori(k) {
    st.kategori = k;
    $$(".tab").forEach((t) => t.setAttribute("aria-pressed", String(t.dataset.kategori === k)));
    tampil = PER;
    isiPilihan();
    render();
  }

  $$(".tab").forEach((t) => t.addEventListener("click", () => pilihKategori(t.dataset.kategori)));

  form.addEventListener("change", () => {
    st.brand = form.elements.brand.value;
    st.size = form.elements.size.value;
    st.harga = form.elements.harga.value;
    st.urut = form.elements.urut.value;
    st.sembunyikan = form.elements.sembunyikan.checked;
    tampil = PER;
    render();
  });
  form.addEventListener("submit", (e) => e.preventDefault());

  let t;
  $("#cari").addEventListener("input", (e) => {
    clearTimeout(t);
    t = setTimeout(() => {
      st.q = e.target.value.trim();
      tampil = PER;
      render();
    }, 150);
  });

  $("#tampilkan-lagi").addEventListener("click", () => {
    tampil += PER;
    render();
  });

  // -----------------------------------------------------------------
  //  Detail
  // -----------------------------------------------------------------
  const dlg = $("#detail");
  let galeriKe = () => {};
  let galeriJumlah = 0;
  dlg.addEventListener("keydown", (e) => {
    if (galeriJumlah < 2 || e.target.closest("a, input, select")) return;
    if (e.key === "ArrowRight") { e.preventDefault(); galeriKe($$("#detail-thumbs button").findIndex((b) => b.getAttribute("aria-current") === "true") + 1); }
    if (e.key === "ArrowLeft") { e.preventDefault(); galeriKe($$("#detail-thumbs button").findIndex((b) => b.getAttribute("aria-current") === "true") - 1); }
  });

  function linkBarang(p) {
    const u = new URL(location.href);
    u.hash = encodeURIComponent(p.kode);
    return u.toString();
  }

  function bukaDetail(p, dariHash = false) {
    const fotos = p.foto.length ? p.foto : [placeholder(p.kategori)];
    const main = $("#detail-foto");
    const thumbs = $("#detail-thumbs");
    const banyak = fotos.length > 1;
    const ph = !p.foto.length ? ' class="is-ph"' : "";
    main.innerHTML =
      `<div class="galeri" tabindex="-1">${fotos.map((f, i) =>
        `<img src="${esc(f)}"${ph} data-kat="${esc(p.kategori)}" alt="${esc(p.nama)}, foto ${i + 1} dari ${fotos.length}" ${i ? 'loading="lazy"' : ""}>`).join("")}</div>` +
      (banyak
        ? `<button type="button" class="galeri__nav galeri__nav--prev" aria-label="Foto sebelumnya"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button>
           <button type="button" class="galeri__nav galeri__nav--next" aria-label="Foto berikutnya"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg></button>
           <span class="galeri__count" aria-hidden="true">1 / ${fotos.length}</span>`
        : "");
    thumbs.innerHTML = banyak
      ? fotos.map((f, i) => `<button type="button" aria-label="Foto ${i + 1}"><img src="${esc(f)}" data-kat="${esc(p.kategori)}" alt="" loading="lazy"></button>`).join("")
      : "";

    const track = $(".galeri", main);
    let aktif = 0;
    const tandai = (i) => {
      aktif = i;
      $$("button", thumbs).forEach((b, j) => b.setAttribute("aria-current", String(i === j)));
      const c = $(".galeri__count", main);
      if (c) c.textContent = `${i + 1} / ${fotos.length}`;
    };
    galeriKe = (i) => {
      i = (i + fotos.length) % fotos.length;
      track.scrollTo({ left: i * track.clientWidth, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
      tandai(i);
    };
    track.addEventListener("scroll", () => {
      const i = Math.round(track.scrollLeft / track.clientWidth);
      if (i !== aktif) tandai(i);
    }, { passive: true });
    $$("button", thumbs).forEach((b, i) => b.addEventListener("click", () => galeriKe(i)));
    $(".galeri__nav--prev", main)?.addEventListener("click", () => galeriKe(aktif - 1));
    $(".galeri__nav--next", main)?.addEventListener("click", () => galeriKe(aktif + 1));
    galeriJumlah = fotos.length;
    tandai(0);

    $("#detail-brand").innerHTML = esc([p.brand, p.kategori].filter(Boolean).join(", ")) + (isBaru(p) ? ' <span class="tag-baru">Baru</span>' : "");
    $("#detail-nama").textContent = p.nama;
    $("#detail-harga").innerHTML = p.status === "terjual" ? `<s>${rupiah(p.harga)}</s> Terjual` : rupiah(p.harga) + (p.status === "dipesan" ? ", sedang dipesan" : "");
    $("#detail-spec").innerHTML = `
      <dt>Kode</dt><dd>${esc(p.kode)}</dd>
      ${p.size ? `<dt>Size</dt><dd>${esc(p.size)}</dd>` : ""}
      ${p.kondisi ? `<dt>Kondisi</dt><dd>${meter(p.kondisi)}</dd>` : ""}`;
    $("#detail-catatan").textContent = p.catatan;

    const wa = $("#detail-wa");
    const teks = $("#detail-wa-teks");
    if (!waBase) {
      wa.setAttribute("aria-disabled", "true");
      teks.textContent = "Nomor WhatsApp belum diatur";
    } else if (p.status === "terjual") {
      wa.removeAttribute("aria-disabled");
      wa.href = `${waBase}?text=${encodeURIComponent(`Halo, ${p.nama} (${p.kode}) sudah terjual. Ada barang serupa di size ${p.size}?`)}`;
      teks.textContent = "Tanya barang serupa";
    } else {
      wa.removeAttribute("aria-disabled");
      const pesan = (T.pesanWA || "Halo, saya tertarik dengan {nama} ({kode}).")
        .replace("{nama}", p.nama).replace("{size}", p.size).replace("{kode}", p.kode)
        .replace("{harga}", rupiah(p.harga)).replace("{link}", linkBarang(p));
      wa.href = `${waBase}?text=${encodeURIComponent(pesan)}`;
      teks.textContent = "Tanya lewat WhatsApp";
    }

    const share = $("#detail-share");
    share.textContent = "Salin link barang";
    share.onclick = async () => {
      try {
        await navigator.clipboard.writeText(linkBarang(p));
        share.textContent = "Link disalin";
      } catch {
        share.textContent = linkBarang(p);
      }
    };

    if (!dariHash) history.replaceState(null, "", "#" + encodeURIComponent(p.kode));
    if (!dlg.open) dlg.showModal();
    dlg.scrollTop = 0;
  }

  // Foto kedua baru diambil saat kursor mendekat, supaya tidak membebani Drive
  grid.addEventListener("pointerover", (e) => {
    const img = e.target.closest(".card")?.querySelector("img.is-alt[data-src]");
    if (!img) return;
    img.addEventListener("load", () => img.parentElement.classList.add("alt-siap"), { once: true });
    img.src = img.dataset.src;
    img.removeAttribute("data-src");
  });

  grid.addEventListener("click", (e) => {
    const c = e.target.closest(".card");
    if (!c) return;
    const p = semua.find((x) => x.kode === c.dataset.kode);
    if (p) bukaDetail(p);
  });

  $("#tutup").addEventListener("click", () => dlg.close());
  dlg.addEventListener("click", (e) => { if (e.target === dlg) dlg.close(); });
  dlg.addEventListener("close", () => history.replaceState(null, "", location.pathname + location.search));

  function dariHash() {
    const k = decodeURIComponent(location.hash.slice(1));
    const p = k && semua.find((x) => x.kode === k);
    if (p) bukaDetail(p, true);
  }
  window.addEventListener("hashchange", dariHash);

  // -----------------------------------------------------------------
  //  Muat
  // -----------------------------------------------------------------
  async function muat() {
    const url = T.sheetCsvUrl || "data/produk-contoh.csv";
    // Kerangka kartu selama data dimuat
    grid.innerHTML = Array.from({ length: 8 }, () =>
      '<div class="card card--skel" aria-hidden="true"><div class="card__media"></div><div class="card__body"><i></i><i></i></div></div>').join("");
    grid.setAttribute("aria-busy", "true");
    try {
      const res = await fetch(url, { cache: "no-store" });
      if (!res.ok) throw new Error(res.status);
      // Baris tanpa nama dan kode (mis. hanya berisi tanggal) diabaikan
      semua = parseCSV(await res.text()).filter((r) => r.nama || r.kode).map(normalisasi);
      grid.removeAttribute("aria-busy");
      isiPilihan();
      render();
      dariHash();
    } catch (err) {
      console.error(err);
      grid.removeAttribute("aria-busy");
      $("#ringkasan").textContent = "Katalog gagal dimuat";
      grid.innerHTML = `<div class="empty"><p>Katalog belum bisa dimuat. Periksa koneksi, lalu muat ulang halaman ini.</p><button type="button" onclick="location.reload()">Muat ulang</button></div>`;
    }
  }
  muat();
})();
