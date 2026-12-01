export const THRESHOLD = 30;

export function uid() {
  return Math.random().toString(36).slice(2, 10);
}

export function pad(n) {
  return String(n).padStart(2, "0");
}

export function ymNow() {
  const d = new Date();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
}

export function addMonths(ym, k) {
  const [y, m] = ym.split("-").map(Number);
  const d = new Date(y, m - 1 + k, 1);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
}

export function monthLabel(ym) {
  const [y, m] = ym.split("-");
  return `Tháng ${Number(m)}/${y}`;
}

export function norm(s) {
  return String(s || "")
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase();
}

const nf = new Intl.NumberFormat("vi-VN", { maximumFractionDigits: 0 });
export const money = (n) => nf.format(Math.round(Number(n) || 0));

export function parseAmount(s) {
  if (typeof s === "number") return Math.round(s);
  let t = String(s ?? "").trim().replace(/đ|vnd/gi, "").replace(/\s/g, "");
  if (!t) return 0;
  const neg = t.startsWith("-") || t.startsWith("(") || t.startsWith("−");
  t = t.replace(/[()−-]/g, "");
  const dot = t.lastIndexOf(".");
  const comma = t.lastIndexOf(",");
  if (dot >= 0 && comma >= 0) {
    if (comma > dot) t = t.replace(/\./g, "").replace(",", ".");
    else t = t.replace(/,/g, "");
  } else if (dot >= 0) {
    const parts = t.split(".");
    if (parts.length > 2 || (parts[1] && parts[1].length === 3)) t = t.replace(/\./g, "");
  } else if (comma >= 0) {
    const parts = t.split(",");
    if (parts.length > 2 || (parts[1] && parts[1].length === 3)) t = t.replace(/,/g, "");
    else t = t.replace(",", ".");
  }
  const n = Math.round(Number(t));
  if (!Number.isFinite(n)) return 0;
  return neg ? -n : n;
}

export function blankCatalog() {
  const groups = [
    { id: "thu", name: "Thu" },
    { id: "nuoi", name: "Nuôi chúng" },
    { id: "coso", name: "Cơ sở" },
    { id: "dien", name: "Điện và liên lạc" },
    { id: "vien", name: "Việc của viện" },
  ];
  const chi = (groupId, id, name, kw) => ({ id, groupId, name, kind: "chi", hidden: false, kw });
  const cats = [
    { id: "cung_duong", groupId: "thu", name: "Cúng dường", kind: "thu", hidden: false, kw: ["cung duong"] },
    chi("nuoi", "vat_thuc", "Vật thực", ["vat thuc", "thuc pham", "gao", "rau", "di cho", "winmart"]),
    chi("nuoi", "thue_nau", "Thuê nấu", ["thue nau", "cong nau", "tien nau"]),
    chi("nuoi", "gas", "Chất đốt (gas)", ["gas", "binh ga", "chat dot"]),
    chi("nuoi", "thuoc_men", "Thuốc men, khám bệnh", ["thuoc", "nha thuoc", "kham benh", "benh vien"]),
    chi("nuoi", "y_phuc", "Y phục và đồ dùng trong liêu", ["y ao", "ao trang", "muong man", "xa phong"]),
    chi("coso", "cham_soc", "Chăm sóc cây cảnh, hệ thống điện nước", ["cay canh", "cat co", "phan bon"]),
    chi("coso", "bd_dien", "Bảo dưỡng định kỳ hệ thống điện", ["bao duong dien", "sua dien", "tu dien"]),
    chi("coso", "bd_nuoc", "Bảo dưỡng định kỳ hệ thống nước", ["bao duong nuoc", "may bom", "bon nuoc"]),
    chi("coso", "bd_dieu_hoa", "Bảo dưỡng điều hòa, quạt", ["dieu hoa", "may lanh", "quat"]),
    chi("coso", "bd_am_thanh", "Bảo dưỡng hệ thống âm thanh", ["am thanh", "loa", "micro"]),
    chi("coso", "bd_nha", "Bảo dưỡng định kỳ nhà cửa, cốc liêu", ["coc lieu", "sua nha", "mai ngoi"]),
    chi("coso", "sua_dot_xuat", "Sửa chữa đột xuất", ["sua gap", "su co", "mua bao"]),
    chi("dien", "tien_dien", "Tiền điện", ["tien dien", "evn", "dien luc"]),
    chi("dien", "internet", "Internet", ["internet", "vnpt", "fpt", "wifi"]),
    chi("vien", "ngoai_giao", "Ngoại giao", ["ngoai giao", "tiep khach", "qua tang"]),
    chi("vien", "di_lai", "Đi lại", ["xang", "di lai", "grab", "taxi", "ve xe"]),
    chi("vien", "le_ngay_trai", "Lễ, ngày trai", ["ngay trai", "huong", "nhang", "hoa", "kathina", "vu lan"]),
    chi("vien", "cung_duong_di", "Cúng dường đi", ["tuy hy", "trai tang", "cung duong di"]),
    chi("vien", "khac", "Loại khác", []),
  ];
  return { groups, cats };
}

const BASE = {
  cung_duong: 100000000,
  vat_thuc: 22000000,
  thue_nau: 8000000,
  gas: 2000000,
  thuoc_men: 1000000,
  y_phuc: 800000,
  cham_soc: 3000000,
  bd_dien: 1000000,
  bd_nuoc: 600000,
  bd_dieu_hoa: 500000,
  bd_am_thanh: 300000,
  bd_nha: 2000000,
  sua_dot_xuat: 0,
  tien_dien: 6000000,
  internet: 500000,
  ngoai_giao: 2000000,
  di_lai: 1500000,
  le_ngay_trai: 1500000,
  cung_duong_di: 5000000,
  khac: 500000,
};

export function exampleState(endYm) {
  const { groups, cats } = blankCatalog();
  const months = {};
  for (let i = 3; i >= 0; i--) {
    const ym = addMonths(endYm, -i);
    const row = { ...BASE };
    if (ym === endYm) {
      row.cung_duong = 105000000;
      row.vat_thuc = 32000000;
      row.thuoc_men = 4000000;
      row.sua_dot_xuat = 12000000;
      row.le_ngay_trai = 8000000;
      row.tien_dien = 6500000;
    }
    months[ym] = row;
  }
  return { v: 1, example: true, groups, cats, months, details: {} };
}

export function emptyState() {
  const { groups, cats } = blankCatalog();
  return { v: 1, example: false, groups, cats, months: {}, details: {} };
}

export function amountOf(state, ym, id) {
  return Number((state.months[ym] || {})[id]) || 0;
}

export function totals(state, ym) {
  const row = state.months[ym] || {};
  let thu = 0;
  let chi = 0;
  for (const c of state.cats) {
    const n = Number(row[c.id]) || 0;
    if (c.kind === "thu") thu += n;
    else chi += n;
  }
  return { thu, chi, net: thu - chi };
}

export function sideWord(net) {
  if (net > 0) return "Dương";
  if (net < 0) return "Âm";
  return "Hòa";
}

export function anomalies(state, ym) {
  const keys = [1, 2, 3].map((i) => addMonths(ym, -i));
  const prev = keys.map((k) => state.months[k]);
  const enough = prev.every(Boolean);
  const rows = [];
  for (const c of state.cats) {
    if (c.kind !== "chi") continue;
    const cur = amountOf(state, ym, c.id);
    if (c.hidden && cur === 0) continue;
    const group = state.groups.find((g) => g.id === c.groupId);
    const base = { id: c.id, name: c.name, group: group ? group.name : "", cur };
    if (!enough) {
      rows.push({ ...base, avg: null, pct: null, flag: false, note: "Chưa đủ 3 tháng trước" });
      continue;
    }
    const avg = prev.reduce((s, m) => s + (Number(m[c.id]) || 0), 0) / 3;
    if (avg === 0 && cur === 0) continue;
    if (avg === 0 && cur > 0) {
      rows.push({ ...base, avg, pct: null, flag: true, note: "Mới phát sinh" });
      continue;
    }
    const pct = ((cur - avg) / Math.abs(avg)) * 100;
    const flag = Math.abs(pct) >= THRESHOLD;
    rows.push({
      ...base,
      avg,
      pct,
      flag,
      note: pct > 0 ? `Cao hơn ${Math.round(pct)}%` : `Thấp hơn ${Math.round(-pct)}%`,
    });
  }
  return { enough, rows, flags: rows.filter((r) => r.flag) };
}

export function parseCsv(text) {
  const src = String(text || "").replace(/^\uFEFF/, "").replace(/\r\n/g, "\n").replace(/\r/g, "\n").trim();
  if (!src) return { headers: [], rows: [] };
  const first = src.split("\n")[0];
  const delim = first.includes(";") ? ";" : first.includes("\t") ? "\t" : ",";
  const rows = [];
  let row = [];
  let cell = "";
  let q = false;
  for (let i = 0; i < src.length; i++) {
    const ch = src[i];
    if (q) {
      if (ch === '"') {
        if (src[i + 1] === '"') { cell += '"'; i++; }
        else q = false;
      } else cell += ch;
    } else if (ch === '"') q = true;
    else if (ch === delim) { row.push(cell.trim()); cell = ""; }
    else if (ch === "\n") { row.push(cell.trim()); rows.push(row); row = []; cell = ""; }
    else cell += ch;
  }
  row.push(cell.trim());
  if (row.some((c) => c)) rows.push(row);
  const headers = rows.shift() || [];
  return { headers, rows: rows.filter((r) => r.some((c) => c)) };
}

function col(headers, names) {
  const h = headers.map(norm);
  for (const n of names) {
    const i = h.findIndex((x) => x === n || x.includes(n));
    if (i >= 0) return i;
  }
  return -1;
}

export function parseDate(s) {
  const t = String(s || "").trim();
  let m = t.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (m) return `${m[1]}-${pad(m[2])}-${pad(m[3])}`;
  m = t.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})/);
  if (m) return `${m[3]}-${pad(m[2])}-${pad(m[1])}`;
  return "";
}

export function readDonations(text) {
  const { headers, rows } = parseCsv(text);
  const iDate = col(headers, ["ngay", "date"]);
  const iName = col(headers, ["phat tu", "nguoi", "ten", "ho ten"]);
  const iAmt = col(headers, ["so tien", "thanh tien", "amount", "tien"]);
  const iNote = col(headers, ["ghi chu", "noi dung", "dien giai"]);
  if (iAmt < 0) throw new Error("Không thấy cột số tiền. Cần cột Ngày, Phật tử, Số tiền.");
  return rows.map((r) => ({
    date: iDate >= 0 ? parseDate(r[iDate]) : "",
    name: iName >= 0 ? r[iName] || "" : "",
    amount: Math.abs(parseAmount(r[iAmt])),
    note: iNote >= 0 ? r[iNote] || "" : "",
  })).filter((r) => r.amount > 0);
}

const SKIP = ["rut tien", "rut tien mat", "chuyen quy", "nop tien mat"];

export function suggestCat(desc, cats) {
  const n = ` ${norm(desc)} `;
  for (const c of cats) {
    if (c.hidden) continue;
    for (const k of c.kw || []) {
      if (k && n.includes(` ${k} `)) return c.id;
    }
  }
  return "";
}

export function readStatement(text, cats) {
  const { headers, rows } = parseCsv(text);
  const iDate = col(headers, ["ngay", "date"]);
  const iDesc = col(headers, ["dien giai", "noi dung", "mo ta", "description"]);
  const iNo = col(headers, ["ghi no", "no", "tien ra", "debit"]);
  const iCo = col(headers, ["ghi co", "co", "tien vao", "credit"]);
  const iAmt = col(headers, ["so tien", "thanh tien", "amount"]);
  if (iNo < 0 && iCo < 0 && iAmt < 0) throw new Error("Không thấy cột tiền. Cần Ghi nợ và Ghi có, hoặc Số tiền.");
  return rows.map((r) => {
    const desc = iDesc >= 0 ? r[iDesc] || "" : "";
    let debit = iNo >= 0 ? Math.abs(parseAmount(r[iNo])) : 0;
    let credit = iCo >= 0 ? Math.abs(parseAmount(r[iCo])) : 0;
    if (!debit && !credit && iAmt >= 0) {
      const n = parseAmount(r[iAmt]);
      if (n < 0) debit = -n;
      else credit = n;
    }
    const nd = norm(desc);
    const skip = SKIP.some((k) => nd.includes(k));
    const kind = credit > 0 && debit === 0 ? "thu" : "chi";
    const amount = kind === "thu" ? credit : debit;
    const pool = cats.filter((c) => c.kind === kind);
    return {
      date: iDate >= 0 ? parseDate(r[iDate]) : "",
      desc,
      amount,
      kind,
      skip,
      catId: skip ? "" : (suggestCat(desc, pool) || (kind === "thu" ? "cung_duong" : "khac")),
    };
  }).filter((r) => r.amount > 0);
}
