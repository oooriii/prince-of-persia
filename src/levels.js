// 6 expanded multi-story labyrinth levels inspired by classic 1989 Prince of Persia!
// Each room is 3 rows x 10 cols:
// '#' wall | '=' floor | ' ' empty air | 'L' loose floor (also bumpable from below!)
// 'S' spikes | 'G' gate | 'P' open-plate | 'D' trap close-plate | 'C' chomper
// 'E' exit door | 'B' start door | 'M' magic mirror

export const LEVELS = [
  // =========================================================================
  // LEVEL 1: Les Masmorres del Palau (4x2 = 8 playable rooms!)
  // =========================================================================
  {
    id: 0,
    name: 'Nivell 1: Les Masmorres del Palau',
    shortName: 'Nivell 1: Les Masmorres',
    subtitle: 'Explora el laberint subterrani, recupera la teva espasa i escapa',
    palette: 'dungeon',
    startRoom: { rx: 1, ry: 0 },
    startTile: { col: 1, row: 0 },
    startDir: 1,
    startsWithSword: false,
    gridW: 4,
    gridH: 2,
    rooms: [
      // Row ry = 0
      [
        // (0, 0) West Spike & Drop Shaft
        {
          name: 'Passadís de les Punxes',
          hint: 'Mantén Shift per caminar lent sobre les punxes. Prem ↓ a una vora per baixar penjat!',
          rows: [
            '#========#',
            '#==S== ===',
            '#=== = ===',
          ],
          torches: [{ col: 2, row: 1 }, { col: 8, row: 1 }, { col: 2, row: 2 }],
          items: [{ type: 'red_potion', col: 1, row: 1 }],
          guards: [],
          links: [],
        },
        // (1, 0) Start Cell
        {
          name: "Cel·la d'Inici",
          hint: "Baixa al pis inferior i cerca una espasa cap a l'oest",
          rows: [
            '#B==L== =#',
            '====P===G=',
            '=========#',
          ],
          torches: [{ col: 2, row: 0 }, { col: 6, row: 0 }, { col: 2, row: 1 }, { col: 6, row: 1 }],
          items: [{ type: 'red_potion', col: 6, row: 2 }],
          guards: [],
          links: [
            { from: { rx: 1, ry: 0, col: 4, row: 1 }, to: { rx: 1, ry: 0, col: 8, row: 1 }, duration: 11 },
          ],
        },
        // (2, 0) East Guard Corridor (Blocked by distant gate at c=8 opened from (2,1)!)
        {
          name: 'Corredor de la Guàrdia',
          hint: 'La reixa de la dreta s\'obre des d\'una cambra amagada al pis inferior!',
          rows: [
            '#========#',
            '===S====G=',
            '#=== == ==',
          ],
          torches: [{ col: 2, row: 1 }, { col: 6, row: 1 }, { col: 5, row: 2 }],
          items: [],
          guards: [
            { col: 5, row: 1, dir: -1, hp: 3, rank: 'guard', name: 'Guàrdia del Palau' },
          ],
          links: [],
        },
        // (3, 0) Dungeon Exit Chamber
        {
          name: 'La Porta de la Masmorra',
          hint: 'Venç el guardià, enfila\'t al pis superior (↑), activa la placa i surt!',
          rows: [
            '#==P== ==#',
            '==== ===E#',
            '======== #',
          ],
          torches: [{ col: 1, row: 0 }, { col: 5, row: 1 }, { col: 7, row: 1 }],
          items: [],
          guards: [
            { col: 6, row: 1, dir: -1, hp: 3, rank: 'guard', name: 'Guardià de la Porta' },
          ],
          links: [
            { from: { rx: 3, ry: 0, col: 3, row: 0 }, to: { rx: 3, ry: 0, col: 8, row: 1 }, permanent: true },
          ],
        },
      ],
      // Row ry = 1
      [
        // (0, 1) Sword Chamber
        {
          name: "La Cambra de l'Espasa",
          hint: "Prem ↓ sobre l'espasa per recollir-la! Després explora cap a l'est.",
          rows: [
            '#====== =#',
            '#===S=====',
            '#========#',
          ],
          torches: [{ col: 3, row: 0 }, { col: 2, row: 1 }, { col: 7, row: 1 }],
          items: [{ type: 'sword', col: 1, row: 1 }],
          guards: [],
          links: [],
        },
        // (1, 1) Secret Cistern (Loose Bridge + Big Elixir -> East to Mechanism Room!)
        {
          name: 'La Cisterna Secreta',
          hint: "Salta les lloses inestables per agafar l'elixir i seguir cap a l'est!",
          rows: [
            '#========#',
            '= ==LL= ==',
            '#===S=====',
          ],
          torches: [{ col: 2, row: 1 }, { col: 8, row: 1 }, { col: 5, row: 2 }],
          items: [{ type: 'big_potion', col: 3, row: 1 }],
          guards: [],
          links: [],
        },
        // (2, 1) Hidden Mechanism Room (Opens distant gate in (2,0) r1 c=8!)
        {
          name: 'Cambra del Mecanisme',
          hint: 'Aquesta placa obre la reixa del pis superior! Enfila-t\'hi pel sostre obert!',
          rows: [
            '#==== == #',
            '===S====P#',
            '=========#',
          ],
          torches: [{ col: 2, row: 1 }, { col: 7, row: 1 }, { col: 4, row: 2 }],
          items: [],
          guards: [
            { col: 5, row: 1, dir: -1, hp: 3, rank: 'guard', name: 'Sentinella Subterrani' },
          ],
          links: [
            { from: { rx: 2, ry: 1, col: 8, row: 1 }, to: { rx: 2, ry: 0, col: 8, row: 1 }, permanent: true },
          ],
        },
        // (3, 1) Deep Alcove under Exit
        {
          name: 'Volta Oblidada',
          hint: 'Una poció amagada! Puja pel buit de la cantonada dreta.',
          rows: [
            '#========#',
            '#========#',
            '#========#',
          ],
          torches: [{ col: 2, row: 0 }, { col: 7, row: 0 }],
          items: [{ type: 'red_potion', col: 2, row: 0 }],
          guards: [],
          links: [],
        },
      ],
    ],
  },

  // =========================================================================
  // LEVEL 2: Les Galeries de les Fulles (4x3 = 3 STORIES TALL, 10 rooms!)
  // =========================================================================
  {
    id: 1,
    name: 'Nivell 2: Les Galeries de les Fulles',
    shortName: 'Nivell 2: Galeries de les Fulles',
    subtitle: 'Un laberint de 3 pisos amb pous profunds, guillotines i plaques trampa',
    palette: 'palace',
    startRoom: { rx: 0, ry: 0 },
    startTile: { col: 1, row: 0 },
    startDir: 1,
    startsWithSword: true,
    gridW: 4,
    gridH: 3,
    rooms: [
      // Row ry = 0 (Upper Galleries)
      [
        {
          name: 'Galeria de la Guillotina',
          hint: 'Atenció: la placa vermella abans de la reixa la TANCA! Salta-la!',
          rows: [
            '#B==== ==#',
            '#P=C==D=G=',
            '#===== ===',
          ],
          torches: [{ col: 3, row: 0 }, { col: 2, row: 1 }, { col: 7, row: 1 }],
          items: [],
          guards: [],
          links: [
            { from: { rx: 0, ry: 0, col: 1, row: 1 }, to: { rx: 0, ry: 0, col: 8, row: 1 }, duration: 11 },
            { from: { rx: 0, ry: 0, col: 6, row: 1 }, to: { rx: 0, ry: 0, col: 8, row: 1 }, duration: 1 },
          ],
        },
        {
          name: 'Sala dels Sentinelles',
          hint: 'Vigila la caiguda al pou! Pots colpejar lloses esquerdades des de sota!',
          rows: [
            '#========#',
            '===C=== ==',
            '====S==L==',
          ],
          torches: [{ col: 2, row: 1 }, { col: 6, row: 1 }, { col: 4, row: 2 }],
          items: [{ type: 'red_potion', col: 1, row: 2 }],
          guards: [
            { col: 5, row: 1, dir: -1, hp: 3, rank: 'guard', name: 'Sentinella Carmesí' },
          ],
          links: [],
        },
        {
          name: "L'Abisme del Rellotge",
          hint: 'Prem la llosa inferior, enfila\'t i SALTA la placa vermella davant la reixa!',
          rows: [
            '#==L=====#',
            '==  =CD=G=',
            '=====C=P=#',
          ],
          torches: [{ col: 1, row: 1 }, { col: 7, row: 1 }, { col: 3, row: 2 }, { col: 8, row: 2 }],
          items: [],
          guards: [],
          links: [
            { from: { rx: 2, ry: 0, col: 7, row: 2 }, to: { rx: 2, ry: 0, col: 8, row: 1 }, duration: 14 },
            { from: { rx: 2, ry: 0, col: 6, row: 1 }, to: { rx: 2, ry: 0, col: 8, row: 1 }, duration: 1 },
          ],
        },
        {
          name: 'Santuari del Capità',
          hint: 'La sortida està tancada! Cerca la placa amagada al pis del mig o venç el Capità!',
          rows: [
            '#========#',
            '===G====E#',
            '#=== == =#',
          ],
          torches: [{ col: 2, row: 1 }, { col: 5, row: 1 }, { col: 7, row: 1 }],
          items: [],
          guards: [
            { col: 5, row: 1, dir: -1, hp: 4, rank: 'captain', name: 'Capità de la Guàrdia' },
          ],
          links: [],
        },
      ],
      // Row ry = 1 (Middle Dungeons — Deep Shafts!)
      [
        {
          name: 'Pou de les Ombres',
          hint: 'Una caiguda de 2 pisos et farà mal! Fes servir ↓ a la vora per baixar penjat.',
          rows: [
            '#===== ===',
            '#==S== ===',
            '#=== =====',
          ],
          torches: [{ col: 2, row: 1 }, { col: 7, row: 1 }],
          items: [],
          guards: [],
          links: [],
        },
        {
          name: 'Cripta del Sostre Esquerdat',
          hint: 'Salta sota la llosa esquerdada del sostre o baixa al pou profund per la Poció de Ploma!',
          rows: [
            '======= ==',
            '==LL=== ==',
            '==== == ==',
          ],
          torches: [{ col: 2, row: 0 }, { col: 6, row: 1 }],
          items: [{ type: 'big_potion', col: 1, row: 0 }],
          guards: [
            { col: 5, row: 1, dir: -1, hp: 3, rank: 'guard', name: 'Guàrdia del Pou' },
          ],
          links: [],
        },
        {
          name: 'Galeria de la Palanca Oculta',
          hint: 'Aquesta placa amagada obre la reixa i la porta de sortida del Capità a dalt!',
          rows: [
            '==C==== ==',
            '====P==== ',
            '=========#',
          ].map((s, i) => (i === 1 ? '====P=====' : s)),
          torches: [{ col: 1, row: 0 }, { col: 5, row: 1 }, { col: 8, row: 1 }],
          items: [],
          guards: [
            { col: 6, row: 0, dir: -1, hp: 4, rank: 'captain', name: 'Guardià del Mecanisme' },
          ],
          links: [
            { from: { rx: 2, ry: 1, col: 4, row: 1 }, to: { rx: 3, ry: 0, col: 3, row: 1 }, permanent: true },
            { from: { rx: 2, ry: 1, col: 4, row: 1 }, to: { rx: 3, ry: 0, col: 8, row: 1 }, permanent: true },
          ],
        },
        {
          name: 'Xemeneia d\'Ascens',
          hint: 'Enfila\'t pis a pis fins a arribar al Santuari del Capità!',
          rows: [
            '======= =#',
            '=== === =#',
            '#========#',
          ],
          torches: [{ col: 2, row: 0 }, { col: 5, row: 1 }],
          items: [{ type: 'red_potion', col: 1, row: 2 }],
          guards: [],
          links: [],
        },
      ],
      // Row ry = 2 (Deepest Basement — Long Vertical Drop!)
      [
        {
          name: 'Fons del Pou',
          hint: 'Has baixat fins al fons! Recull la Poció de Ploma i torna a pujar.',
          rows: [
            '#=== =====',
            '#==S=====#',
            '#========#',
          ],
          torches: [{ col: 2, row: 1 }, { col: 7, row: 1 }],
          items: [{ type: 'feather_potion', col: 8, row: 1 }],
          guards: [],
          links: [],
        },
        {
          name: 'Cambra Profunda',
          hint: 'Salta amunt pels buits per escalar de tornada als pisos superiors!',
          rows: [
            '==== == =#',
            '#===S====#',
            '#========#',
          ],
          torches: [{ col: 3, row: 0 }, { col: 6, row: 1 }],
          items: [{ type: 'red_potion', col: 1, row: 1 }],
          guards: [],
          links: [],
        },
        { name: 'Roca', rows: ['##########', '##########', '##########'], torches: [], items: [], guards: [], links: [] },
        { name: 'Roca', rows: ['##########', '##########', '##########'], torches: [], items: [], guards: [], links: [] },
      ],
    ],
  },

  // =========================================================================
  // LEVEL 3: Les Catacumbes de l'Esquelet (4x3 = 10 playable rooms!)
  // =========================================================================
  {
    id: 2,
    name: "Nivell 3: Les Catacumbes de l'Esquelet",
    shortName: "Nivell 3: Catacumbes de l'Esquelet",
    subtitle: 'Catacumbes profundes, sostres secrets i guàrdies esquelets implacables',
    palette: 'catacomb',
    startRoom: { rx: 0, ry: 0 },
    startTile: { col: 1, row: 0 },
    startDir: 1,
    startsWithSword: true,
    gridW: 4,
    gridH: 3,
    rooms: [
      // Row ry = 0
      [
        {
          name: 'Entrada de les Catacumbes',
          hint: 'Baixa al nivell inferior per activar la reixa i vigila la placa vermella!',
          chomperPeriod: 2.1,
          rows: [
            '#B==S== =#',
            '#= =LLD=G=',
            '#=P==S===#',
          ],
          torches: [{ col: 2, row: 0 }, { col: 6, row: 1 }, { col: 3, row: 2 }],
          items: [{ type: 'red_potion', col: 7, row: 2 }],
          guards: [],
          links: [
            { from: { rx: 0, ry: 0, col: 2, row: 2 }, to: { rx: 0, ry: 0, col: 8, row: 1 }, duration: 14 },
            { from: { rx: 0, ry: 0, col: 6, row: 1 }, to: { rx: 0, ry: 0, col: 8, row: 1 }, duration: 1 },
          ],
        },
        {
          name: 'Ossera dels Sentinelles',
          hint: "L'Esquelet encadena atacs ràpids! Fes parades perfectes (Espai)!",
          chomperPeriod: 2.05,
          rows: [
            '#========#',
            '===C=== ==',
            '#===S==L==',
          ],
          torches: [{ col: 2, row: 1 }, { col: 6, row: 1 }, { col: 4, row: 2 }],
          items: [],
          guards: [
            { col: 5, row: 1, dir: -1, hp: 4, rank: 'skeleton', name: 'Guàrdia Esquelet' },
          ],
          links: [],
        },
        {
          name: 'Racó del Sostre Ocult',
          hint: 'Colpeja la llosa esquerdada del sostre (↑) per accedir a la placa secreta de dalt!',
          chomperPeriod: 2.0,
          rows: [
            '#==P===L=#',
            '==  =C==G=',
            '===S==CP=#',
          ],
          torches: [{ col: 2, row: 0 }, { col: 7, row: 1 }, { col: 2, row: 2 }, { col: 8, row: 2 }],
          items: [],
          guards: [],
          links: [
            { from: { rx: 2, ry: 0, col: 7, row: 2 }, to: { rx: 2, ry: 0, col: 8, row: 1 }, duration: 15 },
            { from: { rx: 2, ry: 0, col: 3, row: 0 }, to: { rx: 3, ry: 0, col: 8, row: 1 }, permanent: true },
          ],
        },
        {
          name: 'Altar de les Ombres',
          hint: 'La sortida només s\'obre des del racó superior de l\'habitació anterior!',
          rows: [
            '#========#',
            '===S====E#',
            '#========#',
          ],
          torches: [{ col: 2, row: 1 }, { col: 5, row: 1 }, { col: 7, row: 1 }],
          items: [],
          guards: [
            { col: 5, row: 1, dir: -1, hp: 4, rank: 'skeleton', name: 'Esquelet de la Cripta' },
          ],
          links: [],
        },
      ],
      // Row ry = 1 (Deep Crypts below (1,0) loose tile!)
      [
        { name: 'Roca', rows: ['##########', '##########', '##########'], torches: [], items: [], guards: [], links: [] },
        {
          name: 'Tomba dels Caiguts',
          hint: 'Pots explorar cap a l\'est o baixar al pou profund per un Elixir!',
          rows: [
            '#====== ==',
            '#==C=== ==',
            '#=== == ==',
          ],
          torches: [{ col: 2, row: 0 }, { col: 6, row: 1 }],
          items: [{ type: 'red_potion', col: 1, row: 0 }],
          guards: [
            { col: 5, row: 1, dir: -1, hp: 4, rank: 'skeleton', name: 'Sentinella d\'Ossos' },
          ],
          links: [],
        },
        {
          name: 'Passadís de les Calaveres',
          hint: 'Salta sobre les punxes per arribar a l\'Elixir Reial!',
          rows: [
            '==S==LL==#',
            '=====S===#',
            '=========#',
          ],
          torches: [{ col: 3, row: 0 }, { col: 7, row: 0 }],
          items: [{ type: 'big_potion', col: 8, row: 0 }],
          guards: [],
          links: [],
        },
        { name: 'Roca', rows: ['##########', '##########', '##########'], torches: [], items: [], guards: [], links: [] },
      ],
      // Row ry = 2 (Deepest Ossuary)
      [
        { name: 'Roca', rows: ['##########', '##########', '##########'], torches: [], items: [], guards: [], links: [] },
        {
          name: 'Fossa Profunda',
          hint: 'Una caiguda llarga fins aquí! Aprofita la Poció de Ploma i puja pels buits.',
          rows: [
            '#=== == =#',
            '#==S=====#',
            '#========#',
          ],
          torches: [{ col: 2, row: 1 }, { col: 7, row: 1 }],
          items: [{ type: 'feather_potion', col: 8, row: 1 }],
          guards: [],
          links: [],
        },
        { name: 'Roca', rows: ['##########', '##########', '##########'], torches: [], items: [], guards: [], links: [] },
        { name: 'Roca', rows: ['##########', '##########', '##########'], torches: [], items: [], guards: [], links: [] },
      ],
    ],
  },

  // =========================================================================
  // LEVEL 4: El Pont dels Miralls (4x3 = 10 rooms + Magic Mirror + Deep Shaft!)
  // =========================================================================
  {
    id: 3,
    name: 'Nivell 4: El Pont dels Miralls',
    shortName: 'Nivell 4: El Pont dels Miralls',
    subtitle: 'Guillotines dobles, el Mirall Màgic i el despertar del teu Doble',
    palette: 'palace',
    startRoom: { rx: 0, ry: 0 },
    startTile: { col: 1, row: 0 },
    startDir: 1,
    startsWithSword: true,
    gridW: 4,
    gridH: 3,
    rooms: [
      // Row ry = 0
      [
        {
          name: 'Corredor de les Fulles Dobles',
          hint: 'Dues guillotines seguides! Calcula bé el ritme abans de córrer.',
          chomperPeriod: 1.95,
          rows: [
            '#B=LL= ==#',
            '#==C==C===',
            '#==== ===#',
          ],
          torches: [{ col: 2, row: 0 }, { col: 2, row: 1 }, { col: 8, row: 1 }],
          items: [],
          guards: [],
          links: [],
        },
        {
          name: 'Saló del Capità',
          hint: 'Baixa per derrotar el Capità i obrir la reixa superior — vigila la placa vermella!',
          chomperPeriod: 1.95,
          rows: [
            '#========#',
            '==  =CD=G=',
            '#= =====P#',
          ],
          torches: [{ col: 1, row: 1 }, { col: 7, row: 1 }, { col: 3, row: 2 }, { col: 7, row: 2 }],
          items: [],
          guards: [
            { col: 5, row: 2, dir: -1, hp: 4, rank: 'captain', name: 'Capità dels Miralls' },
          ],
          links: [
            { from: { rx: 1, ry: 0, col: 8, row: 2 }, to: { rx: 1, ry: 0, col: 8, row: 1 }, duration: 18 },
            { from: { rx: 1, ry: 0, col: 6, row: 1 }, to: { rx: 1, ry: 0, col: 8, row: 1 }, duration: 1 },
          ],
        },
        {
          name: 'El Pont del Mirall',
          hint: 'Un Mirall Màgic brilla al fons del pont... atreveix-te a travessar-lo!',
          chomperPeriod: 1.9,
          rows: [
            '#==P====L#',
            '==LL=C=M==',
            '#===S== ==',
          ],
          torches: [{ col: 1, row: 1 }, { col: 8, row: 1 }, { col: 2, row: 2 }],
          items: [{ type: 'big_potion', col: 1, row: 2 }],
          guards: [],
          links: [
            { from: { rx: 2, ry: 0, col: 3, row: 0 }, to: { rx: 3, ry: 0, col: 8, row: 1 }, permanent: true },
          ],
        },
        {
          name: 'Cambra del Veterà',
          hint: 'Derrota el Veterà! Si la porta està tancada, colpeja el sostre esquerdat vora el Mirall!',
          rows: [
            '#========#',
            '===S====E#',
            '=== == ==#',
          ],
          torches: [{ col: 2, row: 1 }, { col: 5, row: 1 }, { col: 7, row: 1 }],
          items: [],
          guards: [
            { col: 5, row: 1, dir: -1, hp: 5, rank: 'veteran', name: 'Guàrdia Reial Veterà' },
          ],
          links: [],
        },
      ],
      // Row ry = 1 (Under-bridge Galleries)
      [
        { name: 'Roca', rows: ['##########', '##########', '##########'], torches: [], items: [], guards: [], links: [] },
        {
          name: 'Cambra de les Pocions',
          hint: 'Poció de Ploma i de vida! Pots baixar encara més avall o pujar pel buit.',
          rows: [
            '#====== ==',
            '#==S==== =',
            '#========#',
          ],
          torches: [{ col: 3, row: 0 }, { col: 7, row: 0 }],
          items: [
            { type: 'red_potion', col: 5, row: 0 },
            { type: 'feather_potion', col: 2, row: 1 },
          ],
          guards: [],
          links: [],
        },
        {
          name: 'Galeria Inferior del Mirall',
          hint: 'Un altre sentinella custodia els passadissos inferiors!',
          rows: [
            '======= ==',
            '==C====== ',
            '#========#',
          ].map((s, i) => (i === 1 ? '==C=======' : s)),
          torches: [{ col: 2, row: 0 }, { col: 6, row: 1 }],
          items: [],
          guards: [
            { col: 5, row: 1, dir: -1, hp: 4, rank: 'captain', name: 'Capità de la Galeria' },
          ],
          links: [],
        },
        {
          name: 'Pou dels Miralls',
          hint: 'Puja pels buits per sortir directament sota la Cambra del Veterà!',
          rows: [
            '=== == ==#',
            '====== ==#',
            '#========#',
          ],
          torches: [{ col: 2, row: 0 }, { col: 5, row: 1 }],
          items: [{ type: 'red_potion', col: 2, row: 2 }],
          guards: [],
          links: [],
        },
      ],
      // Row ry = 2
      [
        { name: 'Roca', rows: ['##########', '##########', '##########'], torches: [], items: [], guards: [], links: [] },
        { name: 'Roca', rows: ['##########', '##########', '##########'], torches: [], items: [], guards: [], links: [] },
        { name: 'Roca', rows: ['##########', '##########', '##########'], torches: [], items: [], guards: [], links: [] },
        { name: 'Roca', rows: ['##########', '##########', '##########'], torches: [], items: [], guards: [], links: [] },
      ],
    ],
  },

  // =========================================================================
  // LEVEL 5: La Fortalesa del Guàrdia Gras (4x3 = 10 rooms, Shadow Thief + Fat Guard!)
  // =========================================================================
  {
    id: 4,
    name: 'Nivell 5: La Fortalesa del Guàrdia Gras',
    shortName: 'Nivell 5: El Guàrdia Gras',
    subtitle: 'Trampes de ferro, el robatori del teu Doble i el mític Guàrdia Gras',
    palette: 'fortress',
    startRoom: { rx: 0, ry: 0 },
    startTile: { col: 1, row: 0 },
    startDir: 1,
    startsWithSword: true,
    gridW: 4,
    gridH: 3,
    rooms: [
      // Row ry = 0
      [
        {
          name: 'Bastió del Ferro',
          hint: 'Activa la placa, creua punxes i guillotina i SALTA la placa vermella!',
          chomperPeriod: 1.9,
          rows: [
            '#B==C== =#',
            '#P=S=CD=G=',
            '#========#',
          ],
          torches: [{ col: 2, row: 0 }, { col: 2, row: 1 }, { col: 7, row: 1 }],
          items: [],
          guards: [],
          links: [
            { from: { rx: 0, ry: 0, col: 1, row: 1 }, to: { rx: 0, ry: 0, col: 8, row: 1 }, duration: 13 },
            { from: { rx: 0, ry: 0, col: 6, row: 1 }, to: { rx: 0, ry: 0, col: 8, row: 1 }, duration: 1 },
          ],
        },
        {
          name: 'Fossat de les Lloses',
          hint: 'Salt en cursa sobre el buit i sprint directe sobre les lloses!',
          rows: [
            '#========#',
            '==  =LL===',
            '#===S== ==',
          ],
          torches: [{ col: 1, row: 1 }, { col: 8, row: 1 }, { col: 7, row: 2 }],
          items: [
            { type: 'red_potion', col: 1, row: 2 },
            { type: 'red_potion', col: 8, row: 2 },
          ],
          shadowThief: { col: 6, row: 2, targetCol: 8 },
          guards: [],
          links: [],
        },
        {
          name: 'Avantcambra del Bastió',
          hint: 'La reixa cap al Guàrdia Gras s\'obre des de la fundició inferior!',
          chomperPeriod: 1.9,
          rows: [
            '#========#',
            '===C====G=',
            '===S=== =#',
          ],
          torches: [{ col: 2, row: 1 }, { col: 6, row: 1 }, { col: 2, row: 2 }],
          items: [{ type: 'big_potion', col: 1, row: 2 }],
          guards: [
            { col: 5, row: 1, dir: -1, hp: 5, rank: 'veteran', name: 'Guardià del Bastió' },
          ],
          links: [],
        },
        {
          name: 'El Pont del Guàrdia Gras',
          hint: 'ATENCIÓ: Quan brilli en vermell, fes PARADA PERFECTA (Espai) a la seva alçada!',
          rows: [
            '#========#',
            '===P====E#',
            '#========#',
          ],
          torches: [{ col: 1, row: 1 }, { col: 4, row: 1 }, { col: 7, row: 1 }],
          items: [],
          guards: [
            { col: 5, row: 1, dir: -1, hp: 7, rank: 'fat_guard', name: 'El Guàrdia Gras' },
          ],
          links: [
            { from: { rx: 3, ry: 0, col: 3, row: 1 }, to: { rx: 3, ry: 0, col: 8, row: 1 }, permanent: true },
          ],
        },
      ],
      // Row ry = 1 (Foundry Depths)
      [
        { name: 'Roca', rows: ['##########', '##########', '##########'], torches: [], items: [], guards: [], links: [] },
        {
          name: 'Forn de la Guàrdia',
          hint: 'Aquesta placa obre la reixa cap al Pont del Guàrdia Gras a dalt!',
          chomperPeriod: 1.9,
          rows: [
            '#====== ==',
            '#P=C===== ',
            '#===S=====',
          ].map((s, i) => (i === 1 ? '#P=C======' : s)),
          torches: [{ col: 2, row: 1 }, { col: 7, row: 1 }],
          items: [{ type: 'red_potion', col: 8, row: 2 }],
          guards: [
            { col: 6, row: 1, dir: -1, hp: 4, rank: 'captain', name: 'Capità del Forn' },
          ],
          links: [
            { from: { rx: 1, ry: 1, col: 1, row: 1 }, to: { rx: 2, ry: 0, col: 8, row: 1 }, permanent: true },
          ],
        },
        {
          name: 'Pou de la Fundició',
          hint: 'Puja pel buit dret per tornar a l\'Avantcambra del Bastió!',
          rows: [
            '======= =#',
            '===LL== =#',
            '=========#',
          ],
          torches: [{ col: 3, row: 0 }, { col: 6, row: 1 }],
          items: [],
          guards: [],
          links: [],
        },
        { name: 'Roca', rows: ['##########', '##########', '##########'], torches: [], items: [], guards: [], links: [] },
      ],
      // Row ry = 2
      [
        { name: 'Roca', rows: ['##########', '##########', '##########'], torches: [], items: [], guards: [], links: [] },
        { name: 'Roca', rows: ['##########', '##########', '##########'], torches: [], items: [], guards: [], links: [] },
        { name: 'Roca', rows: ['##########', '##########', '##########'], torches: [], items: [], guards: [], links: [] },
        { name: 'Roca', rows: ['##########', '##########', '##########'], torches: [], items: [], guards: [], links: [] },
      ],
    ],
  },

  // =========================================================================
  // LEVEL 6: La Torre del Visir (4x3 = GRAND 3-STORY VERTICAL TOWER ASCENT!)
  // =========================================================================
  {
    id: 5,
    name: 'Nivell 6: La Torre del Visir',
    shortName: 'Nivell 6: La Torre del Visir',
    subtitle: 'Escala tots 3 nivells de la torre, fusiona\'t amb el teu Doble i venç el Visir',
    palette: 'tower',
    startRoom: { rx: 0, ry: 2 },
    startTile: { col: 1, row: 2 },
    startDir: 1,
    startsWithSword: true,
    gridW: 4,
    gridH: 3,
    rooms: [
      // Row ry = 0 (Top of the Tower — Shadow Merge & Grand Vizier!)
      [
        { name: 'Muralla', rows: ['##########', '##########', '##########'], torches: [], items: [], guards: [], links: [] },
        {
          name: 'Mirador del Sostre Secret',
          hint: 'Prem la placa d\'aquesta cantonada per desbloquejar la Reixa Reial de la dreta!',
          rows: [
            '#P==C== =#',
            '#=== == ==',
            '#======= #',
          ],
          torches: [{ col: 2, row: 0 }, { col: 7, row: 0 }, { col: 4, row: 1 }],
          items: [{ type: 'red_potion', col: 8, row: 0 }],
          guards: [
            { col: 5, row: 0, dir: -1, hp: 5, rank: 'veteran', name: 'Guardià del Mirador' },
          ],
          links: [
            { from: { rx: 1, ry: 0, col: 1, row: 0 }, to: { rx: 3, ry: 0, col: 2, row: 1 }, permanent: true },
          ],
        },
        {
          name: 'Les Passarel·les del Vent',
          hint: 'El teu Doble et barra el pas! Recorda: sou la mateixa persona... (Q)',
          chomperPeriod: 1.85,
          rows: [
            '#===S=== #',
            '=== ======',
            '#======= #',
          ],
          torches: [{ col: 2, row: 0 }, { col: 6, row: 0 }, { col: 4, row: 1 }, { col: 3, row: 2 }],
          items: [
            { type: 'feather_potion', col: 1, row: 2 },
          ],
          guards: [
            { col: 6, row: 1, dir: -1, hp: 4, rank: 'shadow', name: 'El teu Doble' },
          ],
          links: [],
        },
        {
          name: 'La Cambra del Visir',
          hint: 'EL DUEL FINAL! El Gran Visir encadena combos mortals — domina la Parada (Espai)!',
          rows: [
            '#========#',
            '==G==P==E#',
            '#========#',
          ],
          torches: [{ col: 1, row: 1 }, { col: 4, row: 1 }, { col: 7, row: 1 }],
          items: [],
          guards: [
            { col: 6, row: 1, dir: -1, hp: 8, rank: 'vizier', name: 'El Gran Visir' },
          ],
          links: [
            { from: { rx: 3, ry: 0, col: 5, row: 1 }, to: { rx: 3, ry: 0, col: 8, row: 1 }, permanent: true },
          ],
        },
      ],
      // Row ry = 1 (Middle Tower — Loose Ceiling Chimney & Guard Gauntlet!)
      [
        {
          name: 'Galeria Mitjana',
          hint: 'Escala cap a l\'est pel Pont de les Lloses fins a l\'Escala dels Guàrdies!',
          chomperPeriod: 1.9,
          rows: [
            '#==== ====',
            '#=C===S===',
            '#=== === #',
          ],
          torches: [{ col: 2, row: 0 }, { col: 6, row: 1 }],
          items: [{ type: 'red_potion', col: 1, row: 0 }],
          guards: [],
          links: [],
        },
        {
          name: 'Pont de les Lloses',
          hint: 'Corre sense aturar-te sobre les lloses i vigila el Capità!',
          chomperPeriod: 1.85,
          rows: [
            '==LL=C====',
            '====C=== =',
            '#=====S==#',
          ],
          torches: [{ col: 1, row: 0 }, { col: 7, row: 0 }, { col: 3, row: 1 }],
          items: [{ type: 'red_potion', col: 8, row: 2 }],
          guards: [
            { col: 6, row: 1, dir: -1, hp: 4, rank: 'captain', name: 'Capità de la Torre' },
          ],
          links: [],
        },
        {
          name: 'Escala dels Guàrdies',
          hint: 'Venç el Veterà i salta al sostre de la dreta (↑) per pujar al cim de la torre!',
          chomperPeriod: 1.9,
          rows: [
            '==C==== =#',
            '===S=====#',
            '#========#',
          ],
          torches: [{ col: 1, row: 0 }, { col: 5, row: 0 }, { col: 2, row: 1 }],
          items: [{ type: 'big_potion', col: 1, row: 1 }],
          guards: [
            { col: 5, row: 0, dir: -1, hp: 5, rank: 'veteran', name: 'Veterà de la Torre' },
          ],
          links: [],
        },
        { name: 'Muralla', rows: ['##########', '##########', '##########'], torches: [], items: [], guards: [], links: [] },
      ],
      // Row ry = 2 (Tower Base — Ground Floor Start!)
      [
        {
          name: 'Base de la Torre',
          hint: 'Enfila\'t pel buit, activa la placa i puja pel sostre de la dreta al 2n pis!',
          chomperPeriod: 1.9,
          rows: [
            '#= =D=G==#',
            '#P=C=== =#',
            '#B==S====#',
          ],
          torches: [{ col: 4, row: 0 }, { col: 5, row: 1 }, { col: 3, row: 2 }, { col: 8, row: 2 }],
          items: [],
          guards: [],
          links: [
            { from: { rx: 0, ry: 2, col: 1, row: 1 }, to: { rx: 0, ry: 2, col: 6, row: 0 }, duration: 15 },
            { from: { rx: 0, ry: 2, col: 4, row: 0 }, to: { rx: 0, ry: 2, col: 6, row: 0 }, duration: 1 },
          ],
        },
        { name: 'Muralla', rows: ['##########', '##########', '##########'], torches: [], items: [], guards: [], links: [] },
        { name: 'Muralla', rows: ['##########', '##########', '##########'], torches: [], items: [], guards: [], links: [] },
        { name: 'Muralla', rows: ['##########', '##########', '##########'], torches: [], items: [], guards: [], links: [] },
      ],
    ],
  },
];
