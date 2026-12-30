// Lee el PDF de un crédito (resumen y plan de pagos: Sistecrédito, Addi, bancos, almacenes)
// y saca lo que la app necesita para crearlo. Todo pasa en el celular: el PDF no se sube a ningún lado.
// pdf.js (Apache 2.0) va dentro de la app, en lib/pdfjs, y solo se carga cuando lees un PDF.

let pdfjs = null;
export async function textoPDF(buf) {
  if (!pdfjs) {
    pdfjs = await import("./lib/pdfjs/pdf.min.mjs");
    pdfjs.GlobalWorkerOptions.workerSrc = new URL("./lib/pdfjs/pdf.worker.min.mjs", import.meta.url).href;
  }
  let doc;
  try { doc = await pdfjs.getDocument({ data: new Uint8Array(buf), isEvalSupported: false }).promise; }
  catch (e) {
    if (e && e.name === "PasswordException") throw new Error("ese PDF tiene clave. Ábrelo, guárdalo sin clave y vuelve a intentarlo");
    throw new Error("no pude abrir ese PDF");
  }
  let out = "";
  for (let p = 1; p <= Math.min(doc.numPages, 12); p++) {
    const tc = await (await doc.getPage(p)).getTextContent();
    let y0 = null, linea = "";
    for (const it of tc.items) {
      const y = Math.round(it.transform[5]);
      if (y0 !== null && Math.abs(y - y0) > 2) { out += linea.trim() + "\n"; linea = ""; }
      if (it.str) linea += (linea && !linea.endsWith(" ") ? " " : "") + it.str;
      y0 = y;
    }
    out += linea.trim() + "\n";
  }
  return out;
}

const MES = { ene: 1, feb: 2, mar: 3, abr: 4, may: 5, jun: 6, jul: 7, ago: 8, sep: 9, set: 9, oct: 10, nov: 11, dic: 12,
  enero: 1, febrero: 2, marzo: 3, abril: 4, mayo: 5, junio: 6, julio: 7, agosto: 8, septiembre: 9, setiembre: 9, octubre: 10, noviembre: 11, diciembre: 12 };
const pad = n => String(n).padStart(2, "0");
const sinTilde = s => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
// "$ 142.404" → 142404 · "2,13" → 2.13 · "1.236.611,50" → 1236611.5
export function numero(s) {
  let t = String(s).replace(/[^\d.,-]/g, "");
  if (/,\d{1,2}$/.test(t)) t = t.replace(/\./g, "").replace(",", ".");
  else t = t.replace(/[.,](?=\d{3}(\D|$))/g, "").replace(",", ".");
  const n = parseFloat(t); return isFinite(n) ? n : NaN;
}
const FECHA = "(\\d{1,2})\\s*[\\/\\-.]\\s*([a-zA-Záéíóú]{3,}\\.?|\\d{1,2})\\s*[\\/\\-.]\\s*(\\d{4})";
function fecha(d, m, a) {
  const k = sinTilde(m).replace(".", ""), mm = /^\d+$/.test(k) ? +k : (MES[k] || MES[k.slice(0, 3)]);
  if (!mm || +d < 1 || +d > 31) return "";
  return `${a}-${pad(mm)}-${pad(+d)}`;
}
function fechaEn(txt) {
  let m = txt.match(new RegExp(FECHA)); if (m) return fecha(m[1], m[2], m[3]);
  m = txt.match(/(\d{1,2})\s+de\s+([a-záéíóú]+)\s+(?:de|del)\s+(\d{4})/i); if (m) return fecha(m[1], m[2], m[3]);
  return "";
}
const DINERO = /\$\s?-?\d[\d.,]*|\b\d{1,3}(?:\.\d{3})+(?:,\d{1,2})?\b/g;
const ENTIDADES = ["Sistecrédito", "Addi", "Bancolombia", "Davivienda", "BBVA", "Banco de Bogotá", "Banco de Occidente", "Banco Popular", "Banco AV Villas", "Banco Caja Social",
  "Banco Agrario", "Banco Falabella", "Banco Pichincha", "Banco Finandina", "Banco W", "Bancamía", "Colpatria", "Scotiabank", "Itaú", "Nequi", "Daviplata", "Nu", "Lulo Bank",
  "Tuya", "Credifamilia", "Brilla", "Crediservir", "Rapicredit", "Finesa", "Coltefinanciera", "Juriscoop", "Confiar", "Cotrafa", "Mercado Pago", "Sumas y Soluciones", "Movii", "Ualá"];

// Devuelve {credito, detalle} o null si el texto no parece un crédito.
export function reconocerCredito(texto) {
  const T = texto.replace(/\r/g, ""), L = T.split("\n").map(s => s.trim()).filter(Boolean), t = sinTilde(T);
  // Plan de pagos: filas que empiezan por el número de cuota y una fecha
  const filaRe = new RegExp("^(\\d{1,3})\\s+" + FECHA + "\\s+(.+)$");
  let cab = null; const filas = [];
  for (const l of L) {
    if (!cab && /cuota/i.test(l) && /total|valor\s*cuota/i.test(l)) cab = sinTilde(l);
    const m = l.match(filaRe); if (!m) continue;
    const montos = (m[5].match(DINERO) || []).map(numero).filter(n => isFinite(n));
    if (montos.length < 1) continue;
    filas.push({ n: +m[1], fecha: fecha(m[2], m[3], m[4]), montos, total: montos[montos.length - 1] });
  }
  const cuotasPlan = filas.filter(f => f.n >= 1 && f.total > 0);
  // Tasas
  let tasa = "", tipoTasa = "EA";
  const mv = T.match(/tasa\s+(?:equivalente\s+)?mensual[^%\d]{0,60}?(\d{1,2}[.,]\d{1,4})\s*%/i) || T.match(/(\d{1,2}[.,]\d{1,4})\s*%\s*(?:m\.?\s?v\.?|mes\s*vencido|mensual)/i)
    || (cab && cab.match(/interes\w*\s*\((\d{1,2}[.,]\d{1,4})\s*%\)/));
  if (mv) { tasa = numero(mv[1]); tipoTasa = "MV"; }
  else {
    const eas = [...T.matchAll(/(\d{1,3}[.,]\d{1,4})\s*%\s*e\.?\s?a\.?/gi)].filter(x => !/m[aá]xim|usura|mora/i.test(T.slice(Math.max(0, x.index - 70), x.index)));
    if (eas.length) { tasa = numero(eas[0][1]); tipoTasa = "EA"; }
  }
  // Valor del crédito
  const val = T.match(/(?:valor\s+(?:capital|del\s+cr[eé]dito|financiado|del\s+pr[eé]stamo|desembolsado|aprobado|total\s+financiado)|monto\s+(?:del\s+cr[eé]dito|financiado|aprobado|desembolsado|prestado)|capital\s+prestado)\s*:?\s*\n?\s*(\$?\s?\d[\d.,]*)/i);
  let valor = val ? numero(val[1]) : NaN;
  if (!(valor > 0) && cuotasPlan.length && cuotasPlan[0].montos.length >= 3) valor = Math.round(cuotasPlan.reduce((s, f) => s + f.montos[0], 0));
  // Cuotas
  const nq = T.match(/(\d{1,3})\s*cuotas/i) || T.match(/plazo\s*:?\s*\n?\s*(\d{1,3})\s*(?:meses|cuotas)?/i);
  const cuotas = nq ? +nq[1] : cuotasPlan.length;
  // Cuota mensual y cargos que van dentro de ella (aval, seguro, IVA, comisión)
  const totales = cuotasPlan.map(f => Math.round(f.total)), moda = totales.sort((a, b) => totales.filter(v => v === b).length - totales.filter(v => v === a).length)[0];
  let cuota = moda || 0;
  if (!cuota) { const c = T.match(/valor\s+(?:de\s+la\s+)?cuota[^\d$]{0,30}(\$?\s?\d[\d.,]*)/i); if (c) cuota = numero(c[1]); }
  let otros = 0;
  if (cuotasPlan.length && cuotasPlan[0].montos.length >= 4 && cab && /aval|seguro|iva|comisi|fga|fianza|administr/.test(cab)) {
    const f = cuotasPlan[0]; otros = Math.round(f.total - f.montos[0] - f.montos[1]); if (otros < 0) otros = 0;
  }
  const primerPago = (cuotasPlan[0] && cuotasPlan[0].fecha) || (() => { const m = T.match(/(?:primer[ao]?\s+(?:pago|cuota)|fecha\s+de\s+pago)[^\n]{0,20}\n?([^\n]{0,40})/i); return m ? fechaEn(m[1]) : ""; })();
  if (!(valor > 0) || !(cuotas > 0 || cuota > 0) || !primerPago) return null;
  // Quién presta y dónde compraste
  const entidad = ENTIDADES.find(e => t.includes(sinTilde(e).toLowerCase())) || "";
  const iAlm = L.findIndex(l => /^almac[eé]n:?$/i.test(l)); const almacen = iAlm >= 0 && L[iAlm + 1] ? L[iAlm + 1] : ((T.match(/almac[eé]n\s*:\s*([^\n]+)/i) || [])[1] || "");
  const fc = T.match(/fecha\s+de\s+(?:compra|desembolso|apertura|otorgamiento)\s*:?\s*\n?\s*([^\n]{6,30})/i), fechaCompra = fc ? fechaEn(fc[1]) : "";
  const nombre = entidad && almacen ? `${entidad} (${titulo(almacen)})` : (entidad || titulo(almacen) || "Crédito del PDF");
  const totalPagar = cuotasPlan.reduce((s, f) => s + f.total, 0) || (cuota * cuotas);
  return {
    credito: { nombre, tipo: almacen ? "Compra a cuotas en almacén" : "Libre inversión", valor: Math.round(valor), cuotas: cuotas || "", tasa, tipoTasa, sistema: "fija",
      primerPago, cuotaReal: Math.round(cuota), seguro: 0, otros, segIncl: true, planExtra: 0, diaPago: +primerPago.slice(8, 10) },
    detalle: { entidad, almacen: titulo(almacen), fechaCompra, filas: cuotasPlan.length, totalPagar: Math.round(totalPagar), costo: Math.round(totalPagar - valor), ultima: (cuotasPlan[cuotasPlan.length - 1] || {}).fecha || "" }
  };
}
const titulo = s => String(s || "").trim().toLowerCase().replace(/(^|\s)(\p{L})/gu, (m, a, b) => a + b.toUpperCase()).replace(/\s(De|Del|Y)\s/g, w => w.toLowerCase()).replace(/^./, c => c.toUpperCase());

// Dibuja la primera página de un PDF en un lienzo (para buscar el código QR de una factura electrónica)
export async function paginaPDF(buf, escala = 2.2) {
  if (!pdfjs) { await textoPDF(buf.slice ? buf.slice(0) : buf).catch(() => {}); }
  const doc = await pdfjs.getDocument({ data: new Uint8Array(buf), isEvalSupported: false }).promise;
  const pg = await doc.getPage(1), vp = pg.getViewport({ scale: escala });
  const c = document.createElement("canvas"); c.width = Math.round(vp.width); c.height = Math.round(vp.height);
  await pg.render({ canvasContext: c.getContext("2d"), viewport: vp }).promise;
  return c;
}
