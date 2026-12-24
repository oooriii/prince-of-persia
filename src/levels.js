// 6 handcrafted, progressively harder multi-room levels inspired by classic 1989 Prince of Persia.
// Each room is 3 rows x 10 cols:
// '#' wall | '=' floor | ' ' empty air | 'L' loose floor | 'S' spikes
// 'G' gate | 'P' open-plate | 'D' close-plate | 'C' chomper | 'E' exit | 'B' start

export const LEVELS = [
  // =========================================================================
  // LEVEL 1: Les Masmorres del Palau
  // =========================================================================
  {
    id: 0,
    name: 'Nivell 1: Les Masmorres del Palau',
    shortName: 'Nivell 1: Les Masmorres',
    subtitle: 'Recupera la teva espasa i escapa del calabós',
    palette: 'dungeon',
    startRoom: { rx: 1, ry: 0 },
    startTile: { col: 1, row: 0 },
    startDir: 1,
    startsWithSword: false,
    gridW: 3,
    gridH: 2,
    rooms: [
      [
        {
          name: 'Passadís de les Punxes',
          hint: 'Mantén Shift per caminar a poc a poc sobre les punxes',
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
            { from: { rx: 1, ry: 0, col: 4, row: 1 }, to: { rx: 1, ry: 0, col: 8, row: 1 }, duration: 12 },
          ],
        },
        {
          name: 'La Porta de la Masmorra',
          hint: 'En duel: ↑/↓ apunta Alt/Baix, F ataca, Espai para el cop!',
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
      [
        {
          name: "La Cambra de l'Espasa",
          hint: "Prem ↓ sobre l'espasa per recollir-la!",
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
        {
          name: 'La Cisterna Secreta',
          hint: "Salta les lloses inestables per aconseguir l'elixir de vida",
          rows: [
            '#========#',
            '= ==LL= =#',
            '#===S====#',
          ],
          torches: [{ col: 2, row: 1 }, { col: 8, row: 1 }, { col: 5, row: 2 }],
          items: [{ type: 'big_potion', col: 8, row: 1 }],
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
  // LEVEL 2: Les Galeries de les Fulles
  // =========================================================================
  {
    id: 1,
    name: 'Nivell 2: Les Galeries de les Fulles',
    shortName: 'Nivell 2: Galeries de les Fulles',
    subtitle: 'Supera les guillotines i els abismes del palau',
    palette: 'palace',
    startRoom: { rx: 0, ry: 0 },
    startTile: { col: 1, row: 0 },
    startDir: 1,
    startsWithSword: true,
    gridW: 4,
    gridH: 2,
    rooms: [
      [
        {
          name: 'Galeria de la Guillotina',
          hint: "Trepitja la llosa de l'esquerra i corre sota la reixa!",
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
        {
          name: 'Sala dels Sentinelles',
          hint: 'Ataca on NO estigui la seva guàrdia, o fes parada amb Espai!',
          rows: [
            '#========#',
            '===C=== ==',
            '#==S==L===',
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
          hint: "Prem la llosa inferior, enfila't i creua abans que caigui la reixa!",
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
        {
          name: 'Santuari del Capità',
          hint: "Un Capità d'elit protegeix la sortida! Vigila els contraatacs!",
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
      [
        {
          name: 'Fossat',
          rows: ['##########', '##########', '##########'],
          torches: [],
          items: [],
          guards: [],
          links: [],
        },
        {
          name: 'Cripta Oculta',
          hint: "Has trobat un elixir secret! Enfila't per on has caigut.",
          rows: [
            '#========#',
            '#========#',
            '#========#',
          ],
          torches: [{ col: 2, row: 0 }, { col: 7, row: 0 }],
          items: [{ type: 'big_potion', col: 2, row: 0 }],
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
  // LEVEL 3: Les Catacumbes de l'Esquelet
  // =========================================================================
  {
    id: 2,
    name: "Nivell 3: Les Catacumbes de l'Esquelet",
    shortName: "Nivell 3: Catacumbes de l'Esquelet",
    subtitle: 'Els guàrdies d\'ossos custodien els passatges subterranis',
    palette: 'catacomb',
    startRoom: { rx: 0, ry: 0 },
    startTile: { col: 1, row: 0 },
    startDir: 1,
    startsWithSword: true,
    gridW: 4,
    gridH: 2,
    rooms: [
      [
        {
          name: 'Entrada de les Catacumbes',
          hint: 'Baixa al nivell inferior per activar la reixa de la cripta',
          chomperPeriod: 2.15,
          rows: [
            '#B==S== =#',
            '#= =LL==G=',
            '#=P==S===#',
          ],
          torches: [{ col: 2, row: 0 }, { col: 6, row: 1 }, { col: 3, row: 2 }],
          items: [{ type: 'red_potion', col: 7, row: 2 }],
          guards: [],
          links: [
            { from: { rx: 0, ry: 0, col: 2, row: 2 }, to: { rx: 0, ry: 0, col: 8, row: 1 }, duration: 14 },
          ],
        },
        {
          name: 'Ossera dels Sentinelles',
          hint: "El Guàrdia Esquelet canvia d'alçada molt ràpid! Llegeix-li l'atac!",
          chomperPeriod: 2.1,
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
          name: 'Galeria de la Foscor',
          hint: 'Activa la llosa entre les trampes i enfila-t\'hi ràpid!',
          chomperPeriod: 2.05,
          rows: [
            '#========#',
            '==  =C==G=',
            '===S==CP=#',
          ],
          torches: [{ col: 1, row: 1 }, { col: 7, row: 1 }, { col: 2, row: 2 }, { col: 8, row: 2 }],
          items: [],
          guards: [],
          links: [
            { from: { rx: 2, ry: 0, col: 7, row: 2 }, to: { rx: 2, ry: 0, col: 8, row: 1 }, duration: 15 },
          ],
        },
        {
          name: 'Altar de les Ombres',
          hint: 'Venç el segon Esquelet per sortir de les catacumbes!',
          rows: [
            '#========#',
            '===P====E#',
            '#========#',
          ],
          torches: [{ col: 2, row: 1 }, { col: 5, row: 1 }, { col: 7, row: 1 }],
          items: [],
          guards: [
            { col: 5, row: 1, dir: -1, hp: 4, rank: 'skeleton', name: 'Esquelet de la Cripta' },
          ],
          links: [
            { from: { rx: 3, ry: 0, col: 3, row: 1 }, to: { rx: 3, ry: 0, col: 8, row: 1 }, permanent: true },
          ],
        },
      ],
      [
        {
          name: 'Fossat',
          rows: ['##########', '##########', '##########'],
          torches: [],
          items: [],
          guards: [],
          links: [],
        },
        {
          name: 'Tomba Secreta',
          hint: "Elixir ocult sota la llosa! Enfila't per sortir.",
          rows: [
            '#========#',
            '#========#',
            '#========#',
          ],
          torches: [{ col: 2, row: 0 }, { col: 7, row: 0 }],
          items: [{ type: 'big_potion', col: 2, row: 0 }],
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
  // LEVEL 4: El Pont dels Miralls
  // =========================================================================
  {
    id: 3,
    name: 'Nivell 4: El Pont dels Miralls',
    shortName: 'Nivell 4: El Pont dels Miralls',
    subtitle: 'Guillotines dobles i guàrdies veterans del palau',
    palette: 'palace',
    startRoom: { rx: 0, ry: 0 },
    startTile: { col: 1, row: 0 },
    startDir: 1,
    startsWithSword: true,
    gridW: 4,
    gridH: 2,
    rooms: [
      [
        {
          name: 'Corredor de les Fulles Dobles',
          hint: 'Dues guillotines seguides! Calcula el ritme abans de córrer.',
          chomperPeriod: 2.0,
          rows: [
            '#B=LL= ==#',
            '#==C==C===',
            '#========#',
          ],
          torches: [{ col: 2, row: 0 }, { col: 2, row: 1 }, { col: 8, row: 1 }],
          items: [],
          guards: [],
          links: [],
        },
        {
          name: 'Saló del Capità',
          hint: 'Baixa per derrotar el Capità i obrir la reixa superior!',
          chomperPeriod: 2.0,
          rows: [
            '#========#',
            '==  ==C=G=',
            '#= =====P#',
          ],
          torches: [{ col: 1, row: 1 }, { col: 7, row: 1 }, { col: 3, row: 2 }, { col: 7, row: 2 }],
          items: [],
          guards: [
            { col: 5, row: 2, dir: -1, hp: 4, rank: 'captain', name: 'Capità dels Miralls' },
          ],
          links: [
            { from: { rx: 1, ry: 0, col: 8, row: 2 }, to: { rx: 1, ry: 0, col: 8, row: 1 }, duration: 18 },
          ],
        },
        {
          name: 'El Pont del Mirall',
          hint: 'Un Mirall Màgic brilla al fons del pont... atreveix-te a travessar-lo!',
          chomperPeriod: 1.95,
          rows: [
            '#========#',
            '==LL=C=M==',
            '#===S====#',
          ],
          torches: [{ col: 1, row: 1 }, { col: 8, row: 1 }, { col: 2, row: 2 }],
          items: [{ type: 'big_potion', col: 1, row: 2 }],
          guards: [],
          links: [],
        },
        {
          name: 'Cambra del Veterà',
          hint: 'El Guàrdia Veterà adapta la seva defensa! Fes parades perfectes (Espai)!',
          rows: [
            '#========#',
            '===P====E#',
            '#========#',
          ],
          torches: [{ col: 2, row: 1 }, { col: 5, row: 1 }, { col: 7, row: 1 }],
          items: [],
          guards: [
            { col: 5, row: 1, dir: -1, hp: 5, rank: 'veteran', name: 'Guàrdia Reial Veterà' },
          ],
          links: [
            { from: { rx: 3, ry: 0, col: 3, row: 1 }, to: { rx: 3, ry: 0, col: 8, row: 1 }, permanent: true },
          ],
        },
      ],
      [
        {
          name: 'Fossat',
          rows: ['##########', '##########', '##########'],
          torches: [],
          items: [],
          guards: [],
          links: [],
        },
        {
          name: 'Cambra de les Pocions',
          hint: 'Poció de vida i de ploma! Torna a pujar per la columna oberta.',
          rows: [
            '#========#',
            '#========#',
            '#========#',
          ],
          torches: [{ col: 3, row: 0 }, { col: 7, row: 0 }],
          items: [
            { type: 'red_potion', col: 5, row: 0 },
            { type: 'feather_potion', col: 7, row: 0 },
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
  // LEVEL 5: La Fortalesa del Guàrdia Gras (Classic PoP Level 6 Homage!)
  // =========================================================================
  {
    id: 4,
    name: 'Nivell 5: La Fortalesa del Guàrdia Gras',
    shortName: 'Nivell 5: El Guàrdia Gras',
    subtitle: 'El mític guerrer més temut del palau et barra el pas',
    palette: 'fortress',
    startRoom: { rx: 0, ry: 0 },
    startTile: { col: 1, row: 0 },
    startDir: 1,
    startsWithSword: true,
    gridW: 4,
    gridH: 2,
    rooms: [
      [
        {
          name: 'Bastió del Ferro',
          hint: 'Activa la placa de l\'esquerra i supera punxes i guillotina ràpidament!',
          chomperPeriod: 1.95,
          rows: [
            '#B==C== =#',
            '#P=S=C==G=',
            '#========#',
          ],
          torches: [{ col: 2, row: 0 }, { col: 2, row: 1 }, { col: 7, row: 1 }],
          items: [],
          guards: [],
          links: [
            { from: { rx: 0, ry: 0, col: 1, row: 1 }, to: { rx: 0, ry: 0, col: 8, row: 1 }, duration: 12 },
          ],
        },
        {
          name: 'Fossat de les Lloses',
          hint: 'Salt en cursa sobre el buit i sprint directe sobre les lloses!',
          rows: [
            '#========#',
            '==  =LL===',
            '#===S====#',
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
          name: 'Avantcambra de la Guàrdia',
          hint: 'A sota hi ha un Elixir Reial: et farà falta contra el Guàrdia Gras!',
          chomperPeriod: 1.95,
          rows: [
            '#========#',
            '===C=== ==',
            '#==S=====#',
          ],
          torches: [{ col: 2, row: 1 }, { col: 6, row: 1 }, { col: 2, row: 2 }],
          items: [{ type: 'big_potion', col: 1, row: 2 }],
          guards: [
            { col: 5, row: 1, dir: -1, hp: 4, rank: 'captain', name: 'Guardià del Bastió' },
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
      [
        { name: 'Fossat', rows: ['##########', '##########', '##########'], torches: [], items: [], guards: [], links: [] },
        { name: 'Fossat', rows: ['##########', '##########', '##########'], torches: [], items: [], guards: [], links: [] },
        { name: 'Fossat', rows: ['##########', '##########', '##########'], torches: [], items: [], guards: [], links: [] },
        { name: 'Fossat', rows: ['##########', '##########', '##########'], torches: [], items: [], guards: [], links: [] },
      ],
    ],
  },

  // =========================================================================
  // LEVEL 6: La Torre del Visir (Final Ascent & Duel!)
  // =========================================================================
  {
    id: 5,
    name: 'Nivell 6: La Torre del Visir',
    shortName: 'Nivell 6: La Torre del Visir',
    subtitle: 'Escala la torre i venç el Gran Visir per salvar la Princesa',
    palette: 'tower',
    startRoom: { rx: 0, ry: 1 },
    startTile: { col: 1, row: 2 },
    startDir: 1,
    startsWithSword: true,
    gridW: 4,
    gridH: 2,
    rooms: [
      [
        { name: 'Muralla', rows: ['##########', '##########', '##########'], torches: [], items: [], guards: [], links: [] },
        { name: 'Muralla', rows: ['##########', '##########', '##########'], torches: [], items: [], guards: [], links: [] },
        {
          name: 'Les Passarel·les del Vent',
          hint: 'El teu Doble et barra el pas! Recorda: sou la mateixa persona...',
          chomperPeriod: 1.9,
          rows: [
            '#===P=== #',
            '#= =======',
            '#======= #',
          ],
          torches: [{ col: 2, row: 0 }, { col: 6, row: 0 }, { col: 4, row: 1 }, { col: 3, row: 2 }],
          items: [
            { type: 'red_potion', col: 1, row: 0 },
            { type: 'feather_potion', col: 1, row: 2 },
          ],
          guards: [
            { col: 6, row: 1, dir: -1, hp: 4, rank: 'shadow', name: 'El teu Doble' },
          ],
          links: [
            { from: { rx: 2, ry: 0, col: 4, row: 0 }, to: { rx: 3, ry: 0, col: 2, row: 1 }, duration: 18 },
          ],
        },
        {
          name: 'La Cambra del Visir',
          hint: 'EL DUEL FINAL! Llegeix els atacs del Gran Visir i salva la Princesa!',
          rows: [
            '#========#',
            '==G==P==E#',
            '#========#',
          ],
          torches: [{ col: 1, row: 1 }, { col: 4, row: 1 }, { col: 7, row: 1 }],
          items: [],
          guards: [
            { col: 6, row: 1, dir: -1, hp: 7, rank: 'vizier', name: 'El Gran Visir' },
          ],
          links: [
            { from: { rx: 3, ry: 0, col: 5, row: 1 }, to: { rx: 3, ry: 0, col: 8, row: 1 }, permanent: true },
          ],
        },
      ],
      [
        {
          name: 'Base de la Torre',
          hint: "Enfila't pel buit de la dreta, activa la llosa i puja cap a la reixa!",
          chomperPeriod: 1.95,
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
        {
          name: 'Pont de les Lloses',
          hint: 'Corre sense aturar-te sobre les lloses esquerdades!',
          chomperPeriod: 1.9,
          rows: [
            '==LL=C====',
            '#=====S==#',
            '#========#',
          ],
          torches: [{ col: 1, row: 0 }, { col: 7, row: 0 }, { col: 3, row: 1 }],
          items: [{ type: 'red_potion', col: 8, row: 1 }],
          guards: [],
          links: [],
        },
        {
          name: 'Escala dels Guàrdies',
          hint: 'Derrota el Veterà i salta al sostre de la dreta (↑) per pujar a la torre!',
          chomperPeriod: 1.95,
          rows: [
            '==C==== =#',
            '#===S====#',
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
    ],
  },
];
