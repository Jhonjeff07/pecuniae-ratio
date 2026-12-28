// Libra: la guía y mascota de Pecuniae Ratio. Una balanza con cara: el brazo de arriba son sus manos
// y los platillos se inclinan según el ánimo. Usa los colores de la paleta activa.
const CARAS = {
  feliz:    { boca: "M25.5 44.5 Q32 50.5 38.5 44.5", ojos: "o", incl: 0 },
  pensando: { boca: "M27 46 L37 45", ojos: "o", incl: -7 },
  alerta:   { boca: "M29 46.5 a3 3 0 1 0 6 0 a3 3 0 1 0 -6 0", ojos: "o", incl: 7 },
  fiesta:   { boca: "M24.5 43.5 Q32 52 39.5 43.5 Z", ojos: "^", incl: 0 },
};
export function libra(tam = 40, animo = "feliz", cls = "") {
  const c = CARAS[animo] || CARAS.feliz;
  const ojos = c.ojos === "^"
    ? `<path d="M23.5 39 l2.5 -3 l2.5 3 M35.5 39 l2.5 -3 l2.5 3" fill="none" stroke="var(--accent-ink)" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>`
    : `<circle cx="26" cy="38" r="2.6" fill="var(--accent-ink)"/><circle cx="38" cy="38" r="2.6" fill="var(--accent-ink)"/><circle cx="26.9" cy="37.1" r=".8" fill="var(--accent)"/><circle cx="38.9" cy="37.1" r=".8" fill="var(--accent)"/>`;
  const boca = animo === "fiesta"
    ? `<path d="${c.boca}" fill="var(--accent-ink)"/>`
    : `<path d="${c.boca}" fill="none" stroke="var(--accent-ink)" stroke-width="2.4" stroke-linecap="round"/>`;
  return `<svg class="libra ${cls} l-${animo}" width="${tam}" height="${tam}" viewBox="0 0 64 64" aria-hidden="true" focusable="false">
    <g class="l-brazo" style="transform:rotate(${c.incl}deg)">
      <path d="M9 15 H55" stroke="var(--accent)" stroke-width="3.2" stroke-linecap="round"/>
      <path d="M12 15 L7 26 M12 15 L17 26 M52 15 L47 26 M52 15 L57 26" stroke="var(--accent)" stroke-width="1.6" stroke-linecap="round"/>
      <path class="l-plato" d="M4.5 26 Q12 33.5 19.5 26 Z M44.5 26 Q52 33.5 59.5 26 Z" fill="var(--accent)"/>
    </g>
    <path d="M32 9 V24" stroke="var(--accent)" stroke-width="3.2" stroke-linecap="round"/>
    <circle cx="32" cy="8" r="3.4" fill="var(--accent)"/>
    <ellipse cx="25.5" cy="57.5" rx="4.6" ry="2.6" fill="var(--accent)"/><ellipse cx="38.5" cy="57.5" rx="4.6" ry="2.6" fill="var(--accent)"/>
    <circle cx="32" cy="40.5" r="16" fill="var(--accent)"/>
    <circle cx="21.5" cy="44" r="2.6" fill="var(--support)" opacity=".45"/><circle cx="42.5" cy="44" r="2.6" fill="var(--support)" opacity=".45"/>
    ${ojos}${boca}
    <path class="l-chispa" d="M55 35 l1.3 3.4 3.4 1.3 -3.4 1.3 -1.3 3.4 -1.3 -3.4 -3.4 -1.3 3.4 -1.3 Z" fill="var(--ahorro)"/>
  </svg>`;
}
