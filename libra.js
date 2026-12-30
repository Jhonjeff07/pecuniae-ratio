// Libra: la mascota y guía de Pecuniae Ratio (el diseño que eligió Jhonatan en Canva).
// Una balanza viva: cuerpo redondo dorado, brazo curvo con perilla, dos platillos, piernas cortas y una chispa.
// Sus colores son fijos (es la mascota), así se ve igual en todas las paletas.
// Ánimos: feliz, pensando (inclina la balanza), alerta (ojos grandes), fiesta (ojos felices y salto).
const ORO = "#D6AA48", ORO_O = "#CFA445", OJO = "#1E1A12", MEJ = "#D9805C";
export function libra(tam = 40, animo = "feliz", cls = "") {
  const ojos = animo === "fiesta"
    ? `<path d="M24.6 31.6q1.9-2.4 3.8 0M35.6 31.6q1.9-2.4 3.8 0" fill="none" stroke="${OJO}" stroke-width="1.9" stroke-linecap="round"/>`
    : `<g class="l-ojos"><circle cx="26.5" cy="31.2" r="${animo === "alerta" ? 2.3 : 1.85}" fill="${OJO}"/><circle cx="37.5" cy="31.2" r="${animo === "alerta" ? 2.3 : 1.85}" fill="${OJO}"/><circle cx="27.1" cy="30.5" r=".55" fill="#fff" opacity=".8"/><circle cx="38.1" cy="30.5" r=".55" fill="#fff" opacity=".8"/></g>`;
  const boca = animo === "alerta" ? `<ellipse cx="32" cy="37.4" rx="1.6" ry="1.9" fill="${OJO}"/>`
    : animo === "pensando" ? `<path d="M29.6 37.2q2.4.9 4.8-.4" fill="none" stroke="${OJO}" stroke-width="1.7" stroke-linecap="round"/>`
    : animo === "fiesta" ? `<path d="M28.6 35.6q3.4 4.4 6.8 0z" fill="${OJO}"/>`
    : `<path d="M29.2 35.9q2.8 2.8 5.6 0" fill="none" stroke="${OJO}" stroke-width="1.7" stroke-linecap="round"/>`;
  return `<svg class="libra ${cls} l-${animo}" width="${tam}" height="${tam}" viewBox="0 0 64 64" aria-hidden="true" focusable="false">
    <g class="l-cuerpo">
      <g class="l-brazo">
        <path d="M9 17.5Q32 10.6 55 17.5" fill="none" stroke="${ORO}" stroke-width="2.6" stroke-linecap="round"/>
        <circle cx="8.6" cy="17.6" r="1.9" fill="${ORO}"/><circle cx="55.4" cy="17.6" r="1.9" fill="${ORO}"/>
        <g class="l-plato l-pi"><path d="M8.6 18.4 3.4 38.6M8.6 18.4l5.2 20.2" stroke="${ORO_O}" stroke-width=".8"/><path d="M1.6 38.6h14q-.8 5.4-7 5.4t-7-5.4z" fill="${ORO}"/></g>
        <g class="l-plato l-pd"><path d="M55.4 18.4 50.2 38.6M55.4 18.4l5.2 20.2" stroke="${ORO_O}" stroke-width=".8"/><path d="M48.4 38.6h14q-.8 5.4-7 5.4t-7-5.4z" fill="${ORO}"/></g>
      </g>
      <path d="M32 13.4v6" stroke="${ORO}" stroke-width="3.4" stroke-linecap="round"/>
      <circle cx="32" cy="12" r="3.2" fill="${ORO}"/>
      <path d="M28.6 44.5v6.6M35.4 44.5v6.6" stroke="${ORO}" stroke-width="3.3" stroke-linecap="round"/>
      <ellipse cx="27.4" cy="52.4" rx="3.6" ry="2.3" fill="${ORO}"/><ellipse cx="36.6" cy="52.4" rx="3.6" ry="2.3" fill="${ORO}"/>
      <circle cx="32" cy="32.5" r="13.2" fill="${ORO}"/>
      <circle cx="22.8" cy="35.6" r="2.3" fill="${MEJ}" opacity=".75"/><circle cx="41.2" cy="35.6" r="2.3" fill="${MEJ}" opacity=".75"/>
      ${ojos}${boca}
    </g>
    <path class="l-chispa" d="M51 3.6l1.15 3.15 3.15 1.15-3.15 1.15L51 12.2l-1.15-3.15-3.15-1.15 3.15-1.15z" fill="${ORO}"/>
  </svg>`;
}
// El ícono: Libra sobre su círculo verde, como el logo de Canva.
export function libraIcono(tam = 64) {
  return `<svg width="${tam}" height="${tam}" viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="32" fill="#0F1A14"/><g transform="translate(6.4 7) scale(.8)">${libra(64).replace(/^<svg[^>]*>|<\/svg>\s*$/g, "")}</g></svg>`;
}

// Libra equilibrando: cae una moneda en un plato, luego en el otro, y la balanza se nivela. Para la carga y el inicio.
export function libraEquilibra(tam = 180) {
  const moneda = (cx) => `<g><ellipse cx="${cx}" cy="36.2" rx="4.2" ry="1.7" fill="#B98A2E"/><ellipse cx="${cx}" cy="35.2" rx="4.2" ry="1.7" fill="#F1CF73"/><path d="M${cx-1.6} 35.2h3.2" stroke="#B98A2E" stroke-width=".7" stroke-linecap="round"/></g>`;
  return `<svg class="libra-eq" width="${tam}" height="${tam}" viewBox="0 -6 64 70" role="img" aria-label="Libra equilibrando su balanza">
    <ellipse class="eq-sombra" cx="32" cy="57" rx="17" ry="2.6" fill="currentColor" opacity=".16"/>
    <g class="eq-cuerpo">
      <g class="eq-brazo">
        <path d="M9 17.5Q32 10.6 55 17.5" fill="none" stroke="${ORO}" stroke-width="2.6" stroke-linecap="round"/>
        <circle cx="8.6" cy="17.6" r="1.9" fill="${ORO}"/><circle cx="55.4" cy="17.6" r="1.9" fill="${ORO}"/>
        <g class="eq-plato eq-pi"><path d="M8.6 18.4 3.4 38.6M8.6 18.4l5.2 20.2" stroke="${ORO_O}" stroke-width=".8"/>
          <g class="eq-moneda eq-mi">${moneda(8.6)}</g><path d="M1.6 38.6h14q-.8 5.4-7 5.4t-7-5.4z" fill="${ORO}"/></g>
        <g class="eq-plato eq-pd"><path d="M55.4 18.4 50.2 38.6M55.4 18.4l5.2 20.2" stroke="${ORO_O}" stroke-width=".8"/>
          <g class="eq-moneda eq-md">${moneda(55.4)}</g><path d="M48.4 38.6h14q-.8 5.4-7 5.4t-7-5.4z" fill="${ORO}"/></g>
      </g>
      <path d="M32 13.4v6" stroke="${ORO}" stroke-width="3.4" stroke-linecap="round"/>
      <circle cx="32" cy="12" r="3.2" fill="${ORO}"/>
      <path d="M28.6 44.5v6.6M35.4 44.5v6.6" stroke="${ORO}" stroke-width="3.3" stroke-linecap="round"/>
      <ellipse cx="27.4" cy="52.4" rx="3.6" ry="2.3" fill="${ORO}"/><ellipse cx="36.6" cy="52.4" rx="3.6" ry="2.3" fill="${ORO}"/>
      <circle cx="32" cy="32.5" r="13.2" fill="${ORO}"/>
      <circle cx="22.8" cy="35.6" r="2.3" fill="${MEJ}" opacity=".75"/><circle cx="41.2" cy="35.6" r="2.3" fill="${MEJ}" opacity=".75"/>
      <g class="eq-ojos"><circle cx="26.5" cy="31.2" r="1.9" fill="${OJO}"/><circle cx="37.5" cy="31.2" r="1.9" fill="${OJO}"/><circle cx="27.1" cy="30.5" r=".55" fill="#fff" opacity=".8"/><circle cx="38.1" cy="30.5" r=".55" fill="#fff" opacity=".8"/></g>
      <path class="eq-boca" d="M29.2 35.9q2.8 2.8 5.6 0" fill="none" stroke="${OJO}" stroke-width="1.7" stroke-linecap="round"/>
    </g>
    <path class="eq-chispa" d="M51 1l1.15 3.15 3.15 1.15-3.15 1.15L51 9.6l-1.15-3.15-3.15-1.15 3.15-1.15z" fill="${ORO}"/>
    <path class="eq-chispa eq-ch2" d="M11 4l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8z" fill="${ORO}"/>
  </svg>`;
}

// Pita, la calculadora que hace las cuentas difíciles. Su cara está en la pantalla.
const PITA = "#4FA88E", PITA_O = "#2F7A65", PANT = "#12221C";
export function pita(tam = 40, animo = "feliz", cls = "") {
  const ojos = animo === "fiesta"
    ? `<path d="M24.4 21.4q1.8-2.2 3.6 0M36 21.4q1.8-2.2 3.6 0" fill="none" stroke="#9FF0CF" stroke-width="1.7" stroke-linecap="round"/>`
    : `<g class="p-ojos"><rect x="24.2" y="18.4" width="3.4" height="4.2" rx="1.2" fill="#9FF0CF"/><rect x="36.4" y="18.4" width="3.4" height="4.2" rx="1.2" fill="#9FF0CF"/></g>`;
  const boca = animo === "pensando" ? `<path d="M29.4 26.4h5.2" stroke="#9FF0CF" stroke-width="1.6" stroke-linecap="round"/>`
    : `<path d="M28.8 25.6q3.2 2.6 6.4 0" fill="none" stroke="#9FF0CF" stroke-width="1.6" stroke-linecap="round"/>`;
  const tecla = (x, y, c) => `<rect x="${x}" y="${y}" width="6.2" height="4.6" rx="1.4" fill="${c}"/>`;
  return `<svg class="pita ${cls} p-${animo}" width="${tam}" height="${tam}" viewBox="0 0 64 64" aria-hidden="true" focusable="false">
    <g class="p-cuerpo">
      <path d="M14.5 33.5q-5 1.6-6.6 6.4" stroke="${PITA_O}" stroke-width="3" stroke-linecap="round" fill="none" class="p-bi"/>
      <path d="M49.5 33.5q5 1.6 6.6 6.4" stroke="${PITA_O}" stroke-width="3" stroke-linecap="round" fill="none" class="p-bd"/>
      <path d="M26 55v4.2M38 55v4.2" stroke="${PITA_O}" stroke-width="3.2" stroke-linecap="round"/>
      <rect x="14" y="8" width="36" height="48" rx="8" fill="${PITA}"/>
      <rect x="14" y="8" width="36" height="6" rx="3" fill="#6CC2A7" opacity=".55"/>
      <rect x="19" y="13" width="26" height="17" rx="4" fill="${PANT}"/>
      ${ojos}${boca}
      ${tecla(19.4, 34, "#E9F7F1")}${tecla(28.9, 34, "#E9F7F1")}${tecla(38.4, 34, "#F2C14E")}
      ${tecla(19.4, 41, "#E9F7F1")}${tecla(28.9, 41, "#E9F7F1")}${tecla(38.4, 41, "#F2C14E")}
      ${tecla(19.4, 48, "#E9F7F1")}${tecla(28.9, 48, "#E9F7F1")}${tecla(38.4, 48, "#E36F55")}
    </g>
    <path class="p-chispa" d="M53 4l1 2.8 2.8 1-2.8 1-1 2.8-1-2.8-2.8-1 2.8-1z" fill="#6CC2A7"/>
  </svg>`;
}
