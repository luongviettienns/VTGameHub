// Original inked card illustrations. All coordinates use the same 180 x 146 print area.
const printArt = (() => {
  const ink = '#251a20',
    paper = '#fff1cc',
    orange = '#f6a247',
    red = '#ed4933',
    blue = '#61c7d7'
  const path = (d, fill = 'none', w = 4) =>
    '<path d="' + d + '" fill="' + fill + '" stroke-width="' + w + '"/>'
  const oval = (x, y, w, h, c) =>
    '<ellipse cx="' +
    x +
    '" cy="' +
    y +
    '" rx="' +
    w +
    '" ry="' +
    h +
    '" fill="' +
    c +
    '"/>'
  const group = (tr, s) => '<g transform="' + tr + '">' + s + '</g>'
  const rays = Array.from({ length: 18 }, (_, i) =>
    group('rotate(' + 20 * i + ' 90 76)', path('M86 60L72 -45H97Z', '#fff', 0)),
  ).join('')
  const star = path('M0 -13L4 -3L13 0L4 4L0 14L-4 4L-14 0L-4 -4Z', paper, 2)
  const sweat = path('M0 -14Q-13 5 0 6Q12 4 0 -14Z', blue, 2)
  const bomb =
    path('M-5 -22Q-3 -38 13 -37') +
    path('M-11 -16V-26H8V-16', ink) +
    oval(0, 0, 23, 22, '#302d3d') +
    path('M-16 -4Q-14 -12 -7 -13', 'none', 1).replace(
      ' d=',
      ' stroke="white" d=',
    ) +
    group('translate(15 -38)', star)
  const arrow = path('M-28 -8H2V-21L30 0L2 21V8H-28Z', red)
  function kitty(mood, color) {
    const head =
      path(
        'M-47 -6L-45 -49L-17 -30Q-5 -34 13 -31L42 -53L47 -7Q62 34 3 38Q-55 35 -47 -6Z',
        color,
      ) +
      path('M-39 -20L-39 -37L-27 -26M24 -26L37 -39L38 -20', '#ff897b', 2) +
      path(
        'M-10 -30L-6 -18L-2 -30L4 -19L9 -30M-48 3L-35 7L-48 11M49 0L35 5L48 9',
        ink,
        2,
      ) +
      path('M-32 14L-60 9M-35 19L-57 25M31 14L57 8M31 20L53 24', 'none', 2)
    const eyes = [-1, 1]
      .map((s) => {
        const eye =
          oval(0, 0, 13, 15, 'white') +
          oval(
            mood === 1 ? 6 : -3,
            mood === 0 ? -4 : 2,
            mood === 0 ? 2 : 4,
            mood === 0 ? 3 : 6,
            ink,
          )
        return group(
          'translate(' + s * 18 + ' -4)',
          mood === 2
            ? path('M-9 3Q0 -8 9 3')
            : eye +
                (mood === 3
                  ? path('M-14 ' + (s * 8 - 12) + ' L14 ' + (-s * 8 - 12))
                  : ''),
        )
      })
      .join('')
    const mouth = [
      oval(0, 23, 10, 12, ink) +
        path('M-7 29Q1 22 7 29Q0 38 -7 29', '#ff8789', 2),
      path('M-14 17Q0 26 14 13'),
      path('M-17 15Q0 43 17 15Z', '#ff7b71'),
      path('M-10 24L-5 19L2 23L9 17'),
    ][mood]
    return (
      path('M-28 25Q-57 91 -23 95L34 92Q46 51 25 23Z', color) +
      head +
      eyes +
      path('M-4 10H5L0 14Z', ink, 2) +
      mouth
    )
  }
  const props = {
    plus: group(
      'translate(114 103) rotate(-12)',
      path('M-51 -12H-39V-25H-25V-12H-12V2H-25V15H-39V2H-51Z', paper) +
        path(
          'M-4 -10Q-3 -39 26 -33Q56 -26 23 5L17 10H44V27H-5V12Q44 -22 18 -19Q10 -19 11 -8Z',
          paper,
        ),
    ),
    hold:
      group('translate(107 91) scale(1.14)', bomb) +
      path(
        'M49 96Q83 82 95 105Q85 126 53 119M165 98Q132 80 118 105Q124 124 160 119',
        orange,
      ),
    blind:
      path('M31 50Q92 82 148 48L145 81Q98 108 32 82Z', '#32233f') +
      path('M145 66L172 45L160 73L176 89L144 79Z', '#563b79') +
      group('translate(93 76) scale(.7)', star),
    pool:
      [-1, 0, 1]
        .map((n, i) =>
          group(
            'translate(' + (86 + 39 * n) + ' 105) rotate(' + n * 17 + ')',
            path('M-18 -25H18V25H-18Z', [red, blue, paper][i]) + star,
          ),
        )
        .join('') + group('translate(148 65) rotate(103) scale(.72)', arrow),
    coal:
      group('translate(124 101) rotate(13) scale(1.36)', bomb) +
      group('translate(18 44) rotate(-25)', sweat),
    ice:
      path('M19 91L44 63L66 75L96 57L104 77L156 66L145 134H26Z', blue) +
      path('M30 104L55 81M92 95L123 80M101 114L138 92', paper, 3).replace(
        ' d=',
        ' stroke="white" d=',
      ),
    look:
      oval(115, 71, 34, 34, '#fff9') +
      path('M139 95L166 123', 'none', 12) +
      oval(113, 72, 17, 19, 'white') +
      oval(119, 65, 7, 10, ink),
    push:
      group('translate(117 96) rotate(-13) scale(1.5)', arrow) +
      path('M9 96H40M19 110H66M17 125H45'),
    skip:
      group('translate(137 56) scale(.7)', bomb) +
      path('M9 95L51 85M5 113L42 103M8 131L41 123') +
      group('translate(98 29)', sweat),
    aim:
      oval(126, 90, 35, 35, '#fff5') +
      oval(126, 90, 21, 21, 'none') +
      path('M126 42V74M126 105V134M79 90H107M143 90H171') +
      oval(126, 90, 5, 5, red),
    cluster:
      path('M17 98Q90 69 163 98L159 119Q90 145 21 119Z', '#ffbf45') +
      [0, 1, 2]
        .map((j) =>
          group(
            'translate(' +
              (39 + 51 * j) +
              ' ' +
              (j === 1 ? 110 : 100) +
              ') rotate(' +
              (j - 1) * 11 +
              ')',
            bomb,
          ),
        )
        .join(''),
    shuffle:
      [-1, 0, 1]
        .map((n, i) =>
          group(
            'translate(' + (91 + 39 * n) + ' 105) rotate(' + n * 26 + ')',
            path('M-18 -25H18V25H-18Z', [paper, red, paper][i]) + star,
          ),
        )
        .join('') +
      path('M13 95Q6 54 38 50L29 39L60 50L38 73V60Q18 64 13 95Z', blue, 3) +
      path(
        'M167 46Q181 87 149 94L160 104L126 96L145 71L146 83Q168 78 167 46Z',
        blue,
        3,
      ),
    wind:
      oval(125, 81, 9, 10, ink) +
      [0, 120, 240]
        .map((a) =>
          group(
            'rotate(' + a + ' 125 81)',
            path('M125 80Q87 16 133 40Q153 48 125 80', blue),
          ),
        )
        .join('') +
      path('M14 84Q35 91 67 89M10 102L62 99M28 115L80 109'),
    hook:
      path(
        'M134 0L134 91Q134 132 100 117L86 94L107 98Q118 108 120 90L120 0',
        '#adbab7',
      ) + oval(104, 122, 15, 15, '#ffce50'),
    wall:
      path('M33 70L82 51L144 71Q145 118 87 142Q35 120 33 70Z', '#687886') +
      path('M48 78L84 64L128 79Q120 113 87 125Q53 111 48 78Z', '#b8cfcb') +
      group('translate(86 92) scale(1.4)', star),
    back:
      group('translate(49 107) rotate(180)', arrow) +
      group('translate(132 106)', arrow),
    deep:
      path('M9 93H172V108H9Z', '#a16545') +
      path('M15 107H165L146 140H19Z', '#603a32') +
      group('translate(110 115) rotate(75) scale(.76)', arrow),
    spark:
      group('translate(123 91) scale(.95)', bomb) +
      path(
        'M93 123L102 98L113 118L137 87L133 114L156 99L143 136H93Z',
        '#ffcc42',
      ),
    chill:
      oval(130, 96, 32, 31, blue) +
      [0, 60, 120]
        .map((a) =>
          group(
            'rotate(' + a + ' 130 96)',
            path('M130 73V119M124 77L130 83L136 77M124 115L130 109L136 115'),
          ),
        )
        .join(''),
    sort: [-1, 0, 1]
      .map((n, i) =>
        group(
          'translate(' + (90 + n * 38) + ' 109) rotate(' + n * 18 + ')',
          path('M-18 -24H18V24H-18Z', [red, paper, blue][i]) + star,
        ),
      )
      .join(''),
    clear:
      path('M2 102Q37 68 88 94Q135 77 178 110V146H1Z', '#d66862') +
      path('M118 30H153L120 58H157M84 14H105L86 31H106'),
    swap:
      group('translate(45 85) rotate(-80)', arrow) +
      group('translate(135 85) rotate(100)', arrow) +
      path('M44 102H132Q125 143 90 139Q52 140 44 102Z', '#a2b3af'),
  }
  // Mood, position and lean of the kitchen cat for each scene.
  const pose = {
    plus: [3, 63, 67, -9],
    hold: [0, 79, 60, 5],
    blind: [0, 88, 65, 0],
    pool: [2, 78, 53, -7],
    coal: [0, 65, 68, -13],
    ice: [0, 88, 64, 8],
    look: [1, 85, 75, -8],
    push: [3, 64, 62, 14],
    skip: [0, 67, 70, 26],
    aim: [1, 61, 64, -10],
    cluster: [3, 89, 54, -4],
    shuffle: [0, 91, 54, 9],
    wind: [0, 58, 62, -18],
    hook: [3, 64, 67, 14],
    wall: [0, 90, 60, 5],
    back: [1, 94, 65, -15],
    deep: [3, 91, 67, 10],
    spark: [2, 62, 66, -12],
    chill: [2, 67, 68, 10],
    sort: [1, 87, 61, -5],
    clear: [2, 68, 76, -23],
    swap: [0, 91, 68, 8],
  }
  const moments = {
    reverse: ['back', 'wind'],
    rush: ['clear', 'push'],
    gift: ['chill', 'look'],
    pass: ['sort', 'back'],
    storm: ['wind', 'spark'],
    echo: ['coal', 'wind'],
    bottom: ['deep', 'swap'],
    safe: ['chill', 'wall'],
    tax: ['coal', 'hook'],
    thief: ['skip', 'hook'],
    fair: ['look', 'sort'],
    carousel: ['aim', 'back'],
    swap: ['spark', 'swap'],
    bounty: ['wall', 'sort'],
    scout: ['deep', 'look'],
    truce: ['clear', 'ice'],
  }
  return (k, event = false) => {
    if (k === 'trade') return `<svg class="illustration" viewBox="0 0 360 292">
 <defs>
  <radialGradient id="night" cy=".7" r=".8">
   <stop stop-color="#6fd3bc"/><stop offset=".65" stop-color="#306476"/><stop offset="1" stop-color="#1e203c"/>
  </radialGradient>
  <g id="cat" stroke="#21182b" stroke-width="8" stroke-linecap="round" stroke-linejoin="round">
   <path fill="currentColor" d="M-20 230Q-8 130 1 61l43 33q22-4 43 5l40-33-1 69q36 54-20 83l36 80H-9Z"/>
   <path fill="#ea8170" stroke-width="5" d="m99 108 19-24-1 36Z"/>
   <path fill="#292239" d="m-9 119 38 11q30-17 64 3l36-2q22 7 13 28-9 23-39 19l-19-6-32 8q-25 3-33-18l-30-4Z"/>
   <path fill="#ffdf73" stroke-width="3" d="M37 143l36 5q-23 30-36-5m62 4 29-8q-7 30-29 8"/>
   <path fill="#ffe4ae" stroke="none" d="M84 178q-26-9-32 9-1 24 36 17 26 11 34-11-2-17-21-14Z"/>
   <path fill="#21182b" stroke-width="4" d="m82 177 15 1-8 8Z"/>
   <path fill="none" stroke-width="5" d="m14 185 19 3m-12 13 13-5m44 0 12-8 9 6"/>
   <path fill="#412c45" d="m-3 200 78 22 18 80H-8Z"/>
   <path fill="#cc574d" stroke-width="6" d="m-6 197 83 22 3 18-89-18Z"/>
  </g>
  <g id="parcel" stroke="#22192c" stroke-width="7" stroke-linejoin="round">
   <rect width="91" height="63" rx="7" fill="#ffce76"/>
   <path d="m3 59 42-34 43 34M2 6l43 35L89 6" fill="#fff2b6" stroke-width="5"/>
   <circle cx="46" cy="36" r="12" fill="#e74e41" stroke-width="4"/>
   <path d="M-4 32q-17-7-29 14l-7 37 47-2q24-7 13-31l-8-11Z" fill="currentColor"/>
   <path d="m3 48 4 8m-16-3 3 8" stroke-width="4" stroke-linecap="round"/>
  </g>
 </defs>
 <path fill="url(#night)" d="M0 0h360v292H0z"/>
 <path fill="#fce7a9" d="M209 17a32 32 0 1 0 19 50 28 28 0 0 1-19-50M67 22l5 12 13 5-13 4-5 13-4-13-12-4 12-5zm214 17 3 9 10 4-10 3-3 9-4-9-9-3 9-4Z"/>
 <path fill="#23223a" opacity=".56" d="M0 73h57v-21h31v39h57v47h78V96h39V71h43V47h55v245H0Z"/>
 <use href="#cat" color="#ee974a"/>
 <use href="#cat" color="#9cb8ca" transform="translate(360 0) scale(-1 1)"/>
 <g stroke="#24192d" stroke-width="6" stroke-linejoin="round">
  <path fill="#ffcc57" d="M136 110q22-29 59-22l-3-15 35 31-40 17 5-13q-30-10-56 2Z"/>
  <path fill="#89f1df" d="M224 139q-22 29-59 22l3 15-35-31 40-17-5 13q30 10 56-2Z"/>
 </g>
 <use href="#parcel" transform="translate(87 227) rotate(-15)" color="#ee974a"/>
 <use href="#parcel" transform="translate(273 227) scale(-1 1) rotate(-15)" color="#9cb8ca"/>
 <path fill="#fff7c9" d="m180 178 5 16 14 5-14 6-5 17-5-17-14-6 14-5Z"/>
</svg>`
    const [actor, prop] = event ? moments[k] : [k, k]
    const [m, x, y, a] = pose[actor]
    return (
      '<svg class="illustration" viewBox="0 0 180 146" stroke="' +
      ink +
      '" stroke-linejoin="round" stroke-linecap="round" stroke-width="3"><g opacity=".16">' +
      rays +
      '</g>' +
      group('translate(22 24) scale(.63)', star) +
      group('translate(152 28) scale(.84)', star) +
      group(
        'translate(' + x + ' ' + y + ') rotate(' + a + ')',
        kitty(
          m,
          event ? '#d0bae9' : k === 'ice' || k === 'chill' ? paper : orange,
        ),
      ) +
      props[prop] +
      '</svg>'
    )
  }
})()
