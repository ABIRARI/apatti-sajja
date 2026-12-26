// Neutral app icon: a shield with a flame-coloured check, drawn without any official emblem.
import sharp from "sharp";
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" fill="#12335b"/><path d="M50 18 76 28v22c0 17-11 27-26 33C35 77 24 67 24 50V28Z" fill="#fff"/><path d="m36 50 10 10 19-20" fill="none" stroke="#c2410c" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
for (const n of [192, 512]) await sharp(Buffer.from(svg), { density: 72 * (n / 100) }).resize(n, n).png().toFile(`public/icons/icon-${n}.png`);
