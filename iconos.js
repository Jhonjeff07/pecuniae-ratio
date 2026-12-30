// Íconos propios de Pecuniae Ratio: trazo 1,6, puntas y uniones redondeadas, retícula de 24.
// Estilo "libro de cuentas": líneas finas, formas sobrias, algún guiño romano (balanza, ánfora, templo, miliario).
const P = {
  // navegación
  hoy: '<circle cx="12" cy="12" r="3.6"/><path d="M12 3.2v2.2M12 18.6v2.2M3.2 12h2.2M18.6 12h2.2M5.8 5.8l1.5 1.5M16.7 16.7l1.5 1.5M5.8 18.2l1.5-1.5M16.7 7.3l1.5-1.5"/>',
  cuentas: '<path d="M3.5 5.6c2.9-1.1 5.8-1 8.5.6 2.7-1.6 5.6-1.7 8.5-.6v12.8c-2.9-1.1-5.8-1-8.5.6-2.7-1.6-5.6-1.7-8.5-.6z"/><path d="M12 6.2v13.2M6.3 9.4c1.3-.3 2.6-.2 3.8.3M6.3 12.6c1.3-.3 2.6-.2 3.8.3M13.9 9.7c1.2-.5 2.5-.6 3.8-.3"/>',
  deudas: '<path d="M12 3.5v16.5M7.5 20h9M4.5 7h15"/><path d="M4.5 7 2.2 13a2.4 2.4 0 0 0 4.6 0zM19.5 7l-2.3 6a2.4 2.4 0 0 0 4.6 0z"/><circle cx="12" cy="3.6" r=".9"/>',
  ahorro: '<path d="M9.2 3h5.6M10.1 3v2.6C7 7.1 5.9 9.6 5.9 12.6c0 3.4 2.3 6.3 6.1 8.4 3.8-2.1 6.1-5 6.1-8.4 0-3-1.1-5.5-4.2-7V3"/><path d="M7.6 7.4c-1.9-.1-2.6 1.7-1.6 2.9M16.4 7.4c1.9-.1 2.6 1.7 1.6 2.9M8.2 12.8h7.6"/>',
  mas: '<circle cx="5.5" cy="12" r="1.25" class="f"/><circle cx="12" cy="12" r="1.25" class="f"/><circle cx="18.5" cy="12" r="1.25" class="f"/>',
  ajustes: '<path d="M4 7.5h8.5M16.5 7.5H20M4 16.5h3.5M11.5 16.5H20"/><circle cx="14.5" cy="7.5" r="2"/><circle cx="9.5" cy="16.5" r="2"/>',
  historial: '<path d="M4.2 12a7.8 7.8 0 1 0 2.3-5.5"/><path d="M4 4.2v3.6h3.6M12 8.2V12l2.8 1.8"/>',
  // dinero
  ingreso: '<path d="M12 3.8v10M8.2 10.2 12 14l3.8-3.8"/><path d="M4 14.8v3.2A2 2 0 0 0 6 20h12a2 2 0 0 0 2-2v-3.2"/>',
  gasto: '<path d="M12 14V4M8.2 7.8 12 4l3.8 3.8"/><path d="M4 14.8v3.2A2 2 0 0 0 6 20h12a2 2 0 0 0 2-2v-3.2"/>',
  moneda: '<circle cx="12" cy="12" r="8.2"/><circle cx="12" cy="12" r="5.2"/>',
  efectivo: '<rect x="3" y="6.2" width="18" height="11.6" rx="1.8"/><circle cx="12" cy="12" r="2.6"/><path d="M6.4 9.4h.01M17.6 14.6h.01"/>',
  tarjeta: '<rect x="3" y="5.8" width="18" height="12.4" rx="1.8"/><path d="M3 9.8h18M6.6 14.8h3.6"/>',
  credito: '<path d="M3.2 9 12 4l8.8 5M5.2 9.6v7.6M9.7 9.6v7.6M14.3 9.6v7.6M18.8 9.6v7.6M3.2 20h17.6"/>',
  prestamo: '<path d="M6.5 7.2h12.3l-3-3M17.5 16.8H5.2l3 3"/>',
  meta: '<path d="M6.2 21V3.8M6.2 4.2h11.2l-2.2 3.6 2.2 3.6H6.2"/>',
  tope: '<path d="M4 16.5a8 8 0 1 1 16 0"/><path d="M12 16.5l3.6-4.6M7 16.5h.01M17 16.5h.01"/>',
  grafica: '<path d="M4 3.8V20h16.2M8.2 16.2v-3.6M12.2 16.2V8.4M16.2 16.2v-6"/>',
  repetir: '<path d="M16.8 3.4 20 6.6l-3.2 3.2M4 11V9.4a2.8 2.8 0 0 1 2.8-2.8H20M7.2 20.6 4 17.4l3.2-3.2M20 13v1.6a2.8 2.8 0 0 1-2.8 2.8H4"/>',
  calendario: '<rect x="3.8" y="5" width="16.4" height="15" rx="1.8"/><path d="M3.8 9.8h16.4M8.2 3v4M15.8 3v4M7.6 13.4h.01M12 13.4h.01M16.4 13.4h.01M7.6 16.8h.01M12 16.8h.01"/>',
  alerta: '<path d="M12 4 21 19.6H3z"/><path d="M12 10.2v4M12 17v.2"/>',
  candado: '<rect x="5" y="10.8" width="14" height="9.4" rx="1.8"/><path d="M8.2 10.8V8a3.8 3.8 0 0 1 7.6 0v2.8M12 14.6v2"/>',
  calculadora: '<rect x="5.5" y="3" width="13" height="18" rx="2.5"/><rect x="8" y="5.6" width="8" height="3.6" rx="1"/><path d="M8.6 12.6h.01M12 12.6h.01M15.4 12.6h.01M8.6 15.8h.01M12 15.8h.01M15.4 15.8h.01M8.6 18.6h.01M12 18.6h.01M15.4 18.6h.01"/>',
  personas: '<circle cx="9" cy="8" r="3.2"/><path d="M3.5 19.5c.6-3.3 2.8-5 5.5-5s4.9 1.7 5.5 5"/><circle cx="16.5" cy="9" r="2.6"/><path d="M15.6 14.6c2.6-.3 4.4 1.3 4.9 4.4"/>',
  factura: '<path d="M6 3h12v18l-2-1.3-2 1.3-2-1.3-2 1.3-2-1.3L6 21z"/><path d="M9 8h6M9 11.5h6M9 15h3.5"/>',
  escanear: '<path d="M4 8V5.5A1.5 1.5 0 0 1 5.5 4H8M16 4h2.5A1.5 1.5 0 0 1 20 5.5V8M20 16v2.5a1.5 1.5 0 0 1-1.5 1.5H16M8 20H5.5A1.5 1.5 0 0 1 4 18.5V16"/><path d="M4 12h16"/>',
  microfono: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.6 11a6.4 6.4 0 0 0 12.8 0M12 17.4V21M9 21h6"/>',
  guia: '<circle cx="12" cy="12" r="8.2"/><path d="M15.2 8.8 13 13l-4.2 2.2L11 11z"/>',
  ayuda: '<circle cx="12" cy="12" r="8.2"/><path d="M9.8 9.6a2.3 2.3 0 1 1 3.3 2.1c-.6.3-1.1.8-1.1 1.5v.4M12 16.4v.2"/>',
  sol: '<circle cx="12" cy="12" r="3.6"/><path d="M12 3.2v2.2M12 18.6v2.2M3.2 12h2.2M18.6 12h2.2M5.8 5.8l1.5 1.5M16.7 16.7l1.5 1.5M5.8 18.2l1.5-1.5M16.7 7.3l1.5-1.5"/>',
  luna: '<path d="M19 14.6A7.6 7.6 0 0 1 9.4 5a7.6 7.6 0 1 0 9.6 9.6z"/>',
  paleta: '<path d="M12 3.2a8.8 8.8 0 1 0 0 17.6c1 0 1.6-.7 1.6-1.5 0-1.1-1-1.4-1-2.4s.8-1.8 2-1.8h2.4a4 4 0 0 0 4-4c0-4.4-4-7.9-9-7.9z"/><circle cx="7.6" cy="11.2" r="1" class="f"/><circle cx="10.2" cy="7.2" r="1" class="f"/><circle cx="15" cy="7.6" r="1" class="f"/>',
  // acciones
  cerrar: '<path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/>',
  check: '<path d="M5 12.6 9.4 17 19 7.4"/>',
  sumar: '<path d="M12 5v14M5 12h14"/>',
  abajo: '<path d="M6.5 9.5 12 15l5.5-5.5"/>',
  derecha: '<path d="M9.5 6.5 15 12l-5.5 5.5"/>',
  izquierda: '<path d="M14.5 6.5 9 12l5.5 5.5"/>',
  deshacer: '<path d="M9 14.2 4 9.2l5-5"/><path d="M4 9.2h10a5.8 5.8 0 0 1 0 11.6h-3"/>',
  borrar: '<path d="M4 7h16M9.2 7V4.2h5.6V7M6.2 7l.9 12.6a1.4 1.4 0 0 0 1.4 1.4h7a1.4 1.4 0 0 0 1.4-1.4L17.8 7M10 11v6M14 11v6"/>',
  editar: '<path d="M4 20l4.2-1L19 8.2 15.8 5 5 15.8z"/><path d="M13.8 7l3.2 3.2"/>',
  instalar: '<rect x="6.8" y="2.6" width="10.4" height="18.8" rx="2"/><path d="M12 7v7.2M9 11.4l3 3 3-3M10.8 18.4h2.4"/>',
  copia: '<path d="M4 8.2h16v10.6a1.2 1.2 0 0 1-1.2 1.2H5.2A1.2 1.2 0 0 1 4 18.8zM3 4h18v4.2H3zM10 12h4"/>',
  restaurar: '<path d="M12 15.8V6.6M8.2 10.4 12 6.6l3.8 3.8M4 16.6v2.2A1.2 1.2 0 0 0 5.2 20h13.6a1.2 1.2 0 0 0 1.2-1.2v-2.2"/>',
  privacidad: '<path d="M12 3.2 19 6v5.2c0 4.8-3.3 8.3-7 9.8-3.7-1.5-7-5-7-9.8V6z"/><path d="m9 12 2.2 2.2L15.2 10"/>',
  novedades: '<path d="M12 3.2l1.8 6.1 6 1.7-6 1.8-1.8 6-1.8-6-6-1.8 6-1.7z"/><path d="M18.6 3.6v2.6M17.3 4.9h2.6"/>',
  salir: '<path d="M14 4h3.8A2.2 2.2 0 0 1 20 6.2v11.6a2.2 2.2 0 0 1-2.2 2.2H14M10 16l-4-4 4-4M6 12h10"/>',
  tabla: '<rect x="3.8" y="3.8" width="16.4" height="16.4" rx="1.8"/><path d="M3.8 9.6h16.4M3.8 14.6h16.4M9.6 3.8v16.4"/>',
  usuario: '<circle cx="12" cy="8.4" r="3.6"/><path d="M5 20c1-3.6 3.8-5.2 7-5.2s6 1.6 7 5.2"/>',
  lista: '<path d="M8.6 6.2H20M8.6 12H20M8.6 17.8H20M4.4 6.2h.01M4.4 12h.01M4.4 17.8h.01"/>',
  nube: '<path d="M7.2 18.2a4.2 4.2 0 0 1-.6-8.4A6 6 0 0 1 18 9.4a4.4 4.4 0 0 1-.8 8.8z"/>',
  desliza: '<path d="M8 9.5 4.5 12 8 14.5M4.5 12h9M15 6.5c2.8 0 4.5 2.4 4.5 5.5s-1.7 5.5-4.5 5.5"/>',
  // categorías de gasto
  comida: '<path d="M3.8 12.2h16.4a8.2 8.2 0 0 1-16.4 0z"/><path d="M8.4 8.6c0-1.2 1-1.6 1-3M12 8.6c0-1.2 1-1.6 1-3M15.6 8.6c0-1.2 1-1.6 1-3"/>',
  mercado: '<path d="M3 10.2h18l-2.1 9.2H5.1zM8 10.2l3-6M16 10.2l-3-6M9.2 13.8v2.4M14.8 13.8v2.4"/>',
  transporte: '<path d="M4.6 16.2h14.8v-4.4l-2.2-5H6.8l-2.2 5zM4.6 11.8h14.8"/><circle cx="8" cy="16.6" r="1.6"/><circle cx="16" cy="16.6" r="1.6"/>',
  vivienda: '<path d="M3.2 11 12 4l8.8 7M5.8 9.4V20h12.4V9.4M10 20v-5h4v5"/>',
  servicios: '<path d="M9 17.2h6M10 20.2h4M12 3.2a6 6 0 0 0-3.6 10.8c.4.3.6.8.6 1.3v.9h6v-.9c0-.5.2-1 .6-1.3A6 6 0 0 0 12 3.2z"/>',
  educacion: '<path d="M5 4.2h11a3 3 0 0 1 3 3V20H8a3 3 0 0 1-3-3z"/><path d="M5 17a3 3 0 0 1 3-3h11"/>',
  salud: '<path d="M10 4h4v6h6v4h-6v6h-4v-6H4v-4h6z"/>',
  personal: '<path d="M8.2 4 4 7.2l2 4 2.2-1.1V20h7.6V10.1l2.2 1.1 2-4L15.8 4c-.6 1.5-2 2.5-3.8 2.5S8.8 5.5 8.2 4z"/>',
  ocio: '<path d="M5 5h14v6.2a7 7 0 0 1-14 0z"/><path d="M8.4 9.4h1.8M13.8 9.4h1.8M9 13.4c1.7 1.5 4.3 1.5 6 0"/>',
  hogar: '<path d="M3.4 13.6c3.6 2.4 11.6 2.4 14.4 0l2.8-3.4h-3.4c-1-2-3-3.2-5.2-3.2s-4.2 1.2-5.2 3.2H3.4z"/><path d="M19.4 7c0-1.6 1.2-2 1.2-3.6M7 18.8h9"/>',
  familia: '<circle cx="9" cy="8" r="3"/><circle cx="17" cy="9.4" r="2.3"/><path d="M3 20c.8-3.3 3.2-5 6-5s5.2 1.7 6 5M15.2 15.2c2.6-.3 5 1.2 5.8 4.2"/>',
  suscripcion: '<path d="M16.8 3.4 20 6.6l-3.2 3.2M4 11V9.4a2.8 2.8 0 0 1 2.8-2.8H20M7.2 20.6 4 17.4l3.2-3.2M20 13v1.6a2.8 2.8 0 0 1-2.8 2.8H4"/>',
  otros: '<circle cx="7.2" cy="7.2" r="1.5" class="f"/><circle cx="16.8" cy="7.2" r="1.5" class="f"/><circle cx="7.2" cy="16.8" r="1.5" class="f"/><circle cx="16.8" cy="16.8" r="1.5" class="f"/>',
  // gastos hormiga
  hormiga: '<circle cx="6.4" cy="13" r="2.4"/><ellipse cx="12" cy="13.2" rx="2.6" ry="2"/><circle cx="17.6" cy="11.8" r="2.6"/><path d="M10.4 15l-2 4M12.6 15.2l.6 4.2M14 14.6l2.6 3.8M18.6 9.4l1.2-3.4 2-.6M17 9.2l-.6-3.4"/>',
  reloj: '<circle cx="12" cy="12" r="8.2"/><path d="M12 7.4V12l3.2 2"/>',
  tinto: '<path d="M5 9h11v4.8a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5z"/><path d="M16 10.2h1.4a2.4 2.4 0 0 1 0 4.8H16M8.4 3.4c0 1.4 1 1.4 1 2.8M12 3.4c0 1.4 1 1.4 1 2.8"/>',
  gaseosa: '<path d="M6.2 7.2h11.6L16.4 20H7.6zM12 7.2l1.8-4h3"/>',
  snack: '<circle cx="12" cy="12" r="3.8"/><path d="M8.6 10.2 4 7.4v9.2l4.6-2.8M15.4 10.2 20 7.4v9.2l-4.6-2.8"/>',
  domicilio: '<path d="M5 8.2h14l-1.1 11.6H6.1zM9 8.2a3 3 0 0 1 6 0"/>',
  apps: '<rect x="7" y="3" width="10" height="18" rx="2"/><path d="M10.8 18h2.4"/>',
  pasaje: '<path d="M4 7h16v3a2 2 0 0 0 0 4v3H4v-3a2 2 0 0 0 0-4z"/><path d="M14 7.5v1.5M14 11.2v1.6M14 15v1.5"/>',
  cigarrillo: '<path d="M3 14h13.6v3H3zM18.6 14v3M20.8 14v3M17.4 11c0-2 2-2 2-4M20.4 11c0-1.8 1.2-2.4.9-4"/>',
  antojo: '<path d="M8 10.6a4 4 0 1 1 8 0z"/><path d="M8 10.6l4 10.2 4-10.2"/>',
  // ingresos
  trabajo: '<rect x="3" y="7" width="18" height="12.4" rx="1.8"/><path d="M9 7V5h6v2M3 12.2h18M11 12.2v1.6h2v-1.6"/>',
  venta: '<path d="M3.4 11.6V4h7.6L20.6 13.6 13.2 21z"/><circle cx="7.6" cy="8.2" r="1.3"/>',
  regalo: '<rect x="4" y="9" width="16" height="11" rx="1"/><path d="M3.2 9h17.6M12 9v11M12 9c-2-3.8-6-3.8-5-1 .4 1 3 1 5 1zM12 9c2-3.8 6-3.8 5-1-.4 1-3 1-5 1z"/>',
  reembolso: '<path d="M9 14.2 4 9.2l5-5"/><path d="M4 9.2h10a5.8 5.8 0 0 1 0 11.6h-3"/>',
  ahorroIc: '<path d="M9.2 3h5.6M10.1 3v2.6C7 7.1 5.9 9.6 5.9 12.6c0 3.4 2.3 6.3 6.1 8.4 3.8-2.1 6.1-5 6.1-8.4 0-3-1.1-5.5-4.2-7V3"/>',
  persona: '<circle cx="12" cy="8.4" r="3.6"/><path d="M5 20c1-3.6 3.8-5.2 7-5.2s6 1.6 7 5.2"/>',
};

export const ICONOS = Object.keys(P);
let puesto = false;
export function ponerSprite() {
  if (puesto || document.getElementById("pr-iconos")) { puesto = true; return; }
  const s = Object.entries(P).map(([k, v]) => `<symbol id="i-${k}" viewBox="0 0 24 24">${v.replace(/class="f"/g, 'fill="currentColor" stroke="none"')}</symbol>`).join("");
  document.body.insertAdjacentHTML("afterbegin", `<svg id="pr-iconos" width="0" height="0" style="position:absolute" aria-hidden="true">${s}</svg>`);
  puesto = true;
}
// ic("tarjeta") → <svg class="ic">… ; ic("check","ic-l")
export const ic = (n, cls = "") => `<svg class="ic ${cls}" aria-hidden="true" focusable="false"><use href="#i-${P[n] ? n : "otros"}"/></svg>`;

// Categorías → ícono
export const IC_CAT = {
  Vivienda: "vivienda", Servicios: "servicios", Mercado: "mercado", Transporte: "transporte", "Educación": "educacion", Salud: "salud", Personal: "personal",
  Ocio: "ocio", Suscripciones: "suscripcion", Hogar: "hogar", Familia: "familia", Otros: "otros", Comida: "comida",
  "Tinto o café": "tinto", "Gaseosa o jugo": "gaseosa", "Snack o dulce": "snack", Domicilio: "domicilio", "Apps y suscripciones": "apps",
  "Transporte corto": "pasaje", Cigarrillos: "cigarrillo", Antojo: "antojo", Otro: "otros",
  "Trabajo extra": "trabajo", Venta: "venta", Regalo: "regalo", Reembolso: "reembolso", "Gastos hormiga": "hormiga",
};
export const icCat = (cat, cls = "") => ic(IC_CAT[cat] || "otros", cls);
