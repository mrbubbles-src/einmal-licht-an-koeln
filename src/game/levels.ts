import { pattern } from './stitch.ts'
import { masterPatterns } from './master.ts'
import { ehrenfeld, harbour } from './post.ts'

export const perDistrict = 10
export const districts = ['Altstadt', 'Ehrenfeld', 'Rheinauhafen'] as const
export const oldTown = [
  {
    id: 'market',
    name: ['Fischmarkt', 'Fish Market'],
    pattern: pattern(
      [
        [-1.28, 1.14],
        [-1.28, -0.35],
        [0, -1.34],
        [1.28, -0.35],
        [1.28, 1.14],
      ],
      'B',
      'A-B B-C C-D D-E E-A B-D',
      '',
      'C'
    ),
  },
  {
    id: 'boat',
    name: ['Rheindampfer', 'Rhine Steamer'],
    pattern: pattern(
      [
        [-2, 0.04],
        [-1.24, 1],
        [1.24, 1],
        [2, 0.04],
        [0.55, 0.04],
        [-0.65, 0.04],
        [-0.65, -1.1],
        [0.55, -1.1],
      ],
      'B',
      'A-B B-C C-D D-E E-F F-A F-G G-H H-E F-B E-C',
      '',
      'G'
    ),
  },
  {
    id: 'martin',
    name: ['Groß St. Martin', 'Great St. Martin'],
    pattern: pattern(
      [
        [-1.65, 1.16],
        [-1.65, -0.25],
        [-0.66, 0.19],
        [-0.66, -0.83],
        [0, -1.55],
        [0.66, -0.83],
        [0.66, 0.19],
        [1.65, -0.25],
        [1.65, 1.16],
        [0, 1.16],
      ],
      'C',
      'A-B B-C C-D D-E E-F F-G G>H H-I I-J J-A C-J J-G C-G',
      '',
      'E'
    ),
  },
  {
    id: 'bridge',
    name: ['Hohenzollernbrücke', 'Hohenzollern Bridge'],
    pattern: pattern(
      [
        [-2.25, 0.7],
        [-0.75, 0.7],
        [0.75, 0.7],
        [2.25, 0.7],
        [-1.5, -0.74],
        [0, -1.08],
        [1.5, -0.74],
        [-2.58, -0.5],
        [2.58, -0.5],
      ],
      'A',
      'A-B B-C C-D A-E E-B B-F F>C C-G G-D H-A D-I E>F F-G H-E G>I',
      '',
      'I'
    ),
  },
  {
    id: 'wheel',
    name: ['Deutzer Kirmes', 'Deutz Fair'],
    pattern: pattern(
      [
        [0, -1.52],
        [1.14, -1],
        [1.45, 0.14],
        [0.94, 1.19],
        [0, 1.52],
        [-0.94, 1.19],
        [-1.45, 0.14],
        [-1.14, -1],
        [0, 0],
      ],
      'A',
      'A-B B-C C-D D>E E-F F-G G-H H-A B-I D-I F-I H>I B-D F-H',
      '',
      'C'
    ),
  },
  {
    id: 'tower',
    name: ['Colonius', 'Colonius Tower'],
    pattern: pattern(
      [
        [-1.1, 1.31],
        [0, 0.32],
        [1.1, 1.31],
        [-1.54, -0.54],
        [0, -1.39],
        [1.54, -0.54],
      ],
      'D',
      'A~B B~C C~A B-D D*E E-F F-B D*F',
      'B',
      'E'
    ),
  },
  {
    id: 'skyride',
    name: ['Rheinseilbahn', 'Rhine Cable Car'],
    pattern: pattern(
      [
        [-2, -1],
        [-1.14, -0.28],
        [0, 0.16],
        [1.14, -0.28],
        [2, -1],
        [-2, 1.05],
        [-0.93, 1.05],
        [0.93, 1.05],
        [2, 1.05],
        [0, -1.23],
      ],
      'G',
      'A*B B-C C~D D~E A-F F-G G-B B-J J-D D-H H-I I~E G*C C-H',
      'C',
      'J'
    ),
  },
  {
    id: 'rose',
    name: ['Domfenster', 'Cathedral Window'],
    pattern: pattern(
      [
        [0, -1.45],
        [1.42, 0],
        [0, 1.45],
        [-1.42, 0],
        [0, 0],
        [-1.36, -1.33],
        [1.36, -1.33],
        [1.36, 1.33],
        [-1.36, 1.33],
      ],
      'D',
      'B-C C*D D~A E-A E>B C~E D*E A-F F-D G*B A-G H-C B-H D>I I-C',
      'AC',
      'F'
    ),
  },
  {
    id: 'spires',
    name: ['Die Domspitzen', 'Twin Spires'],
    pattern: pattern(
      [
        [-1.72, 1.26],
        [-1.72, -0.27],
        [-1.08, -1.62],
        [-0.45, -0.27],
        [0, 0.355],
        [0.45, -0.27],
        [1.08, -1.62],
        [1.72, -0.27],
        [1.72, 1.26],
        [0, 1.26],
      ],
      'A',
      'A-B B-C C~D D*E E-F G-F H-G H*I I-J J-A D>B F*H A-D F-I B-E E~H',
      'DF',
      'C'
    ),
  },
  {
    id: 'heart',
    name: ['Kölsch Hätz', 'Heart of Cologne'],
    pattern: pattern(
      [
        [0, 1.65],
        [-1.82, -0.1],
        [-1.46, -1.16],
        [-0.68, -1.39],
        [0, -0.62],
        [0.68, -1.39],
        [1.46, -1.16],
        [1.82, -0.1],
        [-0.8, 0.14],
        [0.8, 0.14],
        [0, 0.704],
      ],
      'B',
      'B*A B-C C-D D-E E>F F-G G-H A*H E~I J-E J~K K~I I*B H*J I-J',
      'IJ',
      'K'
    ),
  },
] as const

export const levels = [...oldTown, ...ehrenfeld, ...harbour] as const
export const masterLevels = levels.map(({ id, name }) => ({ id, name, pattern: masterPatterns[id] }))
export const nightfall = 5
