// Local artwork for the two survivor patches. Both use the same stencil
// palette as their in-world kits, including the medic's cross.
export function insignia(medic) {
  const plate=medic?
    '<path d="M17 35Q18 11 32 11Q47 11 47 35" fill="currentColor"/><path d="M30 14h4v4h4v4h-4v4h-4v-4h-4v-4h4z"/>':
    '<path d="M15 31Q15 11 32 11Q49 11 49 31M12 29Q32 24 52 29V33H12Z" fill="currentColor"/><path d="M26 16h12v9H26z"/><circle cx="32" cy="20" r="3" fill="#ffefcf"/>';
  return `<svg viewBox="0 0 64 64" fill="#161517" aria-hidden="true">
    <path d="M32 2 59 12V33Q58 52 32 62Q6 52 5 33V12Z" stroke="currentColor" stroke-width="2"/>
    <path d="M32 6 55 15V33Q54 49 32 58Q10 49 9 33V15Z" stroke="#eee1be" stroke-opacity=".5"/>
    <path d="M15 30 32 20 49 30 45 44 32 55 19 44Z" fill="currentColor"/>
    ${plate}
    <path d="M15 31Q32 26 49 31L46 41 37 40 32 37 27 40 18 41Z"/>
    <path d="M19 33 30 32 26 37 21 37ZM45 33 34 32 38 37 43 37Z" fill="#f9ebc7"/>
    <path d="m23 44 9-5 9 5-3 7-6 3-6-3Z"/>
    <path d="M29 45v4m3-5v7m3-6v4" stroke="currentColor" stroke-width="1.6"/>
    <path d="M13 30v9m38-9v9" stroke="currentColor" stroke-width="3"/>
  </svg>`;
}

export const skull=`<svg viewBox="0 0 32 36" fill="currentColor" aria-hidden="true">
  <path fill-rule="evenodd" d="M16 1Q2 1 2 14L4 23 9 26 10 33 13 34 13 29 15 29 15 35 17 35 17 29 19 29 19 34 22 33 23 26 28 23 30 14Q30 1 16 1ZM6 13 14 16Q12 22 7 20ZM26 13 18 16Q20 22 25 20ZM16 20 13 26 19 26Z"/>
</svg>`;
