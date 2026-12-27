// Ilustraciones propias para los estados vacíos. Mismo trazo que los íconos, objetos del mundo romano.
// Usan currentColor (tinta atenuada) y la clase .acento para el detalle en el color metálico.
const I = {
  // Tablilla de cera con estilete: aún no hay movimientos
  tablilla: `<rect x="22" y="14" width="64" height="52" rx="3"/><rect x="29" y="21" width="50" height="38" rx="1.5"/>
    <path d="M36 32h22M36 40h30M36 48h16" class="acento"/><path d="M92 18 74 62" stroke-width="2.4"/><path d="M92 18l2.6-4.4" class="acento" stroke-width="2.4"/>`,
  // Miliario (columna que marca la distancia): metas
  miliario: `<path d="M38 70h36M42 70V30c0-8 6-14 14-14s14 6 14 14v40"/><path d="M48 34h16M48 42h16" class="acento"/>
    <path d="M52 52h8M50 60h12"/><path d="M14 70c10-2 16-8 22-8M98 70c-8-1-14-5-20-6" stroke-dasharray="2 4"/>`,
  // Ánfora: ahorros
  anfora: `<path d="M48 12h16M50 12v8c-10 6-14 16-14 28 0 12 8 22 20 26 12-4 20-14 20-26 0-12-4-22-14-28v-8"/>
    <path d="M44 24c-8-1-10 8-4 12M68 24c8-1 10 8 4 12"/><path d="M40 48h32" class="acento"/><path d="M52 74l4 4 4-4"/>`,
  // Balanza en equilibrio: sin deudas
  balanza: `<path d="M56 16v52M44 70h24M26 28c20-5 40-5 60 0"/><circle cx="56" cy="16" r="2.5" class="acento-f"/>
    <path d="M28 29l-8 18M28 29l8 18M84 29l-8 18M84 29l8 18"/><path d="M17 47c4 7 18 7 22 0zM73 47c4 7 18 7 22 0z" class="acento"/>`,
  // Corona de laurel: todo pagado
  laurel: `<path d="M56 72c-18-2-30-16-30-34 0-6 1-11 4-16M56 72c18-2 30-16 30-34 0-6-1-11-4-16"/>
    <path d="M30 26c-6 2-8 8-6 12 5-1 8-6 6-12zM27 40c-6 1-9 6-8 11 5 0 9-5 8-11zM31 54c-5 2-6 7-4 11 4-1 7-6 4-11zM42 64c-4 3-4 8-1 11 4-2 5-7 1-11z
      M82 26c6 2 8 8 6 12-5-1-8-6-6-12zM85 40c6 1 9 6 8 11-5 0-9-5-8-11zM81 54c5 2 6 7 4 11-4-1-7-6-4-11zM70 64c4 3 4 8 1 11-4-2-5-7-1-11z" class="acento"/>
    <path d="M50 76l6-4 6 4"/>`,
  // Rollo de pergamino: cuentas, historial
  rollo: `<path d="M30 20h48a6 6 0 0 1 0 12H30M30 20a6 6 0 0 0 0 12v32a6 6 0 0 0 12 0V32"/><path d="M42 64h40a6 6 0 0 0 0-12H78V32"/>
    <path d="M50 40h20M50 47h14" class="acento"/>`,
};
export const ilus = (n, txt = "") => `<svg class="ilus" viewBox="0 0 112 84" aria-hidden="true" focusable="false"><g fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${I[n] || I.tablilla}</g></svg>`;
// Estado vacío: ilustración + una frase + (opcional) un botón que invita a actuar
export const vacio = (n, frase, boton = "") => `<div class="vacio">${ilus(n)}<p>${frase}</p>${boton}</div>`;
