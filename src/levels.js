// Handcrafted multi-room levels inspired by classic 1989 Prince of Persia.
// Each room is 3 rows x 10 cols:
// '#' wall | '=' floor | ' ' empty air | 'L' loose floor | 'S' spikes
// 'G' gate | 'P' open-plate | 'D' close-plate | 'C' chomper | 'E' exit | 'B' start

export const LEVELS = [
  {
    id: 0,
    name: 'Nivell 1: Les Masmorres del Palau',
    subtitle: 'Recupera la teva espasa i escapa del calabós',
    palette: 'dungeon',
    startRoom: { rx: 1, ry: 0 },
    startTile: { col: 1, row: 0 },
    startDir: 1,
    startsWithSword: false,
    gridW: 3,
    gridH: 2,
    rooms: [
      // Row ry = 0
      [
        // (0, 0) West Spike Corridor
        {
          name: 'Passadís de les Punxes',
          hint: 'Mantén Shift per caminar a poc a poc sobre les punxes',
          rows: [
            '#========#',
            '#==S== ===',
            '#=== = ===',
          ],
          torches: [{ col: 2, row: 1 }, { col: 8, row: 1 }, { col: 2, row: 2 }],
          items: [
            { type: 'red_potion', col: 1, row: 1 },
          ],
          guards: [],
          links: [],
        },
        // (1, 0) Start Cell
        {
          name: "Cel·la d'Inici",
          hint: 'Baixa al pis inferior i cerca una espasa cap a l\'oest',
          rows: [
            '#B==L== =#',
            '====P===G=',
            '=========#',
          ],
          torches: [{ col: 2, row: 0 }, { col: 6, row: 0 }, { col: 2, row: 1 }, { col: 6, row: 1 }],
          items: [
            { type: 'red_potion', col: 6, row: 2 },
          ],
          guards: [],
          links: [
            { from: { rx: 1, ry: 0, col: 4, row: 1 }, to: { rx: 1, ry: 0, col: 8, row: 1 }, duration: 12 },
          ],
        },
        // (2, 0) Palace Exit & First Guard
        {
          name: 'La Porta de la Masmorra',
          hint: 'Venç el guàrdia, trepitja la llosa i entra per la porta (↑)',
          rows: [
            '#========#',
            '===P===E=#',
            '#========#',
          ],
          torches: [{ col: 2, row: 1 }, { col: 6, row: 1 }, { col: 8, row: 1 }],
          items: [],
          guards: [
            { col: 5, row: 1, dir: -1, hp: 3, rank: 'guard', name: 'Guàrdia del Palau' },
          ],
          links: [
            { from: { rx: 2, ry: 0, col: 3, row: 1 }, to: { rx: 2, ry: 0, col: 7, row: 1 }, permanent: true },
          ],
        },
      ],
      // Row ry = 1
      [
        // (0, 1) The Sword Chamber
        {
          name: "La Cambra de l'Espasa",
          hint: 'Prem ↓ sobre l\'espasa per recollir-la!',
          rows: [
            '#====== =#',
            '#===S=====',
            '#========#',
          ],
          torches: [{ col: 3, row: 0 }, { col: 2, row: 1 }, { col: 7, row: 1 }],
          items: [
            { type: 'sword', col: 1, row: 1 },
          ],
          guards: [],
          links: [],
        },
        // (1, 1) Secret Cistern (Optional Big Elixir)
        {
          name: 'La Cisterna Secreta',
          hint: 'Salta les lloses inestables per aconseguir l\'elixir de vida',
          rows: [
            '#========#',
            '= ==LL= =#',
            '#===S====#',
          ],
          torches: [{ col: 2, row: 1 }, { col: 8, row: 1 }, { col: 5, row: 2 }],
          items: [
            { type: 'big_potion', col: 8, row: 1 },
          ],
          guards: [],
          links: [],
        },
        // (2, 1) Unused deep wall
        {
          name: 'Fossat',
          rows: [
            '##########',
            '##########',
            '##########',
          ],
          torches: [],
          items: [],
          guards: [],
          links: [],
        },
      ],
    ],
  },

  // =========================================================================
  // LEVEL 2
  // =========================================================================
  {
    id: 1,
    name: 'Nivell 2: Les Galeries de les Fulles',
    subtitle: 'Supera les guillotines i els abismes del palau',
    palette: 'palace',
    startRoom: { rx: 0, ry: 0 },
    startTile: { col: 1, row: 0 },
    startDir: 1,
    startsWithSword: true,
    gridW: 4,
    gridH: 2,
    rooms: [
      // Row ry = 0
      [
        // (0, 0) Start & First Chomper Sprint
        {
          name: 'Galeria de la Guillotina',
          hint: 'Trepitja la llosa de l\'esquerra i corre sota la reixa!',
          rows: [
            '#B==== ==#',
            '#P=C====G=',
            '#========#',
          ],
          torches: [{ col: 3, row: 0 }, { col: 2, row: 1 }, { col: 7, row: 1 }],
          items: [],
          guards: [],
          links: [
            { from: { rx: 0, ry: 0, col: 1, row: 1 }, to: { rx: 0, ry: 0, col: 8, row: 1 }, duration: 11 },
          ],
        },
        // (1, 0) Hall of Blades & Patrol Guard
        {
          name: 'Sala dels Sentinelles',
          hint: 'En combat, prem ↑ per bloquejar i F per contraatacar',
          rows: [
            '#========#',
            '===C=== ==',
            '#==S==L===',
          ],
          torches: [{ col: 2, row: 1 }, { col: 6, row: 1 }, { col: 4, row: 2 }],
          items: [
            { type: 'red_potion', col: 1, row: 2 },
          ],
          guards: [
            { col: 5, row: 1, dir: -1, hp: 3, rank: 'guard', name: 'Sentinella Carmesí' },
          ],
          links: [],
        },
        // (2, 0) The Grand Chasm & Timed Gate
        {
          name: "L'Abisme del Rellotge",
          hint: 'Prem la llosa inferior, enfila\'t i creua abans que caigui la reixa!',
          rows: [
            '#========#',
            '==  ==C=G=',
            '=====C=P=#',
          ],
          torches: [{ col: 1, row: 1 }, { col: 7, row: 1 }, { col: 3, row: 2 }, { col: 8, row: 2 }],
          items: [],
          guards: [],
          links: [
            { from: { rx: 2, ry: 0, col: 7, row: 2 }, to: { rx: 2, ry: 0, col: 8, row: 1 }, duration: 15 },
          ],
        },
        // (3, 0) Captain's Sanctum & Exit
        {
          name: 'Santuari del Capità',
          hint: 'Un guàrdia d\'elit protegeix la sortida!',
          rows: [
            '#========#',
            '===P====E#',
            '#========#',
          ],
          torches: [{ col: 2, row: 1 }, { col: 5, row: 1 }, { col: 7, row: 1 }],
          items: [],
          guards: [
            { col: 5, row: 1, dir: -1, hp: 4, rank: 'captain', name: 'Capità de la Guàrdia' },
          ],
          links: [
            { from: { rx: 3, ry: 0, col: 3, row: 1 }, to: { rx: 3, ry: 0, col: 8, row: 1 }, permanent: true },
          ],
        },
      ],
      // Row ry = 1
      [
        {
          name: 'Fossat',
          rows: ['##########', '##########', '##########'],
          torches: [],
          items: [],
          guards: [],
          links: [],
        },
        // (1, 1) Secret Treasure Room under loose tile in (1, 0) r2 c=6
        {
          name: 'Cripta Oculta',
          hint: 'Has trobat un elixir secret! Enfila\'t per on has caigut.',
          rows: [
            '#========#',
            '#========#',
            '#========#',
          ],
          torches: [{ col: 2, row: 0 }, { col: 7, row: 0 }],
          items: [
            { type: 'big_potion', col: 2, row: 0 },
          ],
          guards: [],
          links: [],
        },
        {
          name: 'Fossat',
          rows: ['##########', '##########', '##########'],
          torches: [],
          items: [],
          guards: [],
          links: [],
        },
        {
          name: 'Fossat',
          rows: ['##########', '##########', '##########'],
          torches: [],
          items: [],
          guards: [],
          links: [],
        },
      ],
    ],
  },

  // =========================================================================
  // LEVEL 3
  // =========================================================================
  {
    id: 2,
    name: 'Nivell 3: La Torre del Visir',
    subtitle: 'Puja fins a la Cambra Reial i venç la Guàrdia Negra',
    palette: 'tower',
    startRoom: { rx: 0, ry: 1 },
    startTile: { col: 1, row: 2 },
    startDir: 1,
    startsWithSword: true,
    gridW: 4,
    gridH: 2,
    rooms: [
      // Row ry = 0 (Upper Tower)
      [
        {
          name: 'Muralla',
          rows: ['##########', '##########', '##########'],
          torches: [],
          items: [],
          guards: [],
          links: [],
        },
        {
          name: 'Muralla',
          rows: ['##########', '##########', '##########'],
          torches: [],
          items: [],
          guards: [],
          links: [],
        },
        // (2, 0) Wind Bridges & Gate Lever
        {
          name: 'Les Passarel·les del Vent',
          hint: 'Puja al pis superior per obrir la Reixa Reial de la dreta!',
          rows: [
            '#===P=== #',
            '#= ===C===',
            '#======= #',
          ],
          torches: [{ col: 2, row: 0 }, { col: 6, row: 0 }, { col: 4, row: 1 }, { col: 3, row: 2 }],
          items: [
            { type: 'red_potion', col: 1, row: 0 },
            { type: 'feather_potion', col: 1, row: 2 },
          ],
          guards: [],
          links: [
            { from: { rx: 2, ry: 0, col: 4, row: 0 }, to: { rx: 3, ry: 0, col: 2, row: 1 }, duration: 18 },
          ],
        },
        // (3, 0) The Vizier's Chamber (Final Boss!)
        {
          name: 'La Cambra del Visir',
          hint: 'El duel final! Venç el Comandant del Visir per alliberar el palau!',
          rows: [
            '#========#',
            '==G==P==E#',
            '#========#',
          ],
          torches: [{ col: 1, row: 1 }, { col: 4, row: 1 }, { col: 7, row: 1 }],
          items: [],
          guards: [
            { col: 6, row: 1, dir: -1, hp: 5, rank: 'vizier', name: 'Comandant del Visir' },
          ],
          links: [
            { from: { rx: 3, ry: 0, col: 5, row: 1 }, to: { rx: 3, ry: 0, col: 8, row: 1 }, permanent: true },
          ],
        },
      ],
      // Row ry = 1 (Lower Tower)
      [
        // (0, 1) Tower Base (Start at r2 c=1)
        {
          name: 'Base de la Torre',
          hint: 'Enfila\'t pel buit de la dreta, activa la llosa i puja a la reixa!',
          rows: [
            '#= ===G===',
            '#P=C=== =#',
            '#B==S====#',
          ],
          torches: [{ col: 4, row: 0 }, { col: 5, row: 1 }, { col: 3, row: 2 }, { col: 8, row: 2 }],
          items: [],
          guards: [],
          links: [
            { from: { rx: 0, ry: 1, col: 1, row: 1 }, to: { rx: 0, ry: 1, col: 6, row: 0 }, duration: 15 },
          ],
        },
        // (1, 1) Bridge of Falling Stones
        {
          name: 'Pont de les Lloses',
          hint: 'Corre sense aturar-te sobre les lloses esquerdades!',
          rows: [
            '==LL=C====',
            '#=====S==#',
            '#========#',
          ],
          torches: [{ col: 1, row: 0 }, { col: 7, row: 0 }, { col: 3, row: 1 }],
          items: [
            { type: 'red_potion', col: 8, row: 1 },
          ],
          guards: [],
          links: [],
        },
        // (2, 1) Guard Stairway (Climbs up to (2, 0) r2 at col 8!)
        {
          name: 'Escala dels Guàrdies',
          hint: 'Després del guàrdia, salta al sostre de la dreta (↑) per pujar a la torre!',
          rows: [
            '==C==== =#',
            '#===S====#',
            '#========#',
          ],
          torches: [{ col: 1, row: 0 }, { col: 5, row: 0 }, { col: 2, row: 1 }],
          items: [
            { type: 'big_potion', col: 1, row: 1 },
          ],
          guards: [
            { col: 5, row: 0, dir: -1, hp: 3, rank: 'guard', name: 'Guàrdia de la Torre' },
          ],
          links: [],
        },
        {
          name: 'Muralla',
          rows: ['##########', '##########', '##########'],
          torches: [],
          items: [],
          guards: [],
          links: [],
        },
      ],
    ],
  },
];
