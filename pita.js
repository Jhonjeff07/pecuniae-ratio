// Pita, la calculadora: cuentas puras (sin pantalla) para que se puedan probar solas.
export const mvDeEa = ea => Math.pow(1 + ea / 100, 1 / 12) - 1;
export function cuotaFija(valor, n, tasaMes) {
  if (!(valor > 0) || !(n >= 1)) return null;
  const i = Math.max(0, tasaMes);
  const c = i === 0 ? valor / n : valor * i / (1 - Math.pow(1 + i, -n));
  return { cuota: c, total: c * n, intereses: c * n - valor };
}
// ¿Me alcanza? precio contra lo que puedes gastar hoy y lo libre que queda en el mes
export function meAlcanza(precio, { hoy, queda, dias }) {
  if (!(precio > 0)) return null;
  if (precio <= Math.max(0, hoy)) return { nivel: "ok", resto: hoy - precio };
  if (precio <= Math.max(0, queda)) {
    const porDia = dias > 1 ? (queda - precio) / (dias - 1) : 0;
    return { nivel: "ajusta", porDia, resto: queda - precio };
  }
  return { nivel: "no", falta: precio - Math.max(0, queda) };
}
export function dividir(total, personas, propinaPct = 0) {
  if (!(total > 0) || !(personas >= 1)) return null;
  const conPropina = total * (1 + Math.max(0, propinaPct) / 100);
  const cada = conPropina / personas;
  return { conPropina, cada, cadaRedondo: Math.ceil(cada / 100) * 100 };
}
export function planAhorro(meta, { meses, porMes, tengo = 0 }) {
  const falta = Math.max(0, meta - tengo);
  if (!(meta > 0)) return null;
  if (meses >= 1) return { porMes: falta / meses, meses };
  if (porMes > 0) return { porMes, meses: Math.ceil(falta / porMes) };
  return null;
}
// Calculadora: + − × ÷ % y paréntesis, sin eval
export function calcular(expr) {
  // En pesos el punto separa miles (2.500) y la coma es decimal (2,5)
  const t = String(expr).replace(/\s/g, "").replace(/×|x/gi, "*").replace(/÷/g, "/").replace(/−/g, "-").replace(/\.(?=\d{3}(\D|$))/g, "").replace(/,/g, ".");
  if (!t || /[^0-9.+\-*/%()]/.test(t)) return null;
  let i = 0;
  const num = () => { const m = /^\d+(\.\d+)?/.exec(t.slice(i)); if (!m) throw 0; i += m[0].length; let v = +m[0]; if (t[i] === "%") { i++; v /= 100; } return v; };
  const factor = () => { if (t[i] === "-") { i++; return -factor(); } if (t[i] === "(") { i++; const v = suma(); if (t[i] !== ")") throw 0; i++; return v; } return num(); };
  const prod = () => { let v = factor(); while (t[i] === "*" || t[i] === "/") { const o = t[i++]; const w = factor(); if (o === "/" && w === 0) throw 0; v = o === "*" ? v * w : v / w; } return v; };
  const suma = () => { let v = prod(); while (t[i] === "+" || t[i] === "-") { const o = t[i++]; const w = prod(); v = o === "+" ? v + w : v - w; } return v; };
  try { const v = suma(); if (i !== t.length || !isFinite(v)) return null; return Math.round(v * 100) / 100; } catch (_) { return null; }
}
