// Each channel's look: page colour, pattern, and a bright "chip" colour for its number, the credits and the logo.
const svg = (w, h, body) => ({ w, url: `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">${body}</svg>`)}")`, body, h });

const LOOKS = {
  '80s': { bg: '#ff4fa3', chip: '#29e0f0', tile: svg(150, 150, `<g fill="none" stroke="#29e0f0" stroke-width="9"><path d="M12 38l14-16 14 16 14-16 14 16"/><circle cx="116" cy="112" r="15"/></g><path d="M96 20l30 8-20 22z" fill="#ffe14a"/><g fill="#111"><circle cx="30" cy="98" r="4"/><circle cx="46" cy="98" r="4"/><circle cx="62" cy="98" r="4"/><circle cx="30" cy="114" r="4"/><circle cx="46" cy="114" r="4"/><circle cx="62" cy="114" r="4"/></g>`) },
  altgrunge: { bg: '#a5281f', chip: '#d9c48a', tile: svg(120, 120, `<g fill="#000" opacity=".5"><path d="M0 0h44v120H0zM0 0h120v44H0z"/></g><g fill="#d9c48a" opacity=".55"><path d="M80 0h4v120h-4zM0 80h120v4H0z"/></g>`) },
  poppunk: { bg: '#ff5a1f', chip: '#ff7a3d', tile: svg(80, 80, `<path d="M0 0h40v40H0zM40 40h40v40H40z" fill="#111"/>`) },
  punk: { bg: '#1f6bff', chip: '#5aa2ff', tile: svg(120, 130, `<path d="M0 38l20-26 20 26 20-26 20 26 20-26 20 26v18l-20-26-20 26-20-26-20 26-20-26L0 56z" fill="#0b0b0d"/><g fill="#fff"><path d="M6 112l14-34 14 34zM46 112l14-34 14 34zM86 112l14-34 14 34z"/></g><g fill="#0b0b0d" opacity=".35"><path d="M20 78l14 34H20zM60 78l14 34H60zM100 78l14 34H100z"/></g>`) },
  metal: { bg: '#17171a', chip: '#ff3b30', tile: svg(170, 170, `<g fill="#c3150f"><path d="M50 8L18 66h24L26 118l52-66H52l22-44z"/><path d="M136 78l-26 46h19l-13 40 42-52h-21l17-34z"/></g>`) },
  numetal: { bg: '#b6f22a', chip: '#b6f22a', tile: svg(160, 160, `<g fill="#141414"><path d="M8 40Q44 4 78 34Q52 26 40 48Q66 40 84 62Q48 54 30 76Q34 52 8 40z"/><path d="M152 118Q116 154 82 124Q108 132 120 110Q94 118 76 96Q112 104 130 82Q126 106 152 118z"/></g>`) },
  indie: { bg: '#f3ecdf', chip: '#ff6a5e', tile: svg(72, 72, `<path d="M0 0h36v72H0z" fill="#d9261c"/>`) },
  emo: { bg: '#121214', chip: '#ff4d9a', tile: svg(110, 150, `<path d="M55 0l55 75-55 75L0 75z" fill="#ff2e88"/><path d="M0 0l110 150M110 0L0 150" stroke="#fff" stroke-width="3" stroke-dasharray="7 7" fill="none"/>`) },
  modernemo: { bg: '#79d6b4', chip: '#8fe3c4', tile: svg(160, 160, `<g fill="none" stroke="#14463a" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"><path d="M14 72V42l27-24 27 24v30z" fill="#fff6e0"/><path d="M35 72V54h13v18M56 29V17h8v19"/><path d="M118 152v-34M118 142q-14 0-16-13M118 136q13-1 15-12"/></g><g fill="#ff8f6b"><circle cx="118" cy="92" r="9"/><circle cx="107" cy="103" r="9"/><circle cx="129" cy="103" r="9"/><circle cx="118" cy="114" r="9"/></g><circle cx="118" cy="103" r="7" fill="#fff6e0"/><path d="M112 34l4 11 11 4-11 4-4 11-4-11-11-4 11-4zM36 112l4 11 11 4-11 4-4 11-4-11-11-4 11-4z" fill="#fff6e0"/>`) },
  industrial: { bg: '#ffc400', chip: '#ffc400', tile: svg(120, 120, `<path d="M0 0h60L0 60zM120 0v60l-60 60H0z" fill="#111"/>`) },
  hiphop: { bg: '#ffb300', chip: '#ffb300', tile: svg(120, 120, `<path d="M0 0h60L30 52z" fill="#d6201f"/><path d="M60 0h60L90 52z" fill="#0b8f3c"/><path d="M0 120h60L30 68z" fill="#111"/><path d="M60 120h60L90 68z" fill="#5a22c9"/>`) },
  poprnb: { bg: '#8fdcff', chip: '#c9a6ff', tile: svg(150, 150, `<g fill="none" stroke="#fff"><circle cx="42" cy="42" r="30" stroke-width="12"/><circle cx="116" cy="112" r="22" stroke-width="9"/></g><circle cx="112" cy="36" r="13" fill="#b68cff"/><circle cx="38" cy="116" r="17" fill="#ff9ad5"/>`) },
  onehit: { bg: '#ffe000', chip: '#ffe000', tile: svg(150, 150, `<path id="s" d="M75 14l10 32 28-19-13 31 34 2-30 16 25 23-34-5 6 33-26-22-26 22 6-33-34 5 25-23-30-16 34-2-13-31 28 19z" fill="#ff2f6d"/>`) },
};
const ids = Object.keys(LOOKS);
export const chip = (id) => (LOOKS[id] || LOOKS['80s']).chip;

// The logo: fat extruded letters filled with a channel's pattern, tagged over with a marker.
const LETTERS = 'M0 0h22v48h30v22H0zM56 70L76 0h26l20 70H99l-3-13H82l-3 13zM86 40h7l-3.5-16zM124 0h58v22h-18v48h-22V22h-18zM190 0h52v20h-30v6h24v18h-24v6h30v20h-52z';
const SCRAWL = 'M150 54C136 46 122 58 134 68C146 76 146 90 124 87M164 60L159 88M194 63C178 54 168 70 176 81C184 88 194 76 196 62C194 82 193 108 176 106C166 104 170 96 178 93M210 61L205 88M208 74C216 60 230 58 227 73L223 88M258 64C242 55 232 74 240 84C248 90 258 78 260 63C257 78 257 87 266 86M283 34C279 52 274 74 277 88';
export function logo(id) {
  const k = LOOKS[id] || LOOKS['80s'], s = 0.5;
  let depth = '';
  for (let i = 9; i > 0; i--) depth += `<path d="${LETTERS}" transform="translate(${i} ${i})"/>`;
  return `<defs><pattern id="fill" width="${k.tile.w * s}" height="${k.tile.h * s}" patternUnits="userSpaceOnUse"><g transform="scale(${s})"><path d="M0 0h200v200H0z" fill="${k.bg}"/>${k.tile.body}</g></pattern></defs>
    <g fill-rule="evenodd"><g fill="#000" stroke="#000" stroke-width="9" stroke-linejoin="round">${depth}</g>
    <path d="${LETTERS}" fill="#fff" stroke="#fff" stroke-width="5" stroke-linejoin="round"/><path d="${LETTERS}" fill="url(#fill)"/></g>
    <g fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="${SCRAWL}M169 45v.5" stroke="#000" stroke-width="16"/><path d="${SCRAWL}M169 45v.5" stroke="#fff" stroke-width="7"/></g>`;
}

let flicker = 0;
const calm = matchMedia('(prefers-reduced-motion: reduce)');
// Dress the page for a channel. The logo riffles through a few looks, then settles on one.
export function wear(id) {
  const k = LOOKS[id] || LOOKS['80s'], root = document.documentElement.style;
  root.setProperty('--bg', k.bg); root.setProperty('--tile', k.tile.url); root.setProperty('--tile-size', k.tile.w + 'px'); root.setProperty('--chip', k.chip);
  riffle(id);
}
// The logo never wears the page's own pattern, so it always stands out.
export function riffle(id) {
  const art = document.getElementById('logo'), others = ids.filter((x) => x !== id);
  let at = Math.floor(Math.random() * others.length), n = 0;
  const next = () => { at = (at + 3) % others.length; art.innerHTML = logo(others[at]); };
  clearInterval(flicker); next();
  if (!calm.matches) flicker = setInterval(() => { next(); if (++n > 6) clearInterval(flicker); }, 260);
}
