{
const C = window.APP_CONFIG, P = window.Pricing;
const $ = id => document.getElementById(id);
const vnd = n => (n == null ? "—" : Math.round(n).toLocaleString("vi-VN") + "đ");
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const KEY = "xtv-draft-v1", ORDERS = "xtv-orders-v1";

/* ---------- trạng thái ---------- */
const blank = () => ({ step: 1, from: null, to: null, km: null, dur: null, geo: null, estimated: false,
  svc: null, truck: null, photos: [], khoi: "", kg: "", loadOn: false, loadAmt: "nua", fFrom: "1", fTo: "1",
  tl: {}, payMode: "coc", code: null,
  cust: { name: "", phone: "", addrFrom: "", addrTo: "", date: "", time: "08:00", memo: "" } });
let S = blank();
try { const d = JSON.parse(localStorage.getItem(KEY)); if (d) S = Object.assign(blank(), d, { step: Math.min(d.step || 1, 4) }); } catch {}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { try { localStorage.setItem(KEY, JSON.stringify({ ...S, photos: [] })); } catch {} } };

function toast(msg) { const t = $("toast"); t.textContent = msg; t.classList.add("show"); clearTimeout(toast.h); toast.h = setTimeout(() => t.classList.remove("show"), 2600); }

/* ---------- đầu trang ---------- */
$("brandName").textContent = C.tenDichVu;
document.title = C.tenDichVu + " — đặt xe chuyển nhà";
$("hotline").href = "tel:" + C.hotline.replace(/\s/g, "");
$("hotline").textContent = "Gọi " + C.hotline;
for (const v of ["1.4", "2.5"]) $(v === "1.4" ? "p14" : "p25").textContent =
  `${vnd(C.xe[v].donGiaNoiThanh)} nội thành · ${C.xe[v].giaMoiKm / 1000}k/km`;

/* ---------- bản đồ ---------- */
const center = [C.trungTam.lat, C.trungTam.lng];
let map = null, mk = { from: null, to: null }, line = null, pickTarget = "from";
if (window.L) {
  map = L.map("map", { zoomControl: true }).setView(center, 13);
  L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 19, attribution: "© OpenStreetMap" }).addTo(map);
  L.circle(center, { radius: C.banKinhNoiThanhKm * 1000, color: "#0f2a44", weight: 2, dashArray: "6 6", fillColor: "#0f2a44", fillOpacity: .06 }).addTo(map)
    .bindTooltip("Nội thành Vinh — đồng giá", { direction: "center" });
  map.on("click", e => setPoint(pickTarget, { lat: e.latlng.lat, lng: e.latlng.lng }, null));
} else {
  $("map").innerHTML = '<p style="padding:20px">Không tải được bản đồ. Kiểm tra kết nối mạng và tải lại trang.</p>';
}
const pinIcon = w => L.divIcon({ className: "", html: `<div class="pin ${w === "from" ? "a" : "b"}"><span>${w === "from" ? "A" : "B"}</span></div>`, iconSize: [30, 30], iconAnchor: [15, 30] });

function hint() {
  const h = $("mapHint");
  if (S.step !== 1) { h.textContent = ""; return; }
  const tgt = !S.from ? "from" : !S.to ? "to" : null;
  if (tgt) pickTarget = tgt;
  h.innerHTML = tgt ? `Chạm bản đồ để đặt <b>${tgt === "from" ? "điểm đi" : "điểm đến"}</b>` : "Kéo ghim A, B để chỉnh vị trí";
}

function drawMarker(w) {
  if (!map) return;
  const p = S[w];
  if (!p) { if (mk[w]) { map.removeLayer(mk[w]); mk[w] = null; } return; }
  if (!mk[w]) {
    mk[w] = L.marker([p.lat, p.lng], { icon: pinIcon(w), draggable: true }).addTo(map);
    mk[w].on("dragend", e => { const ll = e.target.getLatLng(); setPoint(w, { lat: ll.lat, lng: ll.lng }, null); });
  } else mk[w].setLatLng([p.lat, p.lng]);
}

async function setPoint(w, pt, label) {
  S[w] = { lat: pt.lat, lng: pt.lng, label: label || "Đang lấy địa chỉ…" };
  $(w + "Q").value = S[w].label;
  drawMarker(w);
  if (w === "from" && !S.to) pickTarget = "to";
  hint();
  route();
  if (!label) {
    const name = await reverse(pt);
    if (S[w] && S[w].lat === pt.lat) {
      S[w].label = name; $(w + "Q").value = name;
      if (w === "from") S.cust.addrFrom = name; else S.cust.addrTo = name;
      save();
    }
  } else { if (w === "from") S.cust.addrFrom = label; else S.cust.addrTo = label; }
  save();
}

async function reverse(pt) {
  try {
    const r = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${pt.lat}&lon=${pt.lng}&zoom=18&accept-language=vi`);
    const j = await r.json();
    return j.display_name ? j.display_name.split(", ").slice(0, 4).join(", ") : `${pt.lat.toFixed(5)}, ${pt.lng.toFixed(5)}`;
  } catch { return `${pt.lat.toFixed(5)}, ${pt.lng.toFixed(5)}`; }
}

let routeSeq = 0;
async function route() {
  if (line && map) { map.removeLayer(line); line = null; }
  if (!S.from || !S.to) { S.km = null; renderRoute(); recalc(); return; }
  const seq = ++routeSeq;
  $("routeNote").textContent = "Đang đo quãng đường…";
  let km, dur, geo = null, est = false;
  try {
    const u = `https://router.project-osrm.org/route/v1/driving/${S.from.lng},${S.from.lat};${S.to.lng},${S.to.lat}?overview=full&geometries=geojson`;
    const j = await (await fetch(u)).json();
    if (j.code !== "Ok") throw 0;
    km = j.routes[0].distance / 1000; dur = j.routes[0].duration / 60;
    geo = j.routes[0].geometry.coordinates.map(c => [c[1], c[0]]);
  } catch {
    km = P.khoangCachKm(S.from, S.to) * 1.3; dur = km / 30 * 60; est = true;
  }
  if (seq !== routeSeq) return;
  Object.assign(S, { km, dur, geo, estimated: est });
  save(); renderRoute(); recalc();
}

function renderRoute() {
  const box = $("routeBox");
  if (S.km == null) { box.hidden = true; $("routeNote").textContent = ""; return; }
  box.hidden = false;
  $("km").textContent = S.km.toFixed(1).replace(".", ",") + " km";
  $("dur").textContent = Math.max(1, Math.round(S.dur)) + " phút";
  const inA = P.trongNoiThanh(S.from, C), inB = P.trongNoiThanh(S.to, C);
  $("zone").textContent = inA && inB ? "Nội thành" : "Ngoại thành";
  $("routeNote").textContent = (inA && inB
    ? "Cả 2 điểm trong vùng nội thành Vinh (Ø10 km) → áp đồng giá."
    : "Có điểm ngoài vùng nội thành → tính theo km.") + (S.estimated ? " Quãng đường đang là ước tính (chưa kết nối được máy chủ chỉ đường)." : "");
  if (map) {
    if (line) map.removeLayer(line);
    line = L.polyline(S.geo || [[S.from.lat, S.from.lng], [S.to.lat, S.to.lng]], { color: "#ff7a1a", weight: 5, opacity: .9, dashArray: S.geo ? null : "8 8" }).addTo(map);
    if (S.step === 1) map.fitBounds(line.getBounds(), { padding: [40, 40] });
  }
}

/* tìm địa chỉ */
for (const w of ["from", "to"]) {
  const inp = $(w + "Q"), ul = $(w + "Sug");
  let h;
  inp.addEventListener("input", () => {
    clearTimeout(h);
    const q = inp.value.trim();
    if (q.length < 3) { ul.innerHTML = ""; return; }
    h = setTimeout(async () => {
      try {
        const r = await fetch(`https://nominatim.openstreetmap.org/search?format=json&limit=6&countrycodes=vn&accept-language=vi&viewbox=105.3,19.3,106.1,18.3&q=${encodeURIComponent(q)}`);
        const list = await r.json();
        ul.innerHTML = list.length ? list.map((x, i) => `<li tabindex="0" data-i="${i}">${esc(x.display_name)}</li>`).join("") : '<li tabindex="-1">Không tìm thấy — hãy chạm trực tiếp lên bản đồ</li>';
        ul.onclick = e => {
          const li = e.target.closest("li[data-i]"); if (!li) return;
          const x = list[+li.dataset.i]; ul.innerHTML = "";
          const pt = { lat: +x.lat, lng: +x.lon };
          setPoint(w, pt, x.display_name.split(", ").slice(0, 4).join(", "));
          if (map) map.setView([pt.lat, pt.lng], 15);
        };
        ul.onkeydown = e => { if (e.key === "Enter") ul.onclick(e); };
      } catch { ul.innerHTML = '<li tabindex="-1">Không tìm được — hãy chạm lên bản đồ</li>'; }
    }, 450);
  });
  inp.addEventListener("blur", () => setTimeout(() => (ul.innerHTML = ""), 250));
}
document.querySelectorAll("[data-pick]").forEach(b => b.addEventListener("click", () => {
  pickTarget = b.dataset.pick;
  $("mapHint").innerHTML = `Chạm bản đồ để đặt <b>${pickTarget === "from" ? "điểm đi" : "điểm đến"}</b>`;
  $("map").scrollIntoView({ behavior: "smooth", block: "center" });
}));
$("myLoc").addEventListener("click", () => {
  if (!navigator.geolocation) return toast("Thiết bị không hỗ trợ định vị");
  navigator.geolocation.getCurrentPosition(
    p => { const pt = { lat: p.coords.latitude, lng: p.coords.longitude }; setPoint("from", pt, null); map && map.setView([pt.lat, pt.lng], 16); },
    () => toast("Không lấy được vị trí — hãy bật định vị hoặc chạm lên bản đồ"), { enableHighAccuracy: true, timeout: 10000 });
});

/* ---------- bước 2: dịch vụ ---------- */
function seg(id, key, cb) {
  $(id).addEventListener("click", e => {
    const b = e.target.closest("button[data-v]"); if (!b) return;
    S[key] = b.dataset.v; save(); renderStep2(); cb && cb(); recalc();
  });
}
seg("svc", "svc"); seg("trucks", "truck"); seg("loadAmt", "loadAmt"); seg("payMode", "payMode", renderPay);

const floorOpts = [1, 2, 3, 4, 5].map(n => `<option value="${n}">Tầng ${n}${n === 1 ? " (mặt đất)" : " — thang bộ"}</option>`).join("") + '<option value="tm">Chung cư có thang máy</option>';
$("fFrom").innerHTML = floorOpts; $("fTo").innerHTML = floorOpts;
for (const id of ["fFrom", "fTo"]) $(id).addEventListener("change", e => { S[id] = e.target.value; save(); recalc(); });
$("loadOn").addEventListener("change", e => { S.loadOn = e.target.checked; save(); renderStep2(); recalc(); });
for (const id of ["khoi", "kg"]) $(id).addEventListener("input", e => { S[id] = e.target.value; save(); advise(); recalc(); });
$("presets").addEventListener("click", e => {
  const b = e.target.closest("button[data-k]"); if (!b) return;
  S.khoi = b.dataset.k; $("khoi").value = S.khoi; save(); advise(true); recalc();
});

function advise(autoPick) {
  const g = P.goiYXe(S.svc === "hang" ? 0 : S.khoi, S.kg);
  const a = $("advice");
  document.querySelectorAll("#trucks button").forEach(b => b.classList.toggle("rec", !!g && b.dataset.v === g.xe));
  if (!g) { a.hidden = true; return; }
  if ((autoPick || !S.truck) && g) { S.truck = g.xe; save(); }
  a.hidden = false;
  const mismatch = S.truck && S.truck !== g.xe;
  a.className = "advice" + (g.nhieuChuyen || mismatch ? " warn" : "");
  a.textContent = `Khuyên dùng ${C.xe[g.xe].ten}. ${g.lyDo}` + (mismatch && S.truck === "1.4" ? " Xe 1,4 tấn có thể phải chở 2 chuyến." : "");
  document.querySelectorAll("#trucks button").forEach(b => b.classList.toggle("on", b.dataset.v === S.truck));
}

/* ảnh đồ */
function addFiles(files) {
  [...files].forEach(f => {
    if (!f.type.startsWith("image/")) return;
    const img = new Image(), url = URL.createObjectURL(f);
    img.onload = () => {
      const k = Math.min(1, 1024 / Math.max(img.width, img.height));
      const c = document.createElement("canvas"); c.width = img.width * k; c.height = img.height * k;
      c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      if (S.photos.length >= 20) return toast("Tối đa 20 ảnh");
      S.photos.push(c.toDataURL("image/jpeg", .7)); save(); renderPhotos();
    };
    img.src = url;
  });
}
for (const id of ["cam", "gal"]) $(id).addEventListener("change", e => { addFiles(e.target.files); e.target.value = ""; });
function renderPhotos() {
  $("photos").innerHTML = S.photos.map((p, i) => `<figure><img src="${p}" alt="Ảnh đồ ${i + 1}"><button type="button" data-del="${i}" aria-label="Xoá ảnh ${i + 1}">×</button></figure>`).join("");
}
$("photos").addEventListener("click", e => { const b = e.target.closest("[data-del]"); if (b) { S.photos.splice(+b.dataset.del, 1); save(); renderPhotos(); } });

/* tháo lắp */
function renderTL() {
  const q = (id, k, n) => `<div class="qty"><em>${k === "thao" ? "Tháo" : k === "lap" ? "Lắp" : "SL"}</em><button type="button" data-tl="${id}" data-k="${k}" data-d="-1" aria-label="Bớt">−</button><b>${n || 0}</b><button type="button" data-tl="${id}" data-k="${k}" data-d="1" aria-label="Thêm">+</button></div>`;
  $("tl").innerHTML = C.thaoLap.map(m => {
    const c = S.tl[m.id] || {};
    const gia = m.thaoLap != null ? `${vnd(m.thaoLap)}/cái (tháo + lắp)` : `Tháo ${vnd(m.thao)} · Lắp ${vnd(m.lap)}`;
    return `<div class="tlr"><div class="n">${esc(m.ten)}<small>${gia}</small></div><div class="qs">${m.thaoLap != null ? q(m.id, "thaoLap", c.thaoLap) : q(m.id, "thao", c.thao) + q(m.id, "lap", c.lap)}</div></div>`;
  }).join("");
}
$("tl").addEventListener("click", e => {
  const b = e.target.closest("[data-tl]"); if (!b) return;
  const c = S.tl[b.dataset.tl] = S.tl[b.dataset.tl] || {};
  c[b.dataset.k] = Math.max(0, Math.min(30, (c[b.dataset.k] || 0) + +b.dataset.d));
  save(); renderTL(); recalc();
});

function renderStep2() {
  document.querySelectorAll("#svc button").forEach(b => b.classList.toggle("on", b.dataset.v === S.svc));
  document.querySelectorAll("#trucks button").forEach(b => b.classList.toggle("on", b.dataset.v === S.truck));
  document.querySelectorAll("#loadAmt button").forEach(b => b.classList.toggle("on", b.dataset.v === S.loadAmt));
  const nha = S.svc === "nha", hang = S.svc === "hang";
  $("photoBox").hidden = !nha; $("tlBox").hidden = !nha;
  $("loadBox").hidden = !(nha || hang);
  $("loadNha").hidden = !(nha && S.loadOn);
  $("loadHang").hidden = !(hang && S.loadOn);
  $("presets").hidden = hang; $("khoiField").hidden = hang;
  $("sizeTitle").textContent = hang ? "Cân nặng hàng hóa" : "Khối lượng đồ (để gợi ý xe)";
  $("loadOn").checked = S.loadOn;
  $("khoi").value = S.khoi; $("kg").value = S.kg;
  $("fFrom").value = S.fFrom; $("fTo").value = S.fTo;
  advise();
}

/* ---------- tính tiền ---------- */
function compute() {
  const lines = [], warn = [];
  let total = 0;
  if (S.km != null && S.truck) {
    const x = P.tienXe(S.truck, S.km, S.from, S.to, C);
    lines.push({ h: "Tiền xe" }, { ten: `${C.xe[S.truck].ten} — ${x.moTa}`, tien: x.tien });
    total += x.tien;
  }
  if (S.truck && S.loadOn && S.svc === "nha") {
    const dau = [S.fFrom, S.fTo].map(f => ({ tang: f === "tm" ? 1 : +f, thangMay: f === "tm" }));
    const b = P.tienBocXepChuyenNha(S.truck, S.loadAmt === "ca" ? "ca" : "nua", dau, C);
    const ten = f => f === "tm" ? "thang máy" : "tầng " + f;
    lines.push({ h: "Bốc xếp 2 đầu" }, { ten: `${S.loadAmt === "ca" ? "Đầy xe" : "Nửa xe"} · ${ten(S.fFrom)} → ${ten(S.fTo)}${S.truck === "2.5" ? " · xe 2,5 tấn ×2" : ""}`, tien: b.tien });
    total += b.tien;
    $("loadNote").textContent = `Mặt đất/thang máy 2 đầu: ${vnd(C.bocXepChuyenNha[S.loadAmt === "ca" ? "caXe" : "nuaXe"].coBan * C.xe[S.truck].heSoBocXep)}; mỗi tầng thang bộ thêm ${vnd(C.bocXepChuyenNha[S.loadAmt === "ca" ? "caXe" : "nuaXe"].moiTang * C.xe[S.truck].heSoBocXep)}. Đang tính thêm ${b.tangThem} tầng.`;
  }
  if (S.loadOn && S.svc === "hang") {
    const b = P.tienBocXepHangHoa(S.kg, C);
    if (b.vuot) { warn.push("Hàng trên 3 tấn: vui lòng gọi hotline để báo giá bốc xếp."); $("loadHang").textContent = "Trên 3 tấn — gọi hotline để báo giá bốc xếp."; }
    else if (b.tien) { lines.push({ h: "Bốc xếp 2 đầu" }, { ten: `Hàng hóa ${String(b.tan).replace(".", ",")} tấn × ${vnd(C.bocXepHangHoa.moiTan)}`, tien: b.tien }); total += b.tien;
      $("loadHang").textContent = `${vnd(C.bocXepHangHoa.moiTan)}/tấn cho cả 2 đầu (làm tròn lên 0,5 tấn, tối thiểu 1 tấn, tối đa 3 tấn).`; }
    else $("loadHang").textContent = "Nhập cân nặng hàng để tính tiền bốc xếp.";
  }
  if (S.svc === "nha") {
    const t = P.tienThaoLap(S.tl, C);
    if (t.dong.length) { lines.push({ h: "Tháo lắp" }, ...t.dong); total += t.tong; }
  }
  return { lines, total, warn };
}
function recalc() {
  const r = compute();
  $("total").textContent = vnd(r.total);
  $("barLabel").textContent = S.step === 4 ? (S.payMode === "coc" ? `Cọc ${C.phanTramCoc}% của ${vnd(r.total)}` : "Thanh toán toàn bộ") : "Tạm tính";
  if (S.step === 4 && S.payMode === "coc") $("total").textContent = vnd(P.tienCoc(r.total, C.phanTramCoc));
  return r;
}

/* ---------- bước 3 ---------- */
const times = []; for (let h = 6; h <= 20; h++) for (const m of ["00", "30"]) if (!(h === 20 && m === "30")) times.push(`${String(h).padStart(2, "0")}:${m}`);
$("time").innerHTML = times.map(t => `<option>${t}</option>`).join("");
const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
$("date").min = today();
const custIds = ["name", "phone", "addrFrom", "addrTo", "date", "time", "memo"];
custIds.forEach(id => $(id).addEventListener("input", e => { S.cust[id] = e.target.value; save(); }));
function fillCust() { custIds.forEach(id => { if (S.cust[id] != null) $(id).value = S.cust[id]; }); if (!S.cust.date) { $("date").value = today(); S.cust.date = today(); } }

/* ---------- bước 4 ---------- */
function billHTML(r) {
  return r.lines.map(l => l.h ? `<div class="h">${esc(l.h)}</div>` : `<div class="l"><span>${esc(l.ten)}</span><span>${vnd(l.tien)}</span></div>`).join("")
    + `<div class="l t"><span>Tổng cộng</span><span>${vnd(r.total)}</span></div>`;
}
function renderPay() {
  const r = recalc();
  document.querySelectorAll("#payMode button").forEach(b => b.classList.toggle("on", b.dataset.v === S.payMode));
  $("payMode").querySelector('[data-v="coc"]').textContent = `Đặt cọc ${C.phanTramCoc}%`;
  $("bill").innerHTML = billHTML(r) + r.warn.map(w => `<div class="l sub"><span>${esc(w)}</span><span></span></div>`).join("");
  const amt = S.payMode === "coc" ? P.tienCoc(r.total, C.phanTramCoc) : r.total;
  const nd = `${S.code} ${S.cust.phone.replace(/\D/g, "")}`;
  const B = C.nganHang;
  if (!B.maNganHang || !B.soTaiKhoan) {
    $("payBox").innerHTML = `<div class="warnbox"><b>Chưa cấu hình tài khoản ngân hàng.</b> Chủ xe mở file <code>config.js</code>, điền mã ngân hàng, số tài khoản và tên chủ tài khoản để hiện mã QR. Số tiền cần chuyển: <b>${vnd(amt)}</b> — nội dung: <b>${esc(nd)}</b>.</div>`;
    return;
  }
  const qr = `https://img.vietqr.io/image/${encodeURIComponent(B.maNganHang)}-${encodeURIComponent(B.soTaiKhoan)}-compact2.png?amount=${amt}&addInfo=${encodeURIComponent(nd)}&accountName=${encodeURIComponent(B.chuTaiKhoan)}`;
  $("payBox").innerHTML = `<img src="${qr}" alt="Mã QR chuyển khoản ${vnd(amt)}">
    <div><p class="note">Mở app ngân hàng bất kỳ → Quét QR. Số tiền và nội dung đã điền sẵn.</p>
    <div class="big">${vnd(amt)}</div>
    <dl><dt>Ngân hàng</dt><dd>${esc(B.maNganHang)}</dd>
    <dt>Số TK</dt><dd>${esc(B.soTaiKhoan)} <button type="button" class="copy" data-copy="${esc(B.soTaiKhoan)}">Chép</button></dd>
    <dt>Chủ TK</dt><dd>${esc(B.chuTaiKhoan)}</dd>
    <dt>Nội dung</dt><dd>${esc(nd)} <button type="button" class="copy" data-copy="${esc(nd)}">Chép</button></dd></dl></div>`;
}
document.addEventListener("click", async e => {
  const b = e.target.closest("[data-copy]"); if (!b) return;
  try { await navigator.clipboard.writeText(b.dataset.copy); toast("Đã chép"); } catch { toast("Không chép được — hãy chép thủ công"); }
});

/* ---------- điều hướng ---------- */
function validate(step) {
  if (step === 1) {
    if (!S.from) return "Chọn điểm đi";
    if (!S.to) return "Chọn điểm đến";
    if (S.km == null) return "Đang đo quãng đường, chờ chút…";
  }
  if (step === 2) {
    if (!S.svc) return "Chọn loại dịch vụ";
    if (S.svc === "nha" && !S.photos.length) return "Chuyển nhà trọn gói cần ít nhất 1 ảnh đồ";
    if (S.svc === "nha" && !(+S.khoi > 0) && !(+S.kg > 0)) return "Nhập số khối hoặc cân nặng để gợi ý xe";
    if (S.svc === "hang" && S.loadOn && !(+S.kg > 0)) return "Nhập cân nặng hàng hóa";
    if (!S.truck) return "Chọn xe";
  }
  if (step === 3) {
    const c = S.cust;
    if (c.name.trim().length < 2) return "Nhập họ tên";
    if (!/^(0|\+?84)(3|5|7|8|9)\d{8}$/.test(c.phone.replace(/[\s.-]/g, ""))) return "Số điện thoại chưa đúng (10 số, VD 0912345678)";
    if (!c.addrFrom.trim() || !c.addrTo.trim()) return "Nhập địa chỉ lấy và giao đồ";
    if (!c.date || c.date < today()) return "Chọn ngày chuyển từ hôm nay trở đi";
    if (!c.time) return "Chọn giờ chuyển";
  }
  if (step === 4 && !$("agree").checked) return "Hãy tick đồng ý điều khoản giá";
  return "";
}

function go(n) {
  S.step = n; save();
  document.querySelectorAll(".step").forEach(el => (el.hidden = +el.dataset.step !== n));
  document.querySelectorAll("#steps li").forEach(li => { li.classList.toggle("on", +li.dataset.s === n); li.classList.toggle("past", +li.dataset.s < n); });
  $("back").hidden = n === 1 || n === 5;
  $("bar").hidden = n === 5;
  $("next").textContent = n === 4 ? "Đã chuyển khoản · Đặt xe" : "Tiếp tục";
  if (n === 2) { renderStep2(); renderTL(); renderPhotos(); }
  if (n === 3) fillCust();
  if (n === 4) { if (!S.code) { const d = new Date(); S.code = "VT" + String(d.getFullYear()).slice(2) + String(d.getMonth() + 1).padStart(2, "0") + String(d.getDate()).padStart(2, "0") + Math.floor(1000 + Math.random() * 9000); save(); } renderPay(); }
  hint(); recalc();
  document.querySelector(".panel").scrollTop = 0;
  if (map) setTimeout(() => map.invalidateSize(), 50);
}
$("next").addEventListener("click", () => {
  const err = validate(S.step);
  const box = S.step === 3 ? $("custErr") : S.step === 4 ? $("payErr") : null;
  if (box) box.textContent = err;
  if (err) return toast(err);
  if (S.step === 4) return submit();
  go(S.step + 1);
});
$("back").addEventListener("click", () => go(Math.max(1, S.step - 1)));
$("steps").addEventListener("click", e => {
  const li = e.target.closest("li"); if (!li) return;
  const n = +li.dataset.s;
  if (n < S.step) go(n);
});

/* ---------- gửi đơn ---------- */
function summary(r) {
  const c = S.cust;
  const dv = { xe: "Thuê xe", nha: "Chuyển nhà trọn gói", hang: "Chở hàng hóa" }[S.svc];
  const amt = S.payMode === "coc" ? P.tienCoc(r.total, C.phanTramCoc) : r.total;
  return [`ĐƠN ${S.code} — ${C.tenDichVu}`,
    `Khách: ${c.name} · ${c.phone}`,
    `Ngày giờ: ${c.date.split("-").reverse().join("/")} lúc ${c.time}`,
    `Lấy đồ: ${c.addrFrom}`, `Giao đồ: ${c.addrTo}`,
    `Quãng đường: ${S.km.toFixed(1).replace(".", ",")} km`,
    `Dịch vụ: ${dv} · ${C.xe[S.truck].ten}` + (S.khoi ? ` · ${S.khoi} khối` : "") + (S.kg ? ` · ${S.kg} kg` : ""),
    ...r.lines.filter(l => !l.h).map(l => `- ${l.ten}: ${vnd(l.tien)}`),
    `TỔNG: ${vnd(r.total)}`,
    `${S.payMode === "coc" ? "Đã cọc" : "Đã trả"}: ${vnd(amt)} (chờ xác nhận)`,
    S.svc === "nha" ? `Ảnh đồ: ${S.photos.length} ảnh` : "",
    c.memo ? `Ghi chú: ${c.memo}` : ""].filter(Boolean).join("\n");
}

async function submit() {
  const r = compute(), text = summary(r);
  const order = { code: S.code, createdAt: new Date().toString(), status: "Chờ xác nhận thanh toán",
    customer: S.cust, from: S.from, to: S.to, km: +S.km.toFixed(2), service: S.svc, truck: S.truck,
    khoi: S.khoi, kg: S.kg, lines: r.lines.filter(l => !l.h), total: r.total, payMode: S.payMode,
    paid: S.payMode === "coc" ? P.tienCoc(r.total, C.phanTramCoc) : r.total, summary: text, photos: S.photos };
  $("next").disabled = true; $("next").textContent = "Đang gửi…";
  let sent = false;
  if (C.googleScriptUrl) {
    try {
      await fetch(C.googleScriptUrl, { method: "POST", mode: "no-cors", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify(order) });
      sent = true;
    } catch {}
  }
  try { const all = JSON.parse(localStorage.getItem(ORDERS) || "[]"); all.unshift({ ...order, photos: [] }); localStorage.setItem(ORDERS, JSON.stringify(all.slice(0, 30))); } catch {}
  $("next").disabled = false;
  $("doneCode").textContent = S.code;
  $("sumText").textContent = text;
  $("doneNote").textContent = sent ? `Đơn và ảnh đồ đã tự động gửi tới chủ xe (${C.emailNhanDon}).`
    : `Bấm "Gửi qua Gmail" (${C.emailNhanDon}) hoặc "Gửi qua Zalo" (${C.zalo}) để gửi đơn, kèm ảnh đồ; hoặc gọi ${C.hotline} để chốt lịch.`;
  $("zaloLink").href = "https://zalo.me/" + C.zalo.replace(/\D/g, "");
  $("mailLink").hidden = sent || !C.emailNhanDon;
  $("mailLink").href = `mailto:${C.emailNhanDon}?subject=${encodeURIComponent("Đặt xe " + S.code + " - " + S.cust.name + " " + S.cust.phone)}&body=${encodeURIComponent(text)}`;
  go(5);
}
$("copySum").addEventListener("click", async () => {
  try { await navigator.clipboard.writeText($("sumText").textContent); toast("Đã chép thông tin đơn"); } catch { toast("Hãy chép đoạn chữ bên dưới"); }
});
$("newOrder").addEventListener("click", () => {
  S = blank(); save(); $("agree").checked = false;
  ["from", "to"].forEach(w => { $(w + "Q").value = ""; drawMarker(w); });
  pickTarget = "from"; route(); go(1);
});

/* ---------- khởi động ---------- */
["from", "to"].forEach(w => { if (S[w]) { $(w + "Q").value = S[w].label; drawMarker(w); } });
if (S.from && !S.to) pickTarget = "to";
if (S.from && S.to) route();
go(S.step);
}
