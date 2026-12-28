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
