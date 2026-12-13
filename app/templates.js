// Quotation designs. Each one is a set of CSS variables plus a layout ("card" or "hero").
// To add a design, copy an entry, give it a new id and change the colours and fonts.
window.TEMPLATES = [
  { id: 'sage', name: 'Sage', note: 'Matches the Canva quote', layout: 'card', v: {
    bg: '#f5f4ec', ink: '#4d3e33', head: '#6e5646', muted: '#9a8878', card: '#d7dccb', ph: '#c9d0bd', line: '#d9d3c2',
    tot: '#d7dccb', totInk: '#6e5646', wm: '#3d3129', hf: 'Cinzel', hs: 'normal', hw: 400, hsp: '3px', tt: 'uppercase',
    bf: 'Lora', r: '30px', pr: '24px', bd: 'none' } },
  { id: 'blush', name: 'Blush', note: 'Arched cards, for baby & maternity', layout: 'card', v: {
    bg: '#f8efeb', ink: '#5a3e45', head: '#7a4b57', muted: '#b08b92', card: '#efd8d3', ph: '#e5c6c1', line: '#ead2cd',
    tot: '#7a4b57', totInk: '#ffffff', wm: '#5a3e45', hf: 'Playfair Display', hs: 'italic', hw: 400, hsp: '0.5px', tt: 'none',
    bf: 'Lora', r: '140px 140px 26px 26px', pr: '120px 120px 16px 16px', bd: 'none' } },
  { id: 'noir', name: 'Noir Gold', note: 'Dark & premium, for weddings', layout: 'card', v: {
    bg: '#1c201d', ink: '#d9d2c3', head: '#c9a96a', muted: '#8f8a7c', card: '#252a26', ph: '#323833', line: '#3a403b',
    tot: '#c9a96a', totInk: '#1c201d', wm: '#c9a96a', hf: 'Cinzel', hs: 'normal', hw: 400, hsp: '4px', tt: 'uppercase',
    bf: 'Lora', r: '4px', pr: '2px', bd: '1px solid #5a5140' } },
  { id: 'ivory', name: 'Ivory Minimal', note: 'Clean white, modern sans', layout: 'card', v: {
    bg: '#ffffff', ink: '#2b2b2b', head: '#111111', muted: '#8c8c8c', card: '#f4f4f2', ph: '#e6e6e3', line: '#e3e3e0',
    tot: '#111111', totInk: '#ffffff', wm: '#111111', hf: 'Jost', hs: 'normal', hw: 300, hsp: '7px', tt: 'uppercase',
    bf: 'Jost', r: '14px', pr: '10px', bd: 'none' } },
  { id: 'editorial', name: 'Editorial', note: 'Big hero photo, magazine feel', layout: 'hero', v: {
    bg: '#f3efe7', ink: '#2a2622', head: '#2a2622', muted: '#8b8276', card: '#e7e0d3', ph: '#d8cfbf', line: '#d8d0c2',
    tot: '#2a2622', totInk: '#f3efe7', wm: '#2a2622', hf: 'Playfair Display', hs: 'normal', hw: 400, hsp: '0px', tt: 'none',
    bf: 'Jost', r: '0px', pr: '0px', bd: 'none' } },
  { id: 'olive', name: 'Linen Olive', note: 'Earthy, outdoor shoots', layout: 'card', v: {
    bg: '#eeeadf', ink: '#3f3d2e', head: '#5b5a3a', muted: '#8d8a72', card: '#dcd8c3', ph: '#c9c5ab', line: '#d7d1bf',
    tot: '#5b5a3a', totInk: '#eeeadf', wm: '#3f3d2e', hf: 'Playfair Display', hs: 'normal', hw: 400, hsp: '2px', tt: 'uppercase',
    bf: 'Lora', r: '18px', pr: '12px', bd: 'none' } },
  { id: 'teal', name: 'Midnight Teal', note: 'Deep & calm, evening events', layout: 'hero', v: {
    bg: '#0f2e31', ink: '#d8e6e2', head: '#e8d9b5', muted: '#8fb0aa', card: '#16413f', ph: '#1e5250', line: '#2a5753',
    tot: '#e8d9b5', totInk: '#0f2e31', wm: '#e8d9b5', hf: 'Cinzel', hs: 'normal', hw: 400, hsp: '3px', tt: 'uppercase',
    bf: 'Lora', r: '28px', pr: '22px', bd: 'none' } },
  { id: 'sand', name: 'Sunlit Sand', note: 'Warm & cheerful, birthdays', layout: 'card', v: {
    bg: '#fbf4e8', ink: '#4a3826', head: '#a9583a', muted: '#a58c71', card: '#f2e0c6', ph: '#e8cfa9', line: '#ecdcc2',
    tot: '#a9583a', totInk: '#ffffff', wm: '#4a3826', hf: 'Playfair Display', hs: 'normal', hw: 600, hsp: '1px', tt: 'none',
    bf: 'Jost', r: '44px', pr: '34px', bd: 'none' } }
];
