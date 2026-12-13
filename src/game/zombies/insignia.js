// Single ink stencils. The map and perspective markers share the same dies.
export const plates={
  signal:'M14 13a3 3 0 1 1 4 0l6 17h-4l-1-4h-6l-1 4H8Zm2 3-2 7h4ZM10 4Q2 11 10 17l2-2Q6 11 12 6ZM6 1Q-6 11 6 21l2-2Q-2 11 8 3ZM22 4Q30 11 22 17l-2-2q6-4 0-9ZM26 1Q38 11 26 21l-2-2q10-8 0-16Z',
  depot:'M2 9h28v18H2Zm3 3v12h22V12Zm3 4h16v5H8Zm3-8V4h10v4h-3V7h-4v1Z',
  lift:'M2 4h28v2H18v4h3l6 5v5H11l-4-4H2V9h3l1 4h4l3-3h2V6H2Zm17 9v3h5l-4-3ZM12 21h3v2h6v-2h3v2h4v2H9v-2h3ZM1 27h30v2H1Z',
  heart:'M16 29 3 16C-5 6 9-3 16 7 23-3 37 6 29 16ZM6 14v3h6l2-3 3 8 4-6h5v-3h-7l-1 2-3-8-5 7Z',
  armor:'M16 1 29 6v9q-1 9-13 16Q4 24 3 15V6Zm0 4L7 9v6q1 7 9 12Zm3 4v13l3-4V10Z',
  plus:'M11 2h10v9h9v10h-9v9H11v-9H2V11h9Z',
  arc:'M13 1h13L16 13h11L7 32l6-15H5Z',
  spark:'M16 1l3 10 9-6-5 10 9 2-10 3 5 10-9-6-3 8-2-9-10 4 6-9-9-3 10-2-5-9 9 6Z',
  nova:'M16 1a15 15 0 1 1 0 30 15 15 0 1 1 0-30Zm0 3a12 12 0 1 0 0 24 12 12 0 1 0 0-24Zm0 2 3 7 7 3-7 3-3 7-3-7-7-3 7-3Z',
  surge:'M5 16 16 5l11 11v6L16 12 5 22Zm0 10 11-11 11 11v5L16 21 5 31Z',
  wings:'M0 5l13 5v5L3 12Zm32 0-13 5v5l10-3ZM4 15l9 3v4l-7-2Zm24 0-9 3v4l7-2ZM8 23l8 2 8-2-8 7Z',
  double:'M1 6h14v11l-9 5h9v5H1v-9l9-5v-2H1Zm16 8 4-3 3 4 3-4 4 3-4 5 4 6-4 3-3-5-3 5-4-3 4-6Z',
  skull:'M16 1Q2 1 2 13L4 21 9 24 10 29 13 30 13 26 15 26 15 31 17 31 17 26 19 26 19 30 22 29 23 24 28 21 30 13Q30 1 16 1ZM6 12 14 15Q12 21 7 18ZM26 12 18 15Q20 21 25 18ZM16 18 13 23 19 23Z',
  radio:'M2 8h7l18-7 1 2-14 5h16v21H2Zm3 4v3h22v-3Zm0 6v2h12v-2Zm0 5v2h12v-2Zm18-5a4 4 0 1 0 0 8 4 4 0 1 0 0-8Z',
  ally:'M16 3a6 6 0 1 1 0 12 6 6 0 1 1 0-12ZM3 29v-7l8-5 5 6 5-6 8 5v7Z',
  star:'M16 1l4 10 11 1-8 7 2 11-9-6-9 6 2-11-8-7 11-1Z',
  radar:'M16 1A15 15 0 1 1 1 16H4A12 12 0 1 0 16 4Zm0 6a9 9 0 1 1-9 9h3a6 6 0 1 0 6-6ZM3 1l12 12a3 3 0 1 1-2 2L1 3Z',
};
export const siteArt=['signal','depot','lift'];
export const perkArt=['arc','plus','armor'];
export const powerArt=['double','surge','wings'];
export const shopArt=['spark','arc','nova','surge','heart','depot'];
export const stencil=kind=>`<svg viewBox="0 0 32 32" aria-hidden="true" fill="currentColor"><path fill-rule="evenodd" d="${plates[kind]}"/></svg>`;
export const skull=stencil('skull');
export function stamp(node,kind) {
  if(node.dataset.die===kind) return;
  node.dataset.die=kind;
  node.innerHTML=stencil(kind);
}
