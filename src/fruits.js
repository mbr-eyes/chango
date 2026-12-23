// Les six fruits du plateau. Chaque fruit a une silhouette et une couleur
// distinctes pour rester lisible même sans percevoir les couleurs.

export const FRUITS = {
  mango: {
    name: 'Mangue',
    color: '#f59e0b',
    svg: `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <ellipse cx="50" cy="94" rx="30" ry="5" fill="#3a1e00" opacity=".2"/>
      <path d="M52 14C70 16 86 34 88 54C90 76 72 92 50 92C28 92 10 76 12 54C14 34 30 16 48 14C49 14 51 14 52 14Z" fill="#ff9f1c" stroke="#a85a06" stroke-width="2.5" stroke-opacity=".5"/>
      <path d="M50 22C64 24 78 38 80 54C82 70 68 84 50 84C32 84 18 70 20 54C22 38 36 24 50 22Z" fill="#ffb703"/>
      <ellipse cx="38" cy="42" rx="10" ry="18" transform="rotate(-28 38 42)" fill="#fff3b0" opacity=".55"/>
      <path d="M52 15C58 4 72 0 84 6C80 18 66 22 54 18Z" fill="#2a9d8f"/>
      <path d="M54 17C60 10 70 6 78 7" stroke="#1b7f5a" stroke-width="2" fill="none" stroke-linecap="round"/>
      <path d="M52 15C51 10 50 7 48 4" stroke="#7a4a26" stroke-width="3" fill="none" stroke-linecap="round"/>
    </svg>`
  },
  banana: {
    name: 'Banane',
    color: '#eab308',
    svg: `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <ellipse cx="40" cy="87" rx="26" ry="5" fill="#3a1e00" opacity=".18"/>
      <path d="M18 68C16 44 34 22 62 16C72 14 80 18 82 26C72 30 64 38 60 50C56 64 48 76 36 82C26 86 18 80 18 68Z" fill="#ffd166" stroke="#b58506" stroke-width="2.5" stroke-opacity=".5"/>
      <path d="M26 68C28 48 44 30 68 24" stroke="#eab308" stroke-width="4" fill="none" stroke-linecap="round" opacity=".8"/>
      <path d="M18 68C16 44 34 22 62 16" stroke="#f4c430" stroke-width="2" fill="none" opacity=".6"/>
      <ellipse cx="34" cy="62" rx="5" ry="9" transform="rotate(35 34 62)" fill="#fff3b0" opacity=".5"/>
      <path d="M62 16C64 12 68 10 72 12" stroke="#7a4a26" stroke-width="4" fill="none" stroke-linecap="round"/>
      <path d="M36 82C33 84 30 84 27 82" stroke="#7a4a26" stroke-width="4" fill="none" stroke-linecap="round"/>
    </svg>`
  },
  pineapple: {
    name: 'Ananas',
    color: '#ca8a04',
    svg: `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <g fill="#2a9d8f">
        <path d="M50 32C44 18 38 8 28 2C32 16 38 26 46 34Z"/>
        <path d="M50 32C52 16 56 6 64 0C62 14 58 24 54 32Z"/>
        <path d="M50 32C60 22 70 18 82 18C74 28 64 34 54 36Z"/>
        <path d="M50 32C40 22 30 18 18 18C26 28 36 34 46 36Z"/>
        <path d="M50 32C48 18 50 8 54 2C58 14 56 24 52 32Z" fill="#1b7f5a"/>
      </g>
      <ellipse cx="50" cy="94" rx="28" ry="5" fill="#3a1e00" opacity=".18"/>
      <path d="M50 30C72 30 84 48 84 66C84 84 70 92 50 92C30 92 16 84 16 66C16 48 28 30 50 30Z" fill="#f4c430" stroke="#9c6d05" stroke-width="2.5" stroke-opacity=".5"/>
      <path d="M50 36C66 36 76 50 76 66C76 79 65 86 50 86C35 86 24 79 24 66C24 50 34 36 50 36Z" fill="#ffd166"/>
      <g stroke="#ca8a04" stroke-width="2" opacity=".55" stroke-linecap="round">
        <path d="M30 48L70 78"/>
        <path d="M24 62L62 88"/>
        <path d="M38 38L78 68"/>
        <path d="M48 36L82 60"/>
        <path d="M22 76L42 90"/>
      </g>
      <ellipse cx="36" cy="46" rx="5" ry="9" transform="rotate(-30 36 46)" fill="#fffbe6" opacity=".55"/>
    </svg>`
  },
  coconut: {
    name: 'Coco',
    color: '#8b5e34',
    svg: `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <ellipse cx="50" cy="95" rx="26" ry="4.5" fill="#3a1e00" opacity=".2"/>
      <circle cx="50" cy="56" r="38" fill="#8b5e34" stroke="#4a2c17" stroke-width="2.5" stroke-opacity=".6"/>
      <circle cx="50" cy="56" r="28" fill="#f3e6d8"/>
      <circle cx="50" cy="56" r="28" fill="none" stroke="#6b4226" stroke-width="2" opacity=".4"/>
      <circle cx="38" cy="50" r="4.5" fill="#5c3a21"/>
      <circle cx="62" cy="50" r="4.5" fill="#5c3a21"/>
      <circle cx="50" cy="66" r="4.5" fill="#5c3a21"/>
      <path d="M64 30C68 20 76 14 84 14" stroke="#e63946" stroke-width="4" fill="none" stroke-linecap="round"/>
      <path d="M84 14L90 8" stroke="#e63946" stroke-width="4" fill="none" stroke-linecap="round"/>
      <ellipse cx="34" cy="38" rx="7" ry="5" transform="rotate(-30 34 38)" fill="#fff4e0" opacity=".25"/>
      <g stroke="#6b4226" stroke-width="1.5" opacity=".35">
        <path d="M22 40L28 44"/><path d="M18 52L24 54"/><path d="M20 66L26 66"/>
        <path d="M76 36L72 42"/><path d="M82 50L76 52"/><path d="M80 66L74 68"/>
      </g>
    </svg>`
  },
  dragon: {
    name: 'Pitaya',
    color: '#e63946',
    svg: `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <ellipse cx="50" cy="94" rx="30" ry="4.5" fill="#3a1e00" opacity=".2"/>
      <path d="M50 12C70 12 86 32 86 56C86 78 70 92 50 92C30 92 14 78 14 56C14 32 30 12 50 12Z" fill="#e63946" stroke="#9e1b2c" stroke-width="2.5" stroke-opacity=".55"/>
      <path d="M50 20C65 20 78 36 78 56C78 73 66 84 50 84C34 84 22 73 22 56C22 36 35 20 50 20Z" fill="#ff5d73"/>
      <g fill="#2a9d8f">
        <path d="M18 38C12 34 10 28 12 22C20 24 24 30 24 38Z"/>
        <path d="M82 38C88 34 90 28 88 22C80 24 76 30 76 38Z"/>
        <path d="M16 62C10 60 6 54 6 48C14 48 20 52 22 60Z"/>
        <path d="M84 62C90 60 94 54 94 48C86 48 80 52 78 60Z"/>
        <path d="M30 20C28 14 30 8 34 4C40 10 40 16 36 22Z"/>
        <path d="M70 20C72 14 70 8 66 4C60 10 60 16 64 22Z"/>
      </g>
      <g fill="#fff4e0" opacity=".9">
        <circle cx="38" cy="42" r="1.6"/><circle cx="58" cy="38" r="1.4"/>
        <circle cx="66" cy="52" r="1.8"/><circle cx="34" cy="58" r="1.3"/>
        <circle cx="50" cy="64" r="1.5"/><circle cx="46" cy="30" r="1.2"/>
      </g>
      <ellipse cx="38" cy="34" rx="7" ry="5" transform="rotate(-30 38 34)" fill="#fff4e0" opacity=".3"/>
    </svg>`
  },
  papaya: {
    name: 'Papaye',
    color: '#f77f00',
    svg: `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <ellipse cx="50" cy="96" rx="28" ry="4.5" fill="#3a1e00" opacity=".2"/>
      <path d="M50 12C62 12 70 26 70 42C70 52 82 62 82 74C82 86 68 94 50 94C32 94 18 86 18 74C18 62 30 52 30 42C30 26 38 12 50 12Z" fill="#f77f00" stroke="#a84b00" stroke-width="2.5" stroke-opacity=".55"/>
      <path d="M50 20C58 20 64 30 64 42C64 54 74 62 74 74C74 82 63 88 50 88C37 88 26 82 26 74C26 62 36 54 36 42C36 30 42 20 50 20Z" fill="#ffb703"/>
      <ellipse cx="50" cy="70" rx="20" ry="15" fill="#ffd166"/>
      <g fill="#3a1e00">
        <circle cx="44" cy="68" r="2.2"/><circle cx="52" cy="65" r="2"/><circle cx="58" cy="70" r="2.1"/>
        <circle cx="48" cy="75" r="1.9"/><circle cx="56" cy="77" r="1.8"/><circle cx="40" cy="74" r="1.7"/>
      </g>
      <path d="M50 13C52 6 58 2 66 2C64 10 58 14 50 16Z" fill="#2a9d8f"/>
      <ellipse cx="38" cy="38" rx="6" ry="12" transform="rotate(-20 38 38)" fill="#fff3b0" opacity=".4"/>
    </svg>`
  }
};

export const FRUIT_KEYS = Object.keys(FRUITS);

export function fruitSVG(key) {
  return FRUITS[key]?.svg || '';
}

export function fruitName(key) {
  return FRUITS[key]?.name || key;
}
