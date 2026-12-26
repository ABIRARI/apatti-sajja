// Draws the 18 circular "3D" category illustrations as SVG, all with one light source and style.
import { mkdirSync, writeFileSync } from "node:fs";

const seed = JSON.parse((await import("node:fs")).readFileSync(new URL("../lib/seed.json", import.meta.url)));
const out = new URL("../public/illustrations/", import.meta.url);
mkdirSync(out, { recursive: true });

const mix = (hex, to, t) =>
  "#" + [1, 3, 5].map((i) => Math.round(parseInt(hex.slice(i, i + 2), 16) * (1 - t) + to * t).toString(16).padStart(2, "0")).join("");
const light = (c, t = 0.45) => mix(c, 255, t);
const dark = (c, t = 0.3) => mix(c, 0, t);

// Shaded fills: each colour gets a lit top-left and a darker lower edge.
const palette = {
  red: "#e53935", orange: "#fb8c00", yellow: "#fdd835", blue: "#1e88e5", sky: "#4fc3f7", green: "#43a047",
  brown: "#8d5a3b", sand: "#d7a15c", grey: "#90a4ae", slate: "#546e7a", white: "#eceff1", skin: "#e0a47c",
  purple: "#7e57c2", pink: "#ec407a", teal: "#26a69a", black: "#37474f",
};
const defs = Object.entries(palette)
  .map(([n, c]) => `<linearGradient id="${n}" x1="0" y1="0" x2=".7" y2="1"><stop offset="0" stop-color="${light(c)}"/><stop offset=".55" stop-color="${c}"/><stop offset="1" stop-color="${dark(c)}"/></linearGradient>`)
  .join("");
const f = (n) => `url(#${n})`;

const flame = (x, y, s) =>
  `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0-70C8-40 48-28 46 14 45 46 24 62 0 62S-46 46-46 14C-46-8-34-22-24-34-22-18-16-10-8-8-18-34-10-54 0-70Z" fill="${f("red")}"/><path d="M2-30C6-8 30 0 28 26 27 46 14 58 0 58S-28 46-28 26C-28 10-18 0-12-8-10 4-6 8 0 10-6-6-4-20 2-30Z" fill="${f("orange")}"/><path d="M1 12C6 24 16 28 15 40 14 52 8 57 0 57S-15 51-15 40C-15 32-8 26-5 20-3 30 0 30 3 31 0 24 0 18 1 12Z" fill="${f("yellow")}"/></g>`;
const cloud = (x, y, s, n = "white") =>
  `<g transform="translate(${x} ${y}) scale(${s})" fill="${f(n)}"><path d="M-55 24C-76 24-80-8-55-13-54-38-24-46-9-30 4-56 48-48 48-17 76-18 78 24 52 24Z"/></g>`;
const bolt = (x, y, s) => `<path transform="translate(${x} ${y}) scale(${s})" d="M8-48-26 8H-4L-14 50 28-12H4L20-48Z" fill="${f("yellow")}" stroke="#c77800" stroke-width="3" stroke-linejoin="round"/>`;
const wave = (y, n, dx = 0) =>
  `<path transform="translate(${dx} 0)" d="M10 ${y}q18-16 36 0t36 0 36 0 36 0 36 0 24-2V240H-10Z" fill="${f(n)}"/>`;
const person = (x, y, s, shirt) =>
  `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-22 48V10c0-30 44-30 44 0v38Z" fill="${f(shirt)}"/><circle cy="-26" r="17" fill="${f("skin")}"/></g>`;
const house = (x, y, s, roof = "red") =>
  `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-34 0H34V44H-34Z" fill="${f("sand")}"/><path d="M-44 4 0-36 44 4Z" fill="${f(roof)}"/><path d="M-10 18H10V44H-10Z" fill="${f("brown")}"/></g>`;

const art = {
  fire: flame(100, 106, 1.15),
  flood: house(100, 78, 1.3) + wave(132, "sky") + wave(154, "blue", -18),
  earthquake:
    `<g transform="rotate(-7 80 110)">${house(78, 92, 1.1)}</g><g transform="rotate(8 135 110)"><path d="M112 66h40v78h-40Z" fill="${f("grey")}"/><path d="M120 76h9v12h-9zm17 0h9v12h-9zm-17 24h9v12h-9zm17 0h9v12h-9z" fill="${f("sky")}"/></g><path d="M20 140h160v50H20Z" fill="${f("brown")}"/><path d="m104 138-12 18 15 8-14 26h16l13-27-14-9 9-16Z" fill="#3b2418"/>`,
  lightning: cloud(100, 68, 1.15, "slate") + bolt(102, 130, 1.25),
  cyclone:
    `<g fill="none" stroke-linecap="round" stroke="${f("white")}">` +
    [[58, 130, 16], [78, 104, 15], [102, 80, 13], [124, 58, 12], [146, 38, 10]].map(([y, w, h], i) => `<path d="M${100 - w / 2 + (i % 2 ? 9 : -5)} ${y}q${w / 2} ${h * 1.6} ${w} 0" stroke-width="${h}"/>`).join("") +
    `</g>`,
  heatwave:
    `<g stroke="${f("orange")}" stroke-width="10" stroke-linecap="round">${[0, 45, 90, 135, 180, 225, 270, 315].map((a) => `<path transform="rotate(${a} 82 82)" d="M82 30v-8"/>`).join("")}</g><circle cx="82" cy="82" r="38" fill="${f("yellow")}"/><g transform="translate(136 112)"><rect x="-13" y="-52" width="26" height="80" rx="13" fill="${f("white")}"/><circle cy="34" r="22" fill="${f("red")}"/><rect x="-5" y="-38" width="10" height="70" rx="5" fill="${f("red")}"/></g>`,
  landslide:
    `<path d="M20 170 20 62 58 40 100 92 170 162v8Z" fill="${f("brown")}"/><path d="M58 40 100 92 82 100 62 78 48 90Z" fill="${f("sand")}"/>` +
    [[108, 84, 17], [134, 118, 22], [100, 130, 13], [162, 148, 17]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f("grey")}"/>`).join("") + `<path d="M10 166h180v30H10Z" fill="${f("slate")}"/>`,
  drought:
    `<circle cx="140" cy="54" r="24" fill="${f("yellow")}"/><path d="M10 128q90-22 180 0v70H10Z" fill="${f("sand")}"/><g stroke="#8a5a28" stroke-width="4" fill="none" stroke-linejoin="round"><path d="m58 122 12 24-18 16 8 30M70 146l30 8 14 24M100 154l24-18 28 10 16 24M124 136l-6-16"/></g><path d="M70 122V66m0 22L46 70m24 4 22-24M46 70l-4-18m4 18-18 2" stroke="${f("brown")}" stroke-width="9" fill="none" stroke-linecap="round"/>`,
  "gas-leak":
    `<g transform="translate(78 108)"><rect x="-34" y="-36" width="68" height="94" rx="24" fill="${f("red")}"/><path d="M-20-36v-18h40v18" fill="none" stroke="${f("slate")}" stroke-width="9"/><rect x="-7" y="-52" width="14" height="17" fill="${f("grey")}"/><rect x="-34" y="2" width="68" height="14" fill="#fff" opacity=".85"/></g>` +
    cloud(142, 72, 0.5, "green") + cloud(150, 116, 0.34, "green") + cloud(130, 40, 0.28, "green"),
  electrical:
    `<g transform="translate(70 96) rotate(-18)"><rect x="-30" y="-26" width="60" height="62" rx="16" fill="${f("white")}"/><path d="M-16-52h10v30h-10zm22 0h10v30H6Z" fill="${f("grey")}"/><path d="M0 36q0 44-40 50" fill="none" stroke="${f("black")}" stroke-width="12" stroke-linecap="round"/></g>` + bolt(136, 100, 1.3),
  "road-accident":
    `<path d="M10 140h180v60H10Z" fill="${f("slate")}"/><path d="M28 168h30m26 0h30m26 0h30" stroke="#fff" stroke-width="6"/><g transform="translate(78 112) rotate(-6)"><path d="M-52 26V2l14-6 14-28h40l20 28 18 6v24Z" fill="${f("blue")}"/><path d="M-18-24h14v20h-24zm22 0h10l14 20H4Z" fill="${f("sky")}"/><circle cx="-28" cy="28" r="14" fill="${f("black")}"/><circle cx="34" cy="28" r="14" fill="${f("black")}"/></g><path d="M148 52 176 102H120Z" fill="${f("yellow")}" stroke="#c62828" stroke-width="7" stroke-linejoin="round"/><path d="M148 70v14m0 9v1" stroke="#222" stroke-width="7" stroke-linecap="round"/>`,
  "first-aid":
    `<path d="M76 66V50q0-8 8-8h32q8 0 8 8v16" fill="none" stroke="${f("slate")}" stroke-width="10"/><rect x="42" y="64" width="116" height="90" rx="18" fill="${f("white")}"/><path d="M88 82h24v16h16v24h-16v16H88v-16H72V98h16Z" fill="${f("red")}"/>`,
  stampede:
    person(56, 92, 0.95, "teal") + person(144, 92, 0.95, "purple") + person(100, 84, 1.05, "orange") + person(74, 126, 1.1, "pink") + person(128, 128, 1.1, "blue"),
  industrial:
    cloud(78, 52, 0.55, "grey") + cloud(122, 36, 0.4, "grey") +
    `<path d="M62 78h20v70H62Zm34-18h20v88H96Z" fill="${f("red")}"/><path d="M36 164v-56l36 22v-22l36 22v-22l36 22V90h22v74Z" fill="${f("slate")}"/><path d="M50 140h16v14H50zm34 0h16v14H84zm34 0h16v14h-16z" fill="${f("yellow")}"/>`,
  drowning:
    `<circle cx="84" cy="100" r="20" fill="${f("skin")}"/><path d="M106 122 132 62" stroke="${f("skin")}" stroke-width="14" stroke-linecap="round"/><path d="M132 62l-6-14m6 14 4-16m-4 16 14-8" stroke="${f("skin")}" stroke-width="7" stroke-linecap="round"/>` +
    wave(116, "sky", -6) + wave(140, "blue", -24) + `<g transform="translate(148 124)"><circle r="22" fill="none" stroke="${f("white")}" stroke-width="13"/><circle r="22" fill="none" stroke="${f("red")}" stroke-width="13" stroke-dasharray="17 17.6"/></g>`,
  "forest-fire":
    [[52, 112, 1], [148, 118, 0.9], [100, 96, 1.1]].map(([x, y, s]) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-6 20H6V54H-6Z" fill="${f("brown")}"/><path d="M0-52 24-12H12L34 26h-68l22-38h-12Z" fill="${f("green")}"/></g>`).join("") + flame(66, 148, 0.55) + flame(116, 140, 0.72) + flame(158, 152, 0.45),
  biological:
    `<g stroke="${f("green")}" stroke-width="10" stroke-linecap="round">${[0, 40, 80, 120, 160, 200, 240, 280, 320].map((a) => `<path transform="rotate(${a} 100 100)" d="M100 52V34"/>`).join("")}</g>` +
    [0, 40, 80, 120, 160, 200, 240, 280, 320].map((a) => `<circle transform="rotate(${a} 100 100)" cx="100" cy="32" r="9" fill="${f("green")}"/>`).join("") +
    `<circle cx="100" cy="100" r="50" fill="${f("green")}"/><g fill="#1b5e20" opacity=".55"><circle cx="82" cy="86" r="12"/><circle cx="120" cy="104" r="9"/><circle cx="94" cy="122" r="7"/><circle cx="118" cy="74" r="6"/></g>`,
  preparedness:
    `<path d="M72 72V58q0-16 28-16t28 16v14" fill="none" stroke="${f("black")}" stroke-width="10"/><rect x="50" y="64" width="100" height="104" rx="30" fill="${f("orange")}"/><rect x="66" y="112" width="68" height="44" rx="12" fill="${f("red")}"/><path d="M93 118h14v10h10v13h-10v10H93v-10H83v-13h10Z" fill="#fff"/><g transform="translate(152 120) rotate(14)"><rect x="-11" y="-16" width="22" height="56" rx="6" fill="${f("slate")}"/><path d="M-17-34h34L11-16h-22Z" fill="${f("yellow")}"/></g>`,
};

for (const [id, , , color] of seed.categories) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200"><defs>${defs}<radialGradient id="bg" cx=".35" cy=".25" r=".9"><stop offset="0" stop-color="${light(color, 0.93)}"/><stop offset="1" stop-color="${light(color, 0.62)}"/></radialGradient><clipPath id="c"><circle cx="100" cy="100" r="96"/></clipPath></defs><circle cx="100" cy="100" r="96" fill="url(#bg)"/><g clip-path="url(#c)"><ellipse cx="100" cy="172" rx="64" ry="9" fill="${dark(color, 0.4)}" opacity=".18"/>${art[id]}<path d="M22 74C36 34 80 12 122 20 82 26 44 50 22 74Z" fill="#fff" opacity=".5"/></g><circle cx="100" cy="100" r="96" fill="none" stroke="${color}" stroke-width="7"/></svg>`;
  writeFileSync(new URL(`${id}.svg`, out), svg);
}
console.log(`${seed.categories.length} illustrations written`);
