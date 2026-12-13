// Default data, taken from the photographer's Canva quotation ("Baby & Family Shoot").
window.SEED = {
  settings: {
    businessName: 'Ashwak Photography',
    wordmarkTop: 'ASHWAK',
    wordmarkBottom: 'PHOTOGRAPHY',
    logo: null,
    phone: '',
    email: '',
    instagram: '',
    advancePct: 30,
    validityDays: 15,
    prefix: 'AP',
    seq: {},
    currency: 'Rs.',
    defaultTpl: 'sage',
    terms: [
      '- Payment Terms: A {advance}% advance is required to block your shoot date. The remaining {balance}% balance must be cleared on the day of the shoot.',
      "- Slots once reserved can't be cancelled or rescheduled.",
      '- Delivery Timeline:',
      '  - Raw Photos: Delivered within 48 hours via Google Drive link.',
      '  - Edited Photos & Reels: Delivered within 1 week after receiving your final selection.',
      '- Travel & Permissions: Travel charges, location entry tickets, permissions and studio rental charges are to be borne by the client.',
      '- Portfolio Usage: The photographer reserves the right to use photographs for portfolio and social media showcases unless discussed otherwise.'
    ].join('\n')
  },
  catalogs: [{
    id: 'cat-baby',
    title: 'Baby & Family Shoot',
    packages: [
      { id: 'pkg-classic', name: 'Classic', photo: null, price: 8000,
        features: 'One session (2 hrs)\n\nCandid Photography\n\nAll Raw Photos\n20 Edited Pics' },
      { id: 'pkg-signature', name: 'Signature', photo: null, price: 15000,
        features: 'One session (3 hrs)\n\nCandid Photography & Videography\n\nAll Raw Photos\n20 Edited Pics\nOne Camera Reel (30–60 sec)' },
      { id: 'pkg-elite', name: 'Elite', photo: null, price: 20000,
        features: 'Two sessions (Morning 2 hrs, Evening 2 hrs)\n\nCandid Photography & Videography\n\nAll Raw Photos\n30 Edited Pics\nOne Camera Video (1–2 min)' }
    ],
    addons: [
      { id: 'add-photos', name: 'Extra Edited Photos', unit: 'per image', rate: 150 },
      { id: 'add-reel', name: 'Additional Reel (30–60 sec)', unit: 'per reel', rate: 2000 },
      { id: 'add-hours', name: 'Extra shooting hours', unit: 'per hour', rate: 0 }
    ]
  }],
  quotes: []
};
