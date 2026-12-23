// Icônes SVG des pouvoirs.

const ICONS = {
  bomb: `
    <svg viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <circle cx="21" cy="29" r="14" fill="#ff6b6b"/>
      <circle cx="21" cy="29" r="10" fill="#ff8787" opacity=".55"/>
      <ellipse cx="16" cy="23" rx="4.2" ry="3" fill="#fff" opacity=".45"/>
      <path d="M31 18C33 12 38 9 44 11" stroke="#ffd166" stroke-width="3" fill="none" stroke-linecap="round"/>
      <path d="M43 7L45 3M45 12L48 12M39 5L40 1" stroke="#ffd166" stroke-width="2.4" stroke-linecap="round"/>
      <circle cx="44" cy="11" r="2.4" fill="#fff3b0"/>
    </svg>`,
  joker: `
    <svg viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <path d="M24 4L29.5 17.5L44 21L32.5 30.5L35.5 45L24 37L12.5 45L15.5 30.5L4 21L18.5 17.5Z" fill="#c084fc"/>
      <path d="M24 10L27.8 19.8L38 22.4L30 29.2L32.2 39.5L24 33.8L15.8 39.5L18 29.2L10 22.4L20.2 19.8Z" fill="#e9d5ff"/>
      <circle cx="24" cy="24" r="4.2" fill="#7b2cbf"/>
      <circle cx="24" cy="24" r="1.8" fill="#f5d0fe"/>
      <path d="M8 7L10 12M40 36L42 41M42 8L39 12M6 39L9 35" stroke="#f5d0fe" stroke-width="2" stroke-linecap="round" opacity=".8"/>
    </svg>`,
  moves: `
    <svg viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <circle cx="24" cy="24" r="17" fill="#134e4a" stroke="#5eead4" stroke-width="2.5"/>
      <path d="M24 13V35M13 24H35" stroke="#5eead4" stroke-width="5.5" stroke-linecap="round"/>
      <circle cx="24" cy="24" r="5" fill="#99f6e4" opacity=".22"/>
      <path d="M34 9L36 4M39 12L44 10M8 37L4 40" stroke="#99f6e4" stroke-width="2.2" stroke-linecap="round" opacity=".8"/>
    </svg>`,
  shuffle: `
    <svg viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <path d="M7 15H12C22 15 26 33 36 33H41" stroke="#67e8f9" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M36 27L42 33L36 39" stroke="#67e8f9" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M7 33H12C22 33 26 15 36 15H41" stroke="#a5f3fc" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M36 9L42 15L36 21" stroke="#a5f3fc" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
      <circle cx="9" cy="24" r="2.6" fill="#cffafe"/>
      <circle cx="39" cy="24" r="2.6" fill="#cffafe" opacity=".65"/>
    </svg>`,
  x2: `
    <svg viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <circle cx="24" cy="24" r="17" fill="#78350f" stroke="#fde68a" stroke-width="2.5"/>
      <text x="24" y="31" text-anchor="middle" font-family="Fredoka, Trebuchet MS, sans-serif" font-size="21" font-weight="700" fill="#fde68a">×2</text>
      <path d="M9 8L12 12M39 8L36 12M8 40L11 36M40 40L37 36" stroke="#fef3c7" stroke-width="2" stroke-linecap="round" opacity=".75"/>
    </svg>`,
};

export function powerIcon(id) {
  return ICONS[id] || '';
}
