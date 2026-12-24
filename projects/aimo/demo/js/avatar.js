/* Draws the child's avatar as layered SVG.
   Every value used in the markup comes from the lists below, never from user text. */
(function (root) {
  'use strict';

  const SKIN = {
    porcelain: { name: 'Lightest', light: '#ffe9dc', base: '#fbd0b8', shade: '#e6a486', blush: '#f58d83' },
    peach:     { name: 'Light', light: '#ffdcc2', base: '#f3b991', shade: '#d28d64', blush: '#ee7d6b' },
    honey:     { name: 'Medium light', light: '#f5cb9f', base: '#dfa06c', shade: '#b87645', blush: '#dd6b4f' },
    caramel:   { name: 'Medium', light: '#dea878', base: '#bd7d4b', shade: '#925630', blush: '#c2523d' },
    chestnut:  { name: 'Medium dark', light: '#b87d55', base: '#8f5835', shade: '#673a20', blush: '#a33f33' },
    cocoa:     { name: 'Dark', light: '#8d5c42', base: '#653d2a', shade: '#432518', blush: '#8c3830' }
  };

  const HAIR_COLOUR = {
    black:  { name: 'Black', light: '#54494c', base: '#2c2527', shade: '#151113' },
    brown:  { name: 'Brown', light: '#92664a', base: '#5f3d2a', shade: '#382116' },
    chest:  { name: 'Light brown', light: '#c08a5c', base: '#925f38', shade: '#603a1f' },
    blonde: { name: 'Blonde', light: '#fbe19c', base: '#e2b55b', shade: '#ad7f33' },
    red:    { name: 'Red', light: '#ee9058', base: '#c45a2a', shade: '#833315' },
    blue:   { name: 'Blue', light: '#8dbdf3', base: '#4c86d3', shade: '#2b559a' },
    pink:   { name: 'Pink', light: '#fbb6d6', base: '#e87aac', shade: '#b04a7c' }
  };

  const EYES = {
    brown: { name: 'Brown', light: '#a8693a', base: '#5b3118' },
    hazel: { name: 'Hazel', light: '#b79a4d', base: '#6b5423' },
    green: { name: 'Green', light: '#79b56e', base: '#33683a' },
    blue:  { name: 'Blue', light: '#74b6ea', base: '#2a66a5' },
    grey:  { name: 'Grey', light: '#a9b6c0', base: '#586975' }
  };

  const CLOTHES = {
    denim:  { name: 'Blue', light: '#a5c3e2', base: '#7399c2', shade: '#4b6f98' },
    rose:   { name: 'Pink', light: '#fbc0d5', base: '#ea8fb0', shade: '#bb5f84' },
    leaf:   { name: 'Green', light: '#b7dfae', base: '#82bb7d', shade: '#548a54' },
    sun:    { name: 'Yellow', light: '#ffe5a0', base: '#f4c354', shade: '#c08f29' },
    plum:   { name: 'Purple', light: '#cdb8ec', base: '#9f82cf', shade: '#6f539f' },
    stone:  { name: 'Grey', light: '#d3d7dd', base: '#a1a9b4', shade: '#6d7683' }
  };

  const HAIR = {
    short: 'Short', curly: 'Curly', buzz: 'Very short', afro: 'Afro', long: 'Long',
    bob: 'Bob', puffs: 'Puffs', braids: 'Braids', scarf: 'Headscarf'
  };

  const EXTRAS = { glasses: 'Glasses', headphones: 'Headphones', hearing: 'Hearing aid' };
  const MOODS = ['happy', 'calm', 'sad', 'angry', 'scared', 'surprised', 'tired'];

  let uid = 0;

  function grad(id, c, cx, cy, r) {
    return `<radialGradient id="${id}" cx="${cx}" cy="${cy}" r="${r}">
      <stop offset="0" stop-color="${c.light}"/><stop offset=".55" stop-color="${c.base}"/>
      <stop offset="1" stop-color="${c.shade}"/></radialGradient>`;
  }

  const circles = (list, fill) =>
    list.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`).join('');

  /* Each style returns a layer behind the body and a layer over the face. */
  function hair(style, id, h) {
    const f = `url(#${id}hair)`;
    const strands = (d) => `<path d="${d}" fill="none" stroke="${h.light}" stroke-width="4" stroke-linecap="round" opacity=".55"/>`;
    const parted = `<path d="M111 180C100 98 140 52 200 52s100 46 89 128c-7-32-28-64-89-86-61 22-82 54-89 86Z" fill="${f}"/>
      ${strands('M184 64c-32 8-52 30-60 58M216 64c32 8 52 30 60 58M200 58v28')}`;

    switch (style) {
      case 'curly': return {
        back: circles([[120, 130, 34], [280, 130, 34], [200, 84, 62]], h.shade),
        front: circles([[116, 154, 20], [284, 154, 20], [118, 122, 25], [282, 122, 25], [136, 90, 28], [264, 90, 28],
          [166, 66, 29], [234, 66, 29], [200, 58, 30], [152, 112, 22], [184, 100, 24], [218, 102, 23], [248, 112, 21]], f)
      };
      case 'afro': return {
        back: `<circle cx="200" cy="124" r="118" fill="${f}"/>`,
        front: circles([[118, 146, 24], [282, 146, 24], [130, 112, 28], [270, 112, 28], [158, 88, 28], [242, 88, 28], [200, 78, 32]], f)
      };
      case 'buzz': return {
        back: '',
        front: `<path d="M114 168C108 96 148 62 200 62s92 34 86 106c-8-26-16-44-34-56-32-10-72-10-104 0-18 12-26 30-34 56Z" fill="${f}" opacity=".9"/>`
      };
      case 'long': return {
        back: `<path d="M104 160C96 74 146 44 200 44s104 30 96 116c-3 60 14 120 4 176-60 26-140 26-200 0-10-56 7-116 4-176Z" fill="${f}"/>`,
        front: parted
      };
      case 'bob': return {
        back: `<path d="M102 160C94 74 146 44 200 44s106 30 98 116c0 46 8 78-8 104-50 18-130 18-180 0-16-26-8-58-8-104Z" fill="${f}"/>`,
        front: `<path d="M110 196C96 96 140 48 200 48s104 48 90 148c-3-22-8-42-16-56-48-14-100-14-148 0-8 14-13 34-16 56Z" fill="${f}"/>
          ${strands('M150 72c-14 18-20 38-20 56M200 62v60M250 72c14 18 20 38 20 56M176 66c-6 18-8 38-8 54M224 66c6 18 8 38 8 54')}`
      };
      case 'puffs': return {
        back: `<circle cx="112" cy="76" r="44" fill="${f}"/><circle cx="288" cy="76" r="44" fill="${f}"/>`,
        front: parted
      };
      case 'braids': {
        const plait = (x) => [0, 1, 2, 3, 4].map(i =>
          `<ellipse cx="${x}" cy="${206 + i * 28}" rx="${17 - i}" ry="19" fill="${f}"/>`).join('') +
          `<rect x="${x - 10}" y="330" width="20" height="9" rx="4" fill="#f2a33c"/><ellipse cx="${x}" cy="348" rx="10" ry="13" fill="${f}"/>`;
        return { back: plait(108) + plait(292), front: parted };
      }
      case 'scarf': return {
        back: `<path d="M98 160C92 72 146 40 200 40s108 32 102 120c0 60 10 110 4 176H94c-6-66 4-116 4-176Z" fill="url(#${id}scarf)"/>`,
        front: `<path fill-rule="evenodd" d="M98 170C90 76 146 40 200 40s110 36 102 130c-4 70-34 134-102 142-68-8-98-72-102-142Zm26 8c2 50 34 86 76 86s74-36 76-86c0-52-30-80-76-80s-76 28-76 80Z" fill="url(#${id}scarf)"/>
          <path d="M136 268c30 34 96 36 130-4M150 292c30 18 72 16 98-6" fill="none" stroke="#000" stroke-opacity=".14" stroke-width="4" stroke-linecap="round"/>`
      };
      default: return {
        back: `<path d="M108 170C98 90 140 52 200 52s102 38 92 118Z" fill="${h.shade}"/>`,
        front: `<path d="M110 186C98 150 98 116 112 98c-6-2-10-1-16 3 4-16 16-28 32-32-2-6-6-9-12-11 18-8 36-5 48 1 6-12 18-20 34-20-4 4-5 8-4 12 22-10 48-8 66 8-6 0-10 1-13 4 20 5 36 20 41 40-5-3-9-3-13-1 14 22 14 52 3 84-4-20-8-36-16-50-14-2-24-8-32-20-6 14-20 22-38 22 5-5 8-10 9-17-18 14-36 20-58 17-15 12-24 28-29 48Z" fill="${f}"/>
          ${strands('M150 74c-14 8-24 20-28 36M182 60c-14 10-24 24-26 44M222 58c-10 12-14 26-14 38M250 72c-4 10-4 20 0 32M272 96c-2 8 0 18 6 28')}`
      };
    }
  }

  function brows(mood, colour) {
    const d = {
      happy: 'M148 142q17-13 34-5M218 137q17-8 34 5',
      calm: 'M148 145q17-9 34-3M218 142q17-6 34 3',
      sad: 'M146 150q16-6 34-18M220 132q18 12 34 18',
      angry: 'M146 136q20 4 38 18M216 154q18-14 38-18',
      scared: 'M146 140q14-14 34-20M220 120q20 6 34 20',
      surprised: 'M146 130q18-16 36-6M218 124q18-10 36 6',
      tired: 'M148 150q17-6 34-2M218 148q17-4 34 2'
    }[mood];
    return `<path d="${d}" fill="none" stroke="${colour}" stroke-width="7" stroke-linecap="round"/>`;
  }

  function mouth(mood) {
    const line = (d) => `<path d="${d}" fill="none" stroke="#7d2f33" stroke-width="5" stroke-linecap="round"/>`;
    switch (mood) {
      case 'happy': return `<path d="M168 216q32 11 64 0c-2 25-15 36-32 36s-30-11-32-36Z" fill="#74242e"/>
        <path d="M172 218q28 9 56 0l-3 10q-25 7-50 0Z" fill="#fff"/><path d="M182 243c8-9 28-9 36 0-9 12-27 12-36 0Z" fill="#ee7a7c"/>`;
      case 'sad': return line('M180 239q20-18 40 0');
      case 'angry': return line('M178 236q22-11 44 0');
      case 'scared': return `<path d="M176 236c6-16 42-16 48 0-8 9-14 3-24 3s-16 6-24-3Z" fill="#74242e"/>`;
      case 'surprised': return '<ellipse cx="200" cy="233" rx="13" ry="17" fill="#74242e"/><ellipse cx="200" cy="243" rx="8" ry="5" fill="#ee7a7c"/>';
      case 'tired': return line('M187 232q13 4 26 0');
      default: return line('M176 224q24 20 48 0');
    }
  }

  function eye(x, mood, id) {
    const wide = mood === 'surprised' || mood === 'scared' ? 1.12 : 1;
    const ry = 22 * wide;
    const lid = mood === 'tired' ? 0.52 : mood === 'angry' ? 0.24 : 0;
    const top = 176 - ry;
    const small = mood === 'scared' ? 0.8 : 1;
    return `<g class="eye">
      <clipPath id="${id}eye${x}"><ellipse cx="${x}" cy="176" rx="${19 * wide}" ry="${ry}"/></clipPath>
      <g clip-path="url(#${id}eye${x})">
        <rect x="${x - 24}" y="148" width="48" height="56" fill="#fff"/>
        <circle cx="${x}" cy="178" r="${14 * small}" fill="url(#${id}iris)"/>
        <circle cx="${x}" cy="178" r="${7.5 * small}" fill="#17100f"/>
        <circle cx="${x + 5}" cy="171" r="4.5" fill="#fff"/><circle cx="${x - 5}" cy="184" r="2" fill="#fff" opacity=".7"/>
        <rect x="${x - 24}" y="${top}" width="48" height="7" fill="#000" opacity=".12"/>
        ${lid ? `<rect x="${x - 24}" y="${top - 2}" width="48" height="${ry * 2 * lid + 2}" fill="url(#${id}lid)"/>` : ''}
      </g>
      ${lid
        ? `<path d="M${x - 18} ${top + ry * 2 * lid}h36" stroke="#3a2420" stroke-width="4" stroke-linecap="round"/>`
        : `<path d="M${x - 19 * wide} ${176 - 5}C${x - 14} ${top - 3} ${x + 14} ${top - 3} ${x + 19 * wide} ${176 - 5}" fill="none" stroke="#3a2420" stroke-width="4" stroke-linecap="round"/>`}
    </g>`;
  }

  function extras(list, id) {
    let s = '';
    if (list.includes('glasses')) s += `<g fill="#fff" fill-opacity=".14" stroke="#4b4f66" stroke-width="5">
      <rect x="136" y="150" width="58" height="54" rx="25"/><rect x="206" y="150" width="58" height="54" rx="25"/>
      <path d="M194 173q6-5 12 0M136 172l-20-4M264 172l20-4" fill="none" stroke-linecap="round"/></g>`;
    if (list.includes('hearing')) s += `<path d="M292 160c12 6 13 24 3 34M290 196q-7 2-8-6" fill="none" stroke="#4d8fe0" stroke-width="7" stroke-linecap="round"/>`;
    if (list.includes('headphones')) s += `<path d="M103 172C88-10 312-10 297 172" fill="none" stroke="#59607d" stroke-width="13" stroke-linecap="round"/>
      <path d="M106 130C112 6 288 6 294 130" fill="none" stroke="#8b93b4" stroke-width="3" stroke-linecap="round"/>
      <rect x="84" y="146" width="34" height="66" rx="16" fill="url(#${id}cup)"/><rect x="282" y="146" width="34" height="66" rx="16" fill="url(#${id}cup)"/>`;
    return s;
  }

  /* options: { mood, faceOnly } */
  function draw(p, options) {
    const o = Object.assign({ mood: 'happy', faceOnly: false }, options);
    const mood = MOODS.includes(o.mood) ? o.mood : 'happy';
    const id = `av${++uid}`;
    const s = SKIN[p.skin], h = HAIR_COLOUR[p.hairColour], c = CLOTHES[p.clothes], e = EYES[p.eyes];
    const cloth = p.clothes === 'plum' ? CLOTHES.sun : CLOTHES.plum; // scarf always contrasts with the top
    const hr = hair(p.hair, id, h);
    const browColour = p.hair === 'scarf' ? HAIR_COLOUR.brown.base : h.shade;
    const showEars = p.hair !== 'scarf';
    const blush = mood === 'angry' ? 0.75 : mood === 'scared' || mood === 'tired' ? 0.15 : 0.42;

    const drop = o.faceOnly ? '' : ' transform="translate(0 26)"'; // sits the head on the shoulders

    const body = o.faceOnly ? '' : `
      <g class="body">
        <path d="M130 332C140 288 260 288 270 332c-8 34-132 34-140 0Z" fill="${c.shade}"/>
        <path d="M176 246h48v62c0 34-48 34-48 0Z" fill="${s.shade}"/>
        <path d="M104 470c-4-78 8-128 58-146 18 24 58 24 76 0 50 18 62 68 58 146Z" fill="url(#${id}top)"/>
        <path d="M136 322c10-14 22-20 34-20 0 34 60 34 60 0 12 0 24 6 34 20-14 44-114 44-128 0Z" fill="url(#${id}top)"/>
        <path d="M142 330c18 32 98 32 116 0" fill="none" stroke="${c.shade}" stroke-width="3" opacity=".55"/>
        <path d="M180 350v40M220 350v34" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".85"/>
        <path d="M134 376c-10 26-14 60-12 94" fill="none" stroke="${c.shade}" stroke-width="4" stroke-linecap="round" opacity=".6"/>
        <path d="M154 470c2-22 8-38 18-46h56c10 8 16 24 18 46" fill="none" stroke="${c.shade}" stroke-width="3.5" opacity=".5"/>
      </g>`;

    const arm = o.faceOnly ? '' : `
      <g class="arm"><path d="M257 374q12 50 63 43" fill="none" stroke="url(#${id}armShade)" stroke-width="47" stroke-linecap="round"/>
        <path d="M254 368q14 50 66 44" fill="none" stroke="url(#${id}arm)" stroke-width="45" stroke-linecap="round"/>
        <g class="forearm">
          <g stroke="${s.base}" stroke-width="13" stroke-linecap="round"><path d="M337 312l-7-32M346 306l-1-37M356 308l6-34M364 316l11-26"/><path d="M336 328l-20-17" stroke-width="14"/></g>
          <ellipse cx="349" cy="326" rx="22" ry="25" fill="url(#${id}skin)"/>
          <path d="M338 332q10 8 22 1" fill="none" stroke="${s.shade}" stroke-width="3" stroke-linecap="round" opacity=".6"/>
          <path d="M320 412l22-48" stroke="${c.base}" stroke-width="45" stroke-linecap="round"/>
          <path d="M311 404l19-42" stroke="${c.light}" stroke-width="10" stroke-linecap="round" opacity=".5"/>
          <path d="M328 344l34 14" stroke="${c.shade}" stroke-width="11" stroke-linecap="round"/>
        </g></g>`;

    return `<svg class="avatar mood-${mood}" viewBox="${o.faceOnly ? '74 6 252 272' : '40 0 350 460'}" aria-hidden="true" focusable="false">
      <defs>
        ${grad(id + 'skin', s, .42, .4, .72)}${grad(id + 'hair', h, .38, .22, .85)}
        ${grad(id + 'top', c, .35, .15, .95)}${grad(id + 'scarf', cloth, .38, .18, .95)}
        ${grad(id + 'cup', { light: '#ffb75e', base: '#f08a3c', shade: '#c3601e' }, .35, .3, .8)}
        ${['arm', 'armShade'].map((n, i) => `<linearGradient id="${id}${n}" gradientUnits="userSpaceOnUse" x1="258" y1="352" x2="284" y2="394">
          <stop offset="0" stop-color="${i ? c.shade : c.base}" stop-opacity="0"/><stop offset="1" stop-color="${i ? c.shade : c.base}"/></linearGradient>`).join('')}
        <linearGradient id="${id}lid" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${s.shade}"/><stop offset="1" stop-color="${s.base}"/></linearGradient>
        <radialGradient id="${id}iris" cx=".5" cy=".72" r=".6"><stop offset="0" stop-color="${e.light}"/><stop offset="1" stop-color="${e.base}"/></radialGradient>
        <radialGradient id="${id}blush"><stop offset="0" stop-color="${s.blush}"/><stop offset="1" stop-color="${s.blush}" stop-opacity="0"/></radialGradient>
      </defs>
      <g class="whole">
        <g${drop}>${hr.back}</g>
        ${body}
        <g${drop}>
          ${showEars ? `<g fill="${s.base}"><ellipse cx="116" cy="184" rx="17" ry="23"/><ellipse cx="284" cy="184" rx="17" ry="23"/></g>
          <g fill="${s.shade}" opacity=".6"><ellipse cx="114" cy="186" rx="8" ry="13"/><ellipse cx="286" cy="186" rx="8" ry="13"/></g>` : ''}
          <path d="M118 164c0-66 38-94 82-94s82 28 82 94c0 62-36 102-82 102s-82-40-82-102Z" fill="url(#${id}skin)"/>
          <g opacity="${blush}"><ellipse cx="152" cy="213" rx="22" ry="17" fill="url(#${id}blush)"/><ellipse cx="248" cy="213" rx="22" ry="17" fill="url(#${id}blush)"/></g>
          ${eye(166, mood, id)}${eye(234, mood, id)}
          <ellipse cx="200" cy="203" rx="11" ry="7" fill="${s.shade}" opacity=".55"/><ellipse cx="199" cy="199" rx="9" ry="6.5" fill="${s.light}"/>
          <g class="mouth">${mouth(mood)}</g>
          <g class="mouth-talk"><ellipse cx="200" cy="231" rx="17" ry="13" fill="#74242e"/><ellipse cx="200" cy="239" rx="10" ry="4.5" fill="#ee7a7c"/></g>
          ${hr.front}
          ${brows(mood, browColour)}
          ${mood === 'sad' ? '<path d="M150 204c-7 11-9 15-9 19a9 9 0 0 0 18 0c0-4-2-8-9-19Z" fill="#8cc9f5" stroke="#5fa8dd" stroke-width="1.5"/>' : ''}
          ${extras(p.extras, id)}
        </g>
        ${arm}
      </g></svg>`;
  }

  root.Avatar = { draw, SKIN, HAIR_COLOUR, EYES, CLOTHES, HAIR, EXTRAS, MOODS };
  if (typeof module !== 'undefined') module.exports = root.Avatar;
})(typeof window !== 'undefined' ? window : globalThis);
