// Chango, la mascotte. Un petit singe tropical dessiné en SVG.

export function mascotSVG(mood = 'happy', id = 'chango') {
  const uid = String(id).replace(/[^a-zA-Z0-9_-]/g, '');
  const fur = `${uid}-fur`;
  const face = `${uid}-face`;

  let eyes = `
    <ellipse cx="77" cy="96" rx="9.5" ry="11.5" fill="#2b1a10"/>
    <ellipse cx="123" cy="96" rx="9.5" ry="11.5" fill="#2b1a10"/>
    <circle cx="80" cy="92" r="3.2" fill="#fff" opacity=".9"/>
    <circle cx="126" cy="92" r="3.2" fill="#fff" opacity=".9"/>
    <circle cx="74.5" cy="100" r="1.6" fill="#fff" opacity=".45"/>
    <circle cx="120.5" cy="100" r="1.6" fill="#fff" opacity=".45"/>
  `;

  let brows = `
    <path d="M64 78Q77 72 90 78" stroke="#5c3a21" stroke-width="3.4" fill="none" stroke-linecap="round"/>
    <path d="M110 78Q123 72 136 78" stroke="#5c3a21" stroke-width="3.4" fill="none" stroke-linecap="round"/>
  `;

  let mouth = `
    <path d="M83 131Q100 147 117 131" stroke="#7a4a26" stroke-width="4.2" fill="none" stroke-linecap="round"/>
    <path d="M91 139Q100 144 109 139" stroke="#ff9f9f" stroke-width="3" fill="none" stroke-linecap="round" opacity=".55"/>
  `;

  if (mood === 'wow') {
    eyes = `
      <ellipse cx="77" cy="94" rx="11" ry="13.5" fill="#2b1a10"/>
      <ellipse cx="123" cy="94" rx="11" ry="13.5" fill="#2b1a10"/>
      <circle cx="80.5" cy="89.5" r="3.8" fill="#fff" opacity=".95"/>
      <circle cx="126.5" cy="89.5" r="3.8" fill="#fff" opacity=".95"/>
    `;
    brows = `
      <path d="M63 73Q77 66 91 73" stroke="#5c3a21" stroke-width="3.4" fill="none" stroke-linecap="round"/>
      <path d="M109 73Q123 66 137 73" stroke="#5c3a21" stroke-width="3.4" fill="none" stroke-linecap="round"/>
    `;
    mouth = `
      <ellipse cx="100" cy="136" rx="10" ry="12" fill="#5c2e1a"/>
      <path d="M93 142Q100 148 107 142" fill="#ff8fa3" opacity=".85"/>
    `;
  } else if (mood === 'sad') {
    eyes = `
      <path d="M67 96Q77 88 87 96" stroke="#2b1a10" stroke-width="5" fill="none" stroke-linecap="round"/>
      <path d="M113 96Q123 88 133 96" stroke="#2b1a10" stroke-width="5" fill="none" stroke-linecap="round"/>
      <circle cx="74" cy="103" r="2.2" fill="#7dd3fc" opacity=".8"/>
    `;
    brows = `
      <path d="M64 79Q77 84 90 80" stroke="#5c3a21" stroke-width="3.4" fill="none" stroke-linecap="round"/>
      <path d="M110 80Q123 84 136 79" stroke="#5c3a21" stroke-width="3.4" fill="none" stroke-linecap="round"/>
    `;
    mouth = `
      <path d="M86 141Q100 128 114 141" stroke="#7a4a26" stroke-width="4.2" fill="none" stroke-linecap="round"/>
    `;
  } else if (mood === 'wink') {
    eyes = `
      <path d="M67 96Q77 88 87 96" stroke="#2b1a10" stroke-width="4.6" fill="none" stroke-linecap="round"/>
      <ellipse cx="123" cy="96" rx="9.5" ry="11.5" fill="#2b1a10"/>
      <circle cx="126" cy="92" r="3.2" fill="#fff" opacity=".9"/>
    `;
    mouth = `
      <path d="M83 131Q100 149 117 131" stroke="#7a4a26" stroke-width="4.2" fill="none" stroke-linecap="round"/>
      <path d="M91 140Q100 145 109 140" stroke="#ff9f9f" stroke-width="3" fill="none" stroke-linecap="round" opacity=".55"/>
    `;
  }

  return `
  <svg viewBox="0 0 200 190" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Chango le singe">
    <defs>
      <linearGradient id="${fur}" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#b07d4b"/>
        <stop offset=".55" stop-color="#8b5e34"/>
        <stop offset="1" stop-color="#6b4226"/>
      </linearGradient>
      <linearGradient id="${face}" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#ffe8c2"/>
        <stop offset=".7" stop-color="#ffd9a0"/>
        <stop offset="1" stop-color="#f7c886"/>
      </linearGradient>
    </defs>

    <!-- oreilles -->
    <circle cx="38" cy="98" r="27" fill="#6b4226"/>
    <circle cx="38" cy="98" r="18" fill="#e8b06a"/>
    <circle cx="38" cy="98" r="11" fill="#d99a5c" opacity=".55"/>
    <circle cx="162" cy="98" r="27" fill="#6b4226"/>
    <circle cx="162" cy="98" r="18" fill="#e8b06a"/>
    <circle cx="162" cy="98" r="11" fill="#d99a5c" opacity=".55"/>

    <!-- tête -->
    <path d="M100 22C57 22 26 52 26 94C26 138 58 172 100 172C142 172 174 138 174 94C174 52 143 22 100 22Z" fill="url(#${fur})"/>

    <!-- touffe de cheveux / feuille -->
    <path d="M99 24C96 10 104 1 120 -2C119 12 111 21 102 27Z" fill="#2a9d8f"/>
    <path d="M102 25C106 12 114 6 124 4C120 15 113 22 104 27Z" fill="#1b7f5a" opacity=".8"/>
    <path d="M101 24C99 16 100 10 103 5" stroke="#7a4a26" stroke-width="2.4" fill="none" stroke-linecap="round"/>

    <!-- visage -->
    <path d="M100 50C69 50 48 69 48 98C48 129 70 152 100 152C130 152 152 129 152 98C152 69 131 50 100 50Z" fill="url(#${face})"/>

    <!-- sourcils -->
    ${brows}

    <!-- yeux -->
    ${eyes}

    <!-- joues -->
    <circle cx="60" cy="124" r="10" fill="#ff8f8f" opacity=".22"/>
    <circle cx="140" cy="124" r="10" fill="#ff8f8f" opacity=".22"/>

    <!-- museau -->
    <ellipse cx="100" cy="122" rx="31" ry="23" fill="#ffd9a0"/>
    <ellipse cx="100" cy="119" rx="26" ry="16" fill="#ffe4b8" opacity=".7"/>
    <ellipse cx="89" cy="116" rx="3.4" ry="2.5" fill="#7a4a26"/>
    <ellipse cx="111" cy="116" rx="3.4" ry="2.5" fill="#7a4a26"/>
    ${mouth}

    <!-- petite fleur derrière l'oreille -->
    <g transform="translate(160 58) rotate(18)">
      <circle cx="0" cy="-9" r="7" fill="#ffb3c0"/>
      <circle cx="8.5" cy="-2.5" r="7" fill="#ff8fa3"/>
      <circle cx="5" cy="8" r="7" fill="#ffb3c0"/>
      <circle cx="-5" cy="8" r="7" fill="#ff8fa3"/>
      <circle cx="-8.5" cy="-2.5" r="7" fill="#ffb3c0"/>
      <circle cx="0" cy="0" r="4.5" fill="#ffd166"/>
    </g>
  </svg>`;
}
