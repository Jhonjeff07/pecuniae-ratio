// Plan para salir de deudas.
// Cada mes pagas el mínimo de todas; lo de más (tu extra, los abonos que ya planeabas y el mínimo
// de las deudas que vas cerrando) va a una sola deuda, en el orden de la estrategia:
//   avalancha: primero la de tasa más alta (pagas menos intereses)
//   bola: primero la de menor saldo (cierras deudas más rápido)
export function simularPlan(deudas, extra, estrategia, M0, horiz = 360) {
  const ds = deudas.filter(d => d.b0 > 0.5).map(d => ({ ...d, b: d.b0, im: Math.pow(1 + (+d.ea || 0), 1 / 12) - 1, fin: null, intereses: 0 }));
  const orden = estrategia === "bola" ? (a, b) => a.b0 - b.b0 || b.ea - a.ea : (a, b) => b.ea - a.ea || a.b0 - b.b0;
  const prio = ds.slice().sort(orden);
  const serie = [ds.reduce((s, d) => s + d.b, 0)];
  let intereses = 0, fin = ds.length ? null : M0, primero = null;
  for (let t = 1; t <= horiz && fin === null; t++) {
    const X = M0 + t; let pool = +extra || 0;
    for (const d of ds) {
      let cuota = Math.max(0, d.minOf(X)) + (+d.plan || 0);
      if (d.b <= 0.5) { pool += cuota; continue; }
      const int = d.b * d.im; d.b += int; d.intereses += int; intereses += int;
      if (d.baseB && d.baseB(X - 1) <= 0.5) cuota = Math.max(cuota, d.b); // el banco ya la daba por pagada: se paga lo que quede
      const pago = Math.min(d.b, cuota); d.b -= pago; pool += cuota - pago;
    }
    for (const d of prio) { if (pool <= 0.5) break; if (d.b <= 0.5) continue; const p = Math.min(d.b, pool); d.b -= p; pool -= p; }
    for (const d of ds) if (d.b <= 0.5 && d.fin === null) { d.b = 0; d.fin = X; if (primero === null) primero = { n: d.n, X }; }
    const total = ds.reduce((s, d) => s + d.b, 0); serie.push(total);
    if (total <= 0.5) fin = X;
  }
  return { serie, fin, intereses, primero, orden: prio.map(d => ({ id: d.id, n: d.n, ea: d.ea, b0: d.b0, fin: d.fin })) };
}
