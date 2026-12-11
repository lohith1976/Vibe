// High-end minimalist monochrome album art as clean SVG Data URIs
const createMonochromeArt = (patternType) => {
  let innerElements = '';
  switch (patternType) {
    case 'circles':
      innerElements = `
        <circle cx="100" cy="100" r="70" fill="none" stroke="rgba(255,255,255,0.15)" stroke-width="1.5" />
        <circle cx="100" cy="100" r="48" fill="none" stroke="rgba(255,255,255,0.25)" stroke-width="1" stroke-dasharray="4 4" />
        <circle cx="100" cy="100" r="26" fill="rgba(255,255,255,0.08)" stroke="rgba(255,255,255,0.4)" stroke-width="1.5" />
        <circle cx="100" cy="100" r="4" fill="#ffffff" />
      `;
      break;
    case 'waves':
      innerElements = `
        <path d="M20 70 Q 60 40 100 70 T 180 70" fill="none" stroke="rgba(255,255,255,0.2)" stroke-width="2" />
        <path d="M20 100 Q 60 60 100 100 T 180 100" fill="none" stroke="rgba(255,255,255,0.45)" stroke-width="2" />
        <path d="M20 130 Q 60 90 100 130 T 180 130" fill="none" stroke="rgba(255,255,255,0.2)" stroke-width="2" />
      `;
      break;
    case 'geometry':
      innerElements = `
        <rect x="50" y="50" width="100" height="100" rx="16" fill="none" stroke="rgba(255,255,255,0.2)" stroke-width="1.5" transform="rotate(45 100 100)" />
        <rect x="68" y="68" width="64" height="64" rx="8" fill="rgba(255,255,255,0.06)" stroke="rgba(255,255,255,0.35)" stroke-width="1.2" transform="rotate(45 100 100)" />
        <circle cx="100" cy="100" r="10" fill="#ffffff" opacity="0.85" />
      `;
      break;
    case 'prism':
      innerElements = `
        <polygon points="100,35 165,150 35,150" fill="rgba(255,255,255,0.04)" stroke="rgba(255,255,255,0.3)" stroke-width="1.5" />
        <polygon points="100,65 145,145 55,145" fill="none" stroke="rgba(255,255,255,0.2)" stroke-width="1" />
        <line x1="100" y1="35" x2="100" y2="150" stroke="rgba(255,255,255,0.25)" stroke-width="1" stroke-dasharray="3 3" />
      `;
      break;
    case 'orbit':
      innerElements = `
        <ellipse cx="100" cy="100" rx="80" ry="32" fill="none" stroke="rgba(255,255,255,0.25)" stroke-width="1.5" transform="rotate(-25 100 100)" />
        <ellipse cx="100" cy="100" rx="80" ry="32" fill="none" stroke="rgba(255,255,255,0.15)" stroke-width="1" transform="rotate(25 100 100)" />
        <circle cx="100" cy="100" r="22" fill="rgba(255,255,255,0.1)" stroke="rgba(255,255,255,0.5)" stroke-width="1.5" />
      `;
      break;
    case 'monolith':
      innerElements = `
        <rect x="75" y="40" width="50" height="120" rx="4" fill="rgba(255,255,255,0.08)" stroke="rgba(255,255,255,0.3)" stroke-width="1.5" />
        <line x1="85" y1="40" x2="85" y2="160" stroke="rgba(255,255,255,0.2)" stroke-width="1" />
        <line x1="115" y1="40" x2="115" y2="160" stroke="rgba(255,255,255,0.2)" stroke-width="1" />
      `;
      break;
    default:
      innerElements = `
        <line x1="40" y1="40" x2="160" y2="160" stroke="rgba(255,255,255,0.2)" stroke-width="2" />
        <line x1="160" y1="40" x2="40" y2="160" stroke="rgba(255,255,255,0.2)" stroke-width="2" />
        <circle cx="100" cy="100" r="30" fill="rgba(18,18,18,0.8)" stroke="rgba(255,255,255,0.4)" stroke-width="1.5" />
      `;
  }

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" width="200" height="200">
    <defs>
      <radialGradient id="bg" cx="50%" cy="30%" r="80%">
        <stop offset="0%" stop-color="#2a2c34" />
        <stop offset="60%" stop-color="#141518" />
        <stop offset="100%" stop-color="#0a0a0c" />
      </radialGradient>
      <linearGradient id="glare" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="rgba(255,255,255,0.16)" />
        <stop offset="40%" stop-color="rgba(255,255,255,0.02)" />
        <stop offset="100%" stop-color="rgba(0,0,0,0.5)" />
      </linearGradient>
    </defs>
    <rect width="200" height="200" rx="18" fill="url(#bg)" />
    ${innerElements}
    <rect width="200" height="200" rx="18" fill="url(#glare)" />
    <rect width="198" height="198" x="1" y="1" rx="17" fill="none" stroke="rgba(255,255,255,0.1)" stroke-width="1" />
  </svg>`;

  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
};

export const INITIAL_TRACKS = [
  {
    id: 'track-1',
    title: 'Solitude',
    artist: 'Kiasmos',
    album: 'Blurred EP',
    duration: 242,
    cover: createMonochromeArt('circles'),
  },
  {
    id: 'track-2',
    title: 'Midnight City Lights',
    artist: 'Tycho',
    album: 'Epoch',
    duration: 215,
    cover: createMonochromeArt('waves'),
  },
  {
    id: 'track-3',
    title: 'Opal',
    artist: 'Bicep',
    album: 'Isles',
    duration: 268,
    cover: createMonochromeArt('geometry'),
  },
  {
    id: 'track-4',
    title: 'Resonance',
    artist: 'HOME',
    album: 'Odyssey',
    duration: 212,
    cover: createMonochromeArt('prism'),
  },
  {
    id: 'track-5',
    title: 'Nightcall',
    artist: 'Kavinsky',
    album: 'OutRun',
    duration: 259,
    cover: createMonochromeArt('orbit'),
  },
  {
    id: 'track-6',
    title: 'Gooey',
    artist: 'Glass Animals',
    album: 'ZABA',
    duration: 289,
    cover: createMonochromeArt('monolith'),
  },
];

export const MOCK_LIBRARY = [
  {
    title: 'Aura',
    artist: 'Bicep',
    album: 'Bicep',
    duration: 316,
    cover: createMonochromeArt('circles'),
  },
  {
    title: 'Awake',
    artist: 'Tycho',
    album: 'Awake',
    duration: 283,
    cover: createMonochromeArt('waves'),
  },
  {
    title: 'Ghost Voices',
    artist: 'Virtual Self',
    album: 'Virtual Self EP',
    duration: 265,
    cover: createMonochromeArt('prism'),
  },
  {
    title: 'Dayvan Cowboy',
    artist: 'Boards of Canada',
    album: 'The Campfire Headphase',
    duration: 300,
    cover: createMonochromeArt('geometry'),
  },
  {
    title: 'Sun Models',
    artist: 'ODESZA',
    album: 'In Return',
    duration: 160,
    cover: createMonochromeArt('orbit'),
  },
  {
    title: 'Emerald',
    artist: 'Kiasmos',
    album: 'Swept EP',
    duration: 320,
    cover: createMonochromeArt('monolith'),
  },
];
