/** Everything a sender can choose from. */

export const CARD_DESIGNS = [
  {
    id: 'clasica',
  },
  {
    id: 'postal',
  },
  {
    id: 'deco',
  },
  {
    id: 'cartel',
  },
  {
    id: 'pase',
  },
];

export const CARD_PAPERS = [
  {
    id: 'auto',
  },
  {
    id: 'marfil',
    bg: '#f6efe0',
    ink: '#2d2620',
    accent: '#93692a',
  },
  {
    id: 'niebla',
    bg: '#dbe3e8',
    ink: '#1d2c38',
    accent: '#3e6785',
  },
  {
    id: 'salvia',
    bg: '#c9d4c1',
    ink: '#1f3024',
    accent: '#46663f',
  },
  {
    id: 'rosa',
    bg: '#f2d3d2',
    ink: '#5a1626',
    accent: '#b02a45',
  },
  {
    id: 'sol',
    bg: '#f4d57c',
    ink: '#43280a',
    accent: '#a3461a',
  },
  {
    id: 'noche',
    bg: '#1b2341',
    ink: '#eef0f6',
    accent: '#d9c48a',
  },
];

export const TITLE_FONTS = [
  {
    id: 'gloock',
    f: "'Gloock', Georgia, serif",
    k: 1,
    lh: 0.98,
  },
  {
    id: 'hanken',
    f: "'Hanken Grotesk', system-ui, sans-serif",
    w: '600',
    k: 0.92,
    lh: 1.02,
  },
  {
    id: 'caveat',
    f: "'Caveat', cursive",
    k: 1.22,
    lh: 0.86,
  },
  {
    id: 'bagel',
    f: "'Bagel Fat One', system-ui, sans-serif",
    k: 0.94,
    lh: 1,
  },
];

export const CARD_FINISHES = [
  {
    id: 'mate',
  },
  {
    id: 'foil',
  },
  {
    id: 'holo',
  },
];

export const STAMPS = {
  none: null,
  regalo: 'M5 14h22v13H5zM4 9h24v5H4zM16 9v18M16 9c-4 0-7-1-7-3.500S14 3 16 9c2-6 7-6 7-3.500S20 9 16 9z',
  corazon: 'M16 27C6 20 4 14.500 4 11a6 6 0 0 1 12-2 6 6 0 0 1 12 2c0 3.500-2 9-12 16z',
  avion: 'M3 17l26-12-8 24-6-9zM15 20l14-15',
  estrella: 'M16 3l3.600 8.600 9.400.7-7.200 6 2.300 9.200L16 22.500l-8.100 5 2.300-9.200-7.200-6 9.400-.7z',
  tarta:
    'M6 27V16h20v11zM6 20c2 2.500 4.700 2.500 6.700 0 2 2.500 4.600 2.500 6.600 0 2 2.500 4.700 2.500 6.700 0M16 16v-6M16 6.500c1.500 1.600 1.500 3 0 3.500-1.500-.5-1.500-1.900 0-3.500z',
  abeto: 'M16 3l6.500 8H19l6 7h-4l6 7H5l6-7H7l6-7H9.500zM16 25v4',
  nota: 'M12 24V7l14-3v17M12 24a4 3.300 0 1 1-8 0 4 3.300 0 0 1 8 0zM26 21a4 3.300 0 1 1-8 0 4 3.300 0 0 1 8 0z',
  sol: 'M16 10a6 6 0 1 0 0 12 6 6 0 0 0 0-12zM16 2v4M16 26v4M2 16h4M26 16h4M6 6l3 3M23 23l3 3M26 6l-3 3M9 23l-3 3',
};

/** The icon on the back: its own or, on auto, the one of the front. */
export const backStampOf = (gift) => (!gift.bstamp || gift.bstamp === 'auto' ? gift.stamp : gift.bstamp);

export const RIBBON_COLORS = [
  {
    id: 'auto',
  },
  {
    id: 'oro',
    c: '#dcb765',
    s: '#fff3cf',
  },
  {
    id: 'marfil',
    c: '#f3ead8',
    s: '#ffffff',
  },
  {
    id: 'cereza',
    c: '#a3182d',
    s: '#ff9aa6',
  },
  {
    id: 'bosque',
    c: '#2f5a45',
    s: '#bfe0c8',
  },
  {
    id: 'cielo',
    c: '#7fa6c4',
    s: '#eaf6ff',
  },
  {
    id: 'tinta',
    c: '#23273a',
    s: '#9aa6d6',
  },
];

export const validId = (e, t, i) => (e.some((r) => r.id === t) ? t : i);

export const findById = (e, t) => e.find((i) => i.id === t) || e[0];
