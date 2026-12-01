import {
  THRESHOLD, uid, addMonths, monthLabel, money, parseAmount, exampleState, emptyState,
  totals, sideWord, anomalies, amountOf, readDonations, readStatement,
} from "./logic.js";

const KEY = "so-quy-tvtl-v1";
let state = load();
let ym = state.example ? Object.keys(state.months).sort().at(-1) : ymNowSafe();
let tab = "thang";
let draft = null;

function ymNowSafe() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}
function load() {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || "null");
    if (raw && raw.v === 1 && Array.isArray(raw.cats)) return raw;
  } catch (e) { console.warn(e); }
  return exampleState(ymNowSafe());
}
function save() {
  localStorage.setItem(KEY, JSON.stringify(state));
}
function esc(s) {
  return String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}
const $ = (s) => document.querySelector(s);

function visibleCats(groupId) {
  return state.cats.filter((c) => c.groupId === groupId && !c.hidden);
}

function paint() {
  const root = $("#app");
  const t = totals(state, ym);
  const word = sideWord(t.net);
  const cls = t.net > 0 ? "duong" : t.net < 0 ? "am" : "hoa";
  root.innerHTML = `
    ${state.example ? `<div class="banner"><span>Số trên sổ là ví dụ, để xem dương, âm và mục lệch. Xóa trước khi ghi số thật.</span><button class="btn" id="xoa-vi-du">Xóa số ví dụ</button></div>` : ""}
    <div class="month">
      <button class="btn" id="thang-tru" type="button">Tháng trước</button>
      <input id="thang" type="month" value="${ym}" aria-label="Chọn tháng">
      <button class="btn" id="thang-cong" type="button">Tháng sau</button>
    </div>
    <div class="hero">
      <div class="word">${monthLabel(ym)}</div>
      <div class="net ${cls}" id="hero-word">${word}</div>
      <div class="net ${cls}" id="hero-net">${t.net > 0 ? "+" : t.net < 0 ? "−" : ""}${money(Math.abs(t.net))} đ</div>
      <div class="split" id="hero-split">Thu ${money(t.thu)} đ · Chi ${money(t.chi)} đ</div>
    </div>
    <div class="tabs">
      ${[["thang", "Sổ tháng"], ["bien", "Biến động"], ["tep", "Nhập tệp"], ["muc", "Đầu mục"]].map(([id, label]) => `<button type="button" data-tab="${id}" class="${tab === id ? "on" : ""}">${label}</button>`).join("")}
    </div>
    <div id="pane">${pane()}</div>`;
  bind();
}

function pane() {
  if (tab === "thang") return paneThang();
  if (tab === "bien") return paneBien();
  if (tab === "tep") return paneTep();
  return paneMuc();
}

function paneThang() {
  const blocks = state.groups.map((g) => {
    const cats = visibleCats(g.id);
    if (!cats.length) return "";
    return `<h2 class="nhom">${esc(g.name)}</h2>` + cats.map((c) => `
      <label class="dong"><span>${esc(c.name)}</span>
        <input class="so" data-amt="${c.id}" inputmode="numeric" value="${money(amountOf(state, ym, c.id))}" aria-label="${esc(c.name)}">
      </label>`).join("");
  }).join("");
  const lines = (state.details[ym] || []);
  const list = lines.length ? `<p class="note">${lines.length} dòng chứng từ trong tháng này.</p><div class="preview"><table class="bang"><thead><tr><th>Ngày</th><th>Nội dung</th><th class="num">Số tiền</th></tr></thead><tbody>
    ${lines.slice(0, 30).map((l) => `<tr><td>${esc(l.date || "")}</td><td>${esc(l.name || l.desc || "")}</td><td class="num">${money(l.amount)}</td></tr>`).join("")}
    </tbody></table></div>` : "";
  return `${blocks}
    <div class="row"><button class="btn solid" id="xuat-pdf" type="button">Xuất báo cáo PDF</button>
      <button class="btn" id="sao-luu" type="button">Tải bản sao lưu</button>
      <label class="btn" for="khoi-phuc">Khôi phục sao lưu</label>
      <input id="khoi-phuc" type="file" accept=".json,application/json" hidden>
    </div>${list}`;
}

function paneBien() {
  const a = anomalies(state, ym);
  if (!a.enough) return `<p class="note">Cần đủ 3 tháng liền trước ${monthLabel(ym)} thì mới so được. Hãy nhập thêm các tháng trước.</p>`;
  if (!a.flags.length) return `<p class="note">Không có mục chi lệch từ ${THRESHOLD}% so với trung bình 3 tháng liền trước.</p>`;
  return `<p class="note">So với trung bình 3 tháng liền trước. Lệch từ ${THRESHOLD}% thì đưa vào bảng.</p>
    <div class="preview"><table class="bang"><thead><tr><th>Mục</th><th>Nhóm</th><th class="num">Tháng này</th><th class="num">TB 3 tháng</th><th class="num">Lệch</th></tr></thead><tbody>
    ${a.flags.map((r) => `<tr class="lech"><td>${esc(r.name)}</td><td>${esc(r.group)}</td><td class="num">${money(r.cur)}</td><td class="num">${money(r.avg)}</td><td class="num">${esc(r.note)}</td></tr>`).join("")}
    </tbody></table></div>
    <div class="row"><button class="btn solid" id="xuat-pdf" type="button">Xuất báo cáo PDF</button></div>`;
}

function paneTep() {
  const don = draft && draft.kind === "cung" ? draftTable(draft.rows.map((r) => [r.date, r.name, money(r.amount), r.note]), ["Ngày", "Phật tử", "Số tiền", "Ghi chú"]) : "";
  const sao = draft && draft.kind === "sao" ? statementTable(draft.rows) : "";
  return `<h2 class="nhom">Danh sách cúng dường</h2>
    <p class="note">Tệp CSV, cột Ngày, Phật tử, Số tiền. Excel: Tệp → Lưu thành CSV. Tệp mẫu nằm trong thư mục mau.</p>
    <div class="row"><input id="file-cung" type="file" accept=".csv,text/csv,.txt" aria-label="Tệp danh sách cúng dường"></div>
    ${don}
    <h2 class="nhom">Sao kê ngân hàng</h2>
    <p class="note">Tệp CSV, cột Ngày, Diễn giải, Ghi nợ, Ghi có. Dòng rút tiền mặt được bỏ qua, không tính là chi.</p>
    <div class="row"><input id="file-sao" type="file" accept=".csv,text/csv,.txt" aria-label="Tệp sao kê ngân hàng"></div>
    ${sao}
    <p class="note" id="tep-loi"></p>`;
}

function draftTable(rows, heads) {
  const sum = draft.rows.reduce((s, r) => s + r.amount, 0);
  return `<p class="note">${rows.length} dòng · tổng ${money(sum)} đ. Ghi đè số cúng dường của ${monthLabel(ym)}.</p>
    <div class="preview"><table class="bang"><thead><tr>${heads.map((h) => `<th>${h}</th>`).join("")}</tr></thead><tbody>
    ${rows.map((r) => `<tr>${r.map((c) => `<td>${esc(c)}</td>`).join("")}</tr>`).join("")}
    </tbody></table></div>
    <div class="row"><button class="btn solid" id="ghi-cung" type="button">Ghi vào sổ</button></div>`;
}

function statementTable(rows) {
  const opts = (kind, selected) => state.cats.filter((c) => c.kind === kind && !c.hidden).map((c) => `<option value="${c.id}" ${c.id === selected ? "selected" : ""}>${esc(c.name)}</option>`).join("");
  const kept = rows.filter((r) => !r.skip);
  return `<p class="note">${kept.length} dòng đưa vào sổ, ${rows.length - kept.length} dòng rút tiền bỏ qua. Chọn mục rồi ghi. Số được cộng vào tháng ${monthLabel(ym)}, không xóa số đang có của mục khác.</p>
    <div class="preview"><table class="bang"><thead><tr><th>Ngày</th><th>Diễn giải</th><th class="num">Số tiền</th><th>Mục</th></tr></thead><tbody>
    ${rows.map((r, i) => `<tr class="${r.skip ? "an" : ""}"><td>${esc(r.date)}</td><td>${esc(r.desc)}</td><td class="num">${money(r.amount)}</td><td>${r.skip ? "Bỏ qua" : `<select class="chon" data-cat="${i}">${opts(r.kind, r.catId)}</select>`}</td></tr>`).join("")}
    </tbody></table></div>
    <div class="row"><button class="btn solid" id="ghi-sao" type="button">Ghi vào sổ</button></div>`;
}

function paneMuc() {
  return state.groups.map((g) => `
    <div class="muc-row mot"><input class="field" data-nhom="${g.id}" value="${esc(g.name)}" aria-label="Tên nhóm"></div>
    ${state.cats.filter((c) => c.groupId === g.id).map((c) => `
      <div class="muc-row">
        <input class="field" data-ten="${c.id}" value="${esc(c.name)}" aria-label="Tên mục">
        <button class="btn" type="button" data-an="${c.id}">${c.hidden ? "Hiện" : "Ẩn"}</button>
      </div>`).join("")}
    <div class="row"><button class="btn" type="button" data-them="${g.id}">Thêm mục</button></div>
  `).join("") + `<div class="row"><button class="btn" id="them-nhom" type="button">Thêm nhóm chi</button></div>
    <p class="note">Ẩn một mục thì số các tháng trước vẫn giữ. Nhóm Thu dùng cho khoản vào. Nhóm khác là khoản ra.</p>`;
}

function setAmount(id, n) {
  if (!state.months[ym]) state.months[ym] = {};
  state.months[ym][id] = Math.max(0, n);
  save();
  const t = totals(state, ym);
  const word = sideWord(t.net);
  const cls = t.net > 0 ? "duong" : t.net < 0 ? "am" : "hoa";
  const w = $("#hero-word");
  const net = $("#hero-net");
  w.textContent = word;
  net.textContent = `${t.net > 0 ? "+" : t.net < 0 ? "−" : ""}${money(Math.abs(t.net))} đ`;
  $("#hero-split").textContent = `Thu ${money(t.thu)} đ · Chi ${money(t.chi)} đ`;
  w.className = `net ${cls}`;
  net.className = `net ${cls}`;
}

function bind() {
  document.querySelectorAll("[data-tab]").forEach((b) => b.onclick = () => { tab = b.dataset.tab; draft = null; paint(); });
  $("#thang-tru").onclick = () => { ym = addMonths(ym, -1); paint(); };
  $("#thang-cong").onclick = () => { ym = addMonths(ym, 1); paint(); };
  $("#thang").onchange = (e) => { ym = e.target.value || ym; paint(); };
  document.querySelectorAll("[data-amt]").forEach((input) => {
    input.addEventListener("focus", () => { input.value = String(amountOf(state, ym, input.dataset.amt) || ""); });
    input.addEventListener("input", () => setAmount(input.dataset.amt, parseAmount(input.value)));
    input.addEventListener("blur", () => { input.value = money(amountOf(state, ym, input.dataset.amt)); });
  });
  const pdf = $("#xuat-pdf");
  if (pdf) pdf.onclick = () => exportPdf().catch((e) => alert(e.message));
  const sao = $("#sao-luu");
  if (sao) sao.onclick = backup;
  const khoi = $("#khoi-phuc");
  if (khoi) khoi.onchange = () => restore(khoi.files[0]);
  const xoa = $("#xoa-vi-du");
  if (xoa) xoa.onclick = () => {
    if (!confirm("Xóa toàn bộ số ví dụ trên máy này?")) return;
    state = emptyState();
    save();
    paint();
  };
  const fc = $("#file-cung");
  if (fc) fc.onchange = async () => {
    try {
      draft = { kind: "cung", rows: readDonations(await fc.files[0].text()) };
      if (!draft.rows.length) throw new Error("Tệp không có dòng tiền.");
      paint();
    } catch (e) { draft = null; alert(e.message); }
  };
  const fs = $("#file-sao");
  if (fs) fs.onchange = async () => {
    try {
      draft = { kind: "sao", rows: readStatement(await fs.files[0].text(), state.cats) };
      if (!draft.rows.length) throw new Error("Tệp không có dòng tiền.");
      paint();
    } catch (e) { draft = null; alert(e.message); }
  };
  const gc = $("#ghi-cung");
  if (gc) gc.onclick = () => {
    const sum = draft.rows.reduce((s, r) => s + r.amount, 0);
    if (!confirm(`Ghi cúng dường ${monthLabel(ym)} thành ${money(sum)} đ? Số đang có của mục này sẽ bị thay.`)) return;
    if (!state.months[ym]) state.months[ym] = {};
    state.months[ym].cung_duong = sum;
    state.details[ym] = draft.rows.map((r) => ({ ...r }));
    draft = null;
    save();
    tab = "thang";
    paint();
  };
  document.querySelectorAll("[data-cat]").forEach((sel) => sel.onchange = () => { draft.rows[Number(sel.dataset.cat)].catId = sel.value; });
  const gs = $("#ghi-sao");
  if (gs) gs.onclick = () => {
    const rows = draft.rows.filter((r) => !r.skip);
    if (!rows.length) return alert("Không có dòng để ghi.");
    if (!confirm(`Cộng ${rows.length} dòng vào ${monthLabel(ym)}?`)) return;
    if (!state.months[ym]) state.months[ym] = {};
    for (const r of rows) state.months[ym][r.catId] = (Number(state.months[ym][r.catId]) || 0) + r.amount;
    state.details[ym] = (state.details[ym] || []).concat(rows.map((r) => ({ date: r.date, desc: r.desc, amount: r.amount })));
    draft = null;
    save();
    tab = "thang";
    paint();
  };
  document.querySelectorAll("[data-nhom]").forEach((input) => input.onchange = () => {
    const g = state.groups.find((x) => x.id === input.dataset.nhom);
    const name = input.value.trim();
    if (!name) { input.value = g.name; return; }
    g.name = name;
    save();
  });
  document.querySelectorAll("[data-ten]").forEach((input) => input.onchange = () => {
    const c = state.cats.find((x) => x.id === input.dataset.ten);
    const name = input.value.trim();
    if (!name) { input.value = c.name; return; }
    c.name = name;
    save();
  });
  document.querySelectorAll("[data-an]").forEach((b) => b.onclick = () => {
    const c = state.cats.find((x) => x.id === b.dataset.an);
    if (!c.hidden && !confirm(`Ẩn "${c.name}"? Số cũ vẫn giữ.`)) return;
    c.hidden = !c.hidden;
    save();
    paint();
  });
  document.querySelectorAll("[data-them]").forEach((b) => b.onclick = () => {
    const name = (prompt("Tên mục mới:") || "").trim();
    if (!name) return;
    const g = state.groups.find((x) => x.id === b.dataset.them);
    const kind = g.id === "thu" ? "thu" : "chi";
    state.cats.push({ id: "c_" + uid(), groupId: g.id, name, kind, hidden: false, kw: [] });
    save();
    paint();
  });
  const tn = $("#them-nhom");
  if (tn) tn.onclick = () => {
    const name = (prompt("Tên nhóm chi mới:") || "").trim();
    if (!name) return;
    state.groups.push({ id: "g_" + uid(), name });
    save();
    paint();
  };
}

function backup() {
  const blob = new Blob([JSON.stringify(state)], { type: "application/json" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `So quy TVTL ${ym}.json`;
  a.click();
  URL.revokeObjectURL(a.href);
}

async function restore(file) {
  if (!file) return;
  try {
    const data = JSON.parse(await file.text());
    if (data.v !== 1 || !Array.isArray(data.cats)) throw new Error("Tệp không phải sổ quỹ TVTL.");
    if (!confirm("Khôi phục sổ từ tệp này? Số đang có trên máy sẽ bị thay.")) return;
    state = data;
    ym = Object.keys(state.months).sort().at(-1) || ymNowSafe();
    save();
    paint();
  } catch (e) { alert(e.message); }
}

async function fontB64(url) {
  const buf = await fetch(url).then((r) => { if (!r.ok) throw new Error("Không tải được font"); return r.arrayBuffer(); });
  const bytes = new Uint8Array(buf);
  let s = "";
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s);
}

async function exportPdf() {
  const { jsPDF } = window.jspdf;
  const doc = new jsPDF({ unit: "pt", format: "a4" });
  const regular = await fontB64("fonts/EBGaramond-Regular.ttf");
  const bold = await fontB64("fonts/EBGaramond-Bold.ttf");
  doc.addFileToVFS("EBGaramond-Regular.ttf", regular);
  doc.addFont("EBGaramond-Regular.ttf", "EB", "normal");
  doc.addFileToVFS("EBGaramond-Bold.ttf", bold);
  doc.addFont("EBGaramond-Bold.ttf", "EB", "bold");
  const t = totals(state, ym);
  const a = anomalies(state, ym);
  let y = 56;
  const pageH = 800;
  const left = 48;
  const right = 547;
  const line = (text, size, weight, x) => {
    if (y > pageH) { doc.addPage(); y = 56; }
    doc.setFont("EB", weight || "normal");
    doc.setFontSize(size);
    doc.text(String(text), x == null ? left : x, y);
  };
  const row = (label, value, weight) => {
    line(label, 12, weight || "normal");
    doc.text(value, right, y, { align: "right" });
    y += 18;
  };
  line("Sổ quỹ TVTL", 22, "bold");
  y += 26;
  line(`Báo cáo thu chi · ${monthLabel(ym)}`, 14, "normal");
  y += 22;
  if (state.example) { line("Số liệu ví dụ", 12, "normal"); y += 18; }
  line("Thu", 14, "bold");
  y += 20;
  for (const c of state.cats.filter((c) => c.kind === "thu" && (!c.hidden || amountOf(state, ym, c.id)))) row(c.name, money(amountOf(state, ym, c.id)) + " đ");
  row("Tổng thu", money(t.thu) + " đ", "bold");
  y += 8;
  line("Chi", 14, "bold");
  y += 20;
  for (const g of state.groups) {
    if (g.id === "thu") continue;
    const cats = state.cats.filter((c) => c.groupId === g.id && (!c.hidden || amountOf(state, ym, c.id)));
    if (!cats.length) continue;
    line(g.name, 13, "bold");
    y += 18;
    for (const c of cats) row("   " + c.name, money(amountOf(state, ym, c.id)) + " đ");
  }
  row("Tổng chi", money(t.chi) + " đ", "bold");
  y += 8;
  row(`Cân đối: ${sideWord(t.net)}`, (t.net > 0 ? "+" : t.net < 0 ? "−" : "") + money(Math.abs(t.net)) + " đ", "bold");
  y += 8;
  line("Biến động bất thường", 14, "bold");
  y += 20;
  if (!a.enough) { line("Chưa đủ 3 tháng liền trước để so.", 12, "normal"); y += 18; }
  else if (!a.flags.length) { line(`Không có mục lệch từ ${THRESHOLD}%.`, 12, "normal"); y += 18; }
  else {
    line("Mục", 11, "bold");
    doc.text("Tháng này", 360, y, { align: "right" });
    doc.text("TB 3 tháng", 460, y, { align: "right" });
    doc.text("Lệch", right, y, { align: "right" });
    y += 16;
    for (const r of a.flags) {
      line(r.name, 11, "normal");
      doc.setFontSize(11);
      doc.text(money(r.cur), 360, y, { align: "right" });
      doc.text(r.avg == null ? "—" : money(r.avg), 460, y, { align: "right" });
      doc.text(r.note, right, y, { align: "right" });
      y += 16;
    }
  }
  doc.save(`So quy TVTL ${ym}.pdf`);
}

paint();
