import type { Drill } from '@/lib/drill';

export interface DrillFewShotEntry {
  id: string;
  title: string;
  category: string;
  tags: string[];
  sourceInspiration: string;
  drill: Drill;
}

/**
 * Database di riferimento gold-standard ispirato alla grammatica visiva e
 * tattica degli esercizi di @onside-training/shorts:
 * - campo 2D visto dall'alto ben spaziato (coordinate 8..92)
 * - riquadri/griglie delimitati da coni angolari e zone tratteggiate esatte
 * - porticine di coni o mini-porte con traiettorie chiare e pulite
 * - sequenze progressive di 3-5 step con azioni sfasate tramite startAt
 *
 * Tutti gli esempi devono passare `repairDrill` con 0 correzioni (`fixes: []`).
 */
export const ONSIDE_DRILL_DATASET: DrillFewShotEntry[] = [
  {
    id: 'onside-rondo-4v2',
    title: 'Rondo classico 4v2 con angolo di appoggio',
    category: 'possesso',
    tags: [
      'rondo',
      '4v2',
      'torello',
      'possesso',
      'possession',
      'quadrato',
      'passaggio',
      'pressione',
      'sostegno',
    ],
    sourceInspiration: '@onside-training: The classic 4v2 rondo',
    drill: {
      id: 'onside-rondo-4v2',
      name: 'Rondo 4v2 con apertura di linea',
      description:
        'Quattro possessori blu sui lati di un quadrato delimitato da coni sfidano due pressori rossi interni. Chi non ha palla si muove sul lato per aprire sempre due linee di passaggio pulite.',
      category: 'possesso',
      ageGroup: 'U14',
      pitch: { shape: 'rectangle', width: 12, height: 12 },
      cycles: 3,
      objects: [
        { id: 'c1', kind: 'cone', x: 24, y: 24 },
        { id: 'c2', kind: 'cone', x: 76, y: 24 },
        { id: 'c3', kind: 'cone', x: 76, y: 76 },
        { id: 'c4', kind: 'cone', x: 24, y: 76 },
        { id: 'z1', kind: 'zone', x: 50, y: 50, width: 52, height: 52 },
        { id: 'b1', kind: 'player', team: 'blue', label: '2', x: 50, y: 18, hasBall: true },
        { id: 'b2', kind: 'player', team: 'blue', label: '4', x: 82, y: 50 },
        { id: 'b3', kind: 'player', team: 'blue', label: '6', x: 50, y: 82 },
        { id: 'b4', kind: 'player', team: 'blue', label: '8', x: 18, y: 50 },
        { id: 'r1', kind: 'player', team: 'red', label: '9', x: 46, y: 38 },
        { id: 'r2', kind: 'player', team: 'red', label: '10', x: 56, y: 58 },
        { id: 'ball', kind: 'ball', x: 50, y: 18 },
      ],
      sequence: [
        {
          id: 's1',
          description:
            'Il possessore alto gioca rapido sul lato destro mentre il secondo rosso scala a chiudere la linea centrale.',
          duration: 2400,
          actions: [
            { id: 's1-a1', type: 'pass', subject: 'ball', target: 'b2', duration: 750, startAt: 0, easing: 'easeOut' },
            { id: 's1-a2', type: 'run', subject: 'r1', to: { x: 64, y: 42 }, duration: 1100, startAt: 250, easing: 'easeInOut' },
            { id: 's1-a3', type: 'move', subject: 'b3', to: { x: 62, y: 82 }, duration: 1000, startAt: 450, easing: 'easeInOut' },
          ],
        },
        {
          id: 's2',
          description:
            'Appoggio immediato in basso per attirare fuori la coppia di pressione e aprire il lato opposto.',
          duration: 2400,
          actions: [
            { id: 's2-a1', type: 'pass', subject: 'ball', target: 'b3', duration: 750, startAt: 0, easing: 'easeOut' },
            { id: 's2-a2', type: 'run', subject: 'r2', to: { x: 60, y: 68 }, duration: 1050, startAt: 300, easing: 'easeInOut' },
            { id: 's2-a3', type: 'move', subject: 'b4', to: { x: 18, y: 60 }, duration: 950, startAt: 500, easing: 'easeInOut' },
          ],
        },
        {
          id: 's3',
          description:
            'Scarico diagonale sul compagno a sinistra che orienta il corpo verso il vertice alto.',
          duration: 2400,
          actions: [
            { id: 's3-a1', type: 'pass', subject: 'ball', target: 'b4', duration: 850, startAt: 0, easing: 'easeOut' },
            { id: 's3-a2', type: 'move', subject: 'r1', to: { x: 42, y: 46 }, duration: 1100, startAt: 350, easing: 'easeInOut' },
            { id: 's3-a3', type: 'move', subject: 'b1', to: { x: 38, y: 18 }, duration: 950, startAt: 450, easing: 'easeInOut' },
          ],
        },
        {
          id: 's4',
          description:
            'Chiusura del giro con palla filtrante alta per punire il ritardo del difendente di copertura.',
          duration: 2200,
          actions: [
            { id: 's4-a1', type: 'pass', subject: 'ball', target: 'b1', duration: 800, startAt: 0, easing: 'easeOut' },
            { id: 's4-a2', type: 'move', subject: 'r2', to: { x: 50, y: 56 }, duration: 1000, startAt: 300, easing: 'easeInOut' },
          ],
        },
      ],
    },
  },
  {
    id: 'onside-rondo-3v3-plus-3',
    title: 'Gioco posizionale 3v3+3 con jolly centrale',
    category: 'possesso',
    tags: [
      '3v3+3',
      'jolly',
      'guardiola',
      'posizionale',
      'positional',
      'rondo',
      'possesso',
      'linee',
      'cambio gioco',
      'terzo uomo',
    ],
    sourceInspiration: '@onside-training: 5 possession drills / Guardiola Possession Drill',
    drill: {
      id: 'onside-rondo-3v3-plus-3',
      name: 'Possesso posizionale 3v3+3',
      description:
        'Tre blu e tre rossi si contendono il possesso aiutati da tre jolly gialli: due sui lati corti e uno dentro il campo. Obiettivo: collegare un lato corto all altro usando il jolly centrale come terzo uomo.',
      category: 'possesso',
      ageGroup: 'U16',
      pitch: { shape: 'rectangle', width: 22, height: 16 },
      cycles: 2,
      objects: [
        { id: 'c1', kind: 'cone', x: 18, y: 24 },
        { id: 'c2', kind: 'cone', x: 82, y: 24 },
        { id: 'c3', kind: 'cone', x: 82, y: 76 },
        { id: 'c4', kind: 'cone', x: 18, y: 76 },
        { id: 'z1', kind: 'zone', x: 50, y: 50, width: 64, height: 52 },
        { id: 'j1', kind: 'player', team: 'yellow', label: 'J', x: 11, y: 50, hasBall: true },
        { id: 'j2', kind: 'player', team: 'yellow', label: 'J', x: 50, y: 50 },
        { id: 'j3', kind: 'player', team: 'yellow', label: 'J', x: 89, y: 50 },
        { id: 'b1', kind: 'player', team: 'blue', label: '4', x: 32, y: 34 },
        { id: 'b2', kind: 'player', team: 'blue', label: '6', x: 32, y: 66 },
        { id: 'b3', kind: 'player', team: 'blue', label: '8', x: 66, y: 34 },
        { id: 'r1', kind: 'player', team: 'red', label: '5', x: 46, y: 30 },
        { id: 'r2', kind: 'player', team: 'red', label: '7', x: 46, y: 70 },
        { id: 'r3', kind: 'player', team: 'red', label: '9', x: 66, y: 64 },
        { id: 'ball', kind: 'ball', x: 11, y: 50 },
      ],
      sequence: [
        {
          id: 's1',
          description:
            'Il jolly di sinistra attiva la mezzala blu mentre il jolly centrale si smarca nello spazio libero tra i due pressori.',
          duration: 2400,
          actions: [
            { id: 's1-a1', type: 'pass', subject: 'ball', target: 'b1', duration: 750, startAt: 0, easing: 'easeOut' },
            { id: 's1-a2', type: 'run', subject: 'j2', to: { x: 54, y: 42 }, duration: 1050, startAt: 300, easing: 'easeInOut' },
            { id: 's1-a3', type: 'run', subject: 'r1', to: { x: 40, y: 34 }, duration: 1000, startAt: 350, easing: 'easeInOut' },
          ],
        },
        {
          id: 's2',
          description:
            'Palla dentro sul jolly centrale a un tocco per rompere la prima pressione dei rossi.',
          duration: 2300,
          actions: [
            { id: 's2-a1', type: 'pass', subject: 'ball', target: 'j2', duration: 700, startAt: 0, easing: 'easeOut' },
            { id: 's2-a2', type: 'move', subject: 'b3', to: { x: 72, y: 40 }, duration: 1000, startAt: 250, easing: 'easeInOut' },
            { id: 's2-a3', type: 'move', subject: 'r3', to: { x: 62, y: 54 }, duration: 1000, startAt: 400, easing: 'easeInOut' },
          ],
        },
        {
          id: 's3',
          description:
            'Scarico orientato su b3 che attacca in conduzione breve per attirare il difendente centrale.',
          duration: 2400,
          actions: [
            { id: 's3-a1', type: 'pass', subject: 'ball', target: 'b3', duration: 700, startAt: 0, easing: 'easeOut' },
            { id: 's3-a2', type: 'dribble', subject: 'b3', to: { x: 76, y: 46 }, duration: 1000, startAt: 750, easing: 'easeInOut' },
            { id: 's3-a3', type: 'move', subject: 'b2', to: { x: 48, y: 66 }, duration: 1100, startAt: 300, easing: 'easeInOut' },
          ],
        },
        {
          id: 's4',
          description:
            'Raggiunto il jolly opposto j3: la squadra conquista il punto e il possesso riparte verso sinistra.',
          duration: 2000,
          actions: [
            { id: 's4-a1', type: 'pass', subject: 'ball', target: 'j3', duration: 700, startAt: 0, easing: 'easeOut' },
            { id: 's4-a2', type: 'move', subject: 'j2', to: { x: 50, y: 50 }, duration: 950, startAt: 350, easing: 'easeInOut' },
          ],
        },
      ],
    },
  },
  {
    id: 'onside-2v2-small-goals',
    title: 'Partitella 2v2 con quattro mini porte',
    category: 'transizione',
    tags: [
      '2v2',
      'porticine',
      'mini porte',
      'small goals',
      'transizione',
      'duello',
      'sovrapposizione',
      'finalizzazione',
      'partitella',
    ],
    sourceInspiration: '@onside-training: 2v2 on small goals',
    drill: {
      id: 'onside-2v2-small-goals',
      name: '2v2 su quattro mini porte',
      description:
        'Due blu contro due rossi dentro un campo rettangolare con due mini porte per linea di fondo. La combinazione punta ad isolare il 2v1 lato debole per chiudere nella porticina opposta.',
      category: 'transizione',
      ageGroup: 'U12',
      pitch: { shape: 'rectangle', width: 20, height: 15 },
      cycles: 2,
      objects: [
        { id: 'c1', kind: 'cone', x: 18, y: 18 },
        { id: 'c2', kind: 'cone', x: 82, y: 18 },
        { id: 'c3', kind: 'cone', x: 82, y: 82 },
        { id: 'c4', kind: 'cone', x: 18, y: 82 },
        { id: 'z1', kind: 'zone', x: 50, y: 50, width: 64, height: 64 },
        { id: 'g1', kind: 'goal', x: 32, y: 12, width: 12, height: 4 },
        { id: 'g2', kind: 'goal', x: 68, y: 12, width: 12, height: 4 },
        { id: 'g3', kind: 'goal', x: 32, y: 88, width: 12, height: 4 },
        { id: 'g4', kind: 'goal', x: 68, y: 88, width: 12, height: 4 },
        { id: 'b1', kind: 'player', team: 'blue', label: '7', x: 34, y: 68, hasBall: true },
        { id: 'b2', kind: 'player', team: 'blue', label: '9', x: 64, y: 66 },
        { id: 'r1', kind: 'player', team: 'red', label: '4', x: 38, y: 36 },
        { id: 'r2', kind: 'player', team: 'red', label: '5', x: 64, y: 34 },
        { id: 'ball', kind: 'ball', x: 34, y: 68 },
      ],
      sequence: [
        {
          id: 's1',
          description:
            'Il blu 7 punta in conduzione interna per fissare il primo difendente mentre il compagno attacca la corsia esterna.',
          duration: 2400,
          actions: [
            { id: 's1-a1', type: 'dribble', subject: 'b1', to: { x: 46, y: 54 }, duration: 1200, startAt: 0, easing: 'easeInOut' },
            { id: 's1-a2', type: 'run', subject: 'b2', to: { x: 70, y: 48 }, duration: 1200, startAt: 200, easing: 'easeInOut' },
            { id: 's1-a3', type: 'run', subject: 'r1', to: { x: 48, y: 42 }, duration: 1000, startAt: 400, easing: 'easeInOut' },
          ],
        },
        {
          id: 's2',
          description:
            'Scarico diagonale sul compagno largo che si trova di fronte al solo r2 vicino alla porta destra.',
          duration: 2300,
          actions: [
            { id: 's2-a1', type: 'pass', subject: 'ball', target: 'b2', duration: 750, startAt: 0, easing: 'easeOut' },
            { id: 's2-a2', type: 'run', subject: 'b1', to: { x: 34, y: 34 }, duration: 1350, startAt: 350, easing: 'easeInOut' },
            { id: 's2-a3', type: 'move', subject: 'r2', to: { x: 68, y: 38 }, duration: 950, startAt: 300, easing: 'easeInOut' },
          ],
        },
        {
          id: 's3',
          description:
            'Il tagliato sul lato debole libera la porta sinistra: filtrante preciso sul movimento di b1.',
          duration: 2200,
          actions: [
            { id: 's3-a1', type: 'pass', subject: 'ball', target: 'b1', duration: 800, startAt: 0, easing: 'easeOut' },
            { id: 's3-a2', type: 'move', subject: 'r1', to: { x: 44, y: 30 }, duration: 1000, startAt: 250, easing: 'easeInOut' },
          ],
        },
        {
          id: 's4',
          description:
            'Conclusione di prima intenzione nella mini porta sinistra prima del recupero dei difendenti.',
          duration: 1800,
          actions: [
            { id: 's4-a1', type: 'shoot', subject: 'ball', target: 'g1', duration: 700, startAt: 0, easing: 'easeOut' },
          ],
        },
      ],
    },
  },
  {
    id: 'onside-triangle-passing-goal',
    title: 'Triangolo di passaggi e finalizzazione in porta',
    category: 'finalizzazione',
    tags: [
      'triangolo',
      'triangle',
      'passaggi',
      'uno-due',
      'one-two',
      'tiro',
      'finalizzazione',
      'shooting',
      'riscaldamento',
      'warm-up',
      'sponda',
    ],
    sourceInspiration: '@onside-training: Triangle Passing Drill to Goal in 3 variations',
    drill: {
      id: 'onside-triangle-passing-goal',
      name: 'Triangolo di passaggi con tiro in porta',
      description:
        'Tre stazioni a triangolo davanti all area di rigore portano alla conclusione contro il portiere. Combinazione rapida uno-due, terzo uomo e attacco frontale della porta.',
      category: 'finalizzazione',
      ageGroup: 'U14',
      pitch: { shape: 'half-pitch', width: 40, height: 35 },
      cycles: 3,
      objects: [
        { id: 'g1', kind: 'goal', x: 50, y: 10, width: 22, height: 4 },
        { id: 'gk', kind: 'player', team: 'yellow', label: 'GK', x: 50, y: 16 },
        { id: 'c1', kind: 'cone', x: 50, y: 84 },
        { id: 'c2', kind: 'cone', x: 24, y: 54 },
        { id: 'c3', kind: 'cone', x: 76, y: 54 },
        { id: 'p1', kind: 'player', team: 'blue', label: '6', x: 42, y: 80, hasBall: true },
        { id: 'p2', kind: 'player', team: 'blue', label: '8', x: 32, y: 54 },
        { id: 'p3', kind: 'player', team: 'blue', label: '9', x: 68, y: 54 },
        { id: 'ball', kind: 'ball', x: 42, y: 80 },
      ],
      sequence: [
        {
          id: 's1',
          description:
            'Il vertice basso p1 attiva la stazione sinistra p2 mentre la punta p3 si apre sul lato destro.',
          duration: 2100,
          actions: [
            { id: 's1-a1', type: 'pass', subject: 'ball', target: 'p2', duration: 750, startAt: 0, easing: 'easeOut' },
            { id: 's1-a2', type: 'run', subject: 'p1', to: { x: 50, y: 66 }, duration: 1100, startAt: 350, easing: 'easeInOut' },
            { id: 's1-a3', type: 'move', subject: 'p3', to: { x: 64, y: 46 }, duration: 1000, startAt: 400, easing: 'easeInOut' },
          ],
        },
        {
          id: 's2',
          description:
            'Uno-due diagonale verso la stazione destra p3 che riceve orientato verso la porta.',
          duration: 2200,
          actions: [
            { id: 's2-a1', type: 'pass', subject: 'ball', target: 'p3', duration: 800, startAt: 0, easing: 'easeOut' },
            { id: 's2-a2', type: 'run', subject: 'p2', to: { x: 42, y: 34 }, duration: 1300, startAt: 350, easing: 'easeInOut' },
          ],
        },
        {
          id: 's3',
          description:
            'Palla filtrante nello spazio centrale per il taglio senza palla di p2 davanti al limite dell area.',
          duration: 2100,
          actions: [
            { id: 's3-a1', type: 'pass', subject: 'ball', target: 'p2', duration: 750, startAt: 0, easing: 'easeOut' },
            { id: 's3-a2', type: 'move', subject: 'gk', to: { x: 46, y: 16 }, duration: 850, startAt: 300, easing: 'easeInOut' },
          ],
        },
        {
          id: 's4',
          description:
            'Controllo breve e tiro deciso sul secondo palo per chiudere la combinazione a triangolo.',
          duration: 1900,
          actions: [
            { id: 's4-a1', type: 'shoot', subject: 'ball', to: { x: 56, y: 11 }, duration: 650, startAt: 200, easing: 'easeOut' },
          ],
        },
      ],
    },
  },
  {
    id: 'onside-gates-passing',
    title: 'Passaggi e conduzione attraverso porticine di coni',
    category: 'possesso',
    tags: [
      'gates',
      'porticine',
      'coni',
      'futsal',
      'coppia',
      'partner',
      'conduzione',
      'dribbling',
      'tecnica',
      'riscaldamento',
      'passaggio',
    ],
    sourceInspiration: '@onside-training: Futsal Drill: Partner Passing Through a Gate',
    drill: {
      id: 'onside-gates-passing',
      name: 'Passaggi a coppie tra porticine di coni',
      description:
        'Tre porticine formate da coppie di coni sul campo. Le coppie devono far filtrare il passaggio dentro una porticina, riceverlo orientati e condurre rapidamente verso la porticina successiva.',
      category: 'possesso',
      ageGroup: 'U10',
      pitch: { shape: 'rectangle', width: 24, height: 18 },
      cycles: 3,
      objects: [
        { id: 'c1', kind: 'cone', x: 42, y: 28 },
        { id: 'c2', kind: 'cone', x: 58, y: 28 },
        { id: 'c3', kind: 'cone', x: 24, y: 56 },
        { id: 'c4', kind: 'cone', x: 24, y: 70 },
        { id: 'c5', kind: 'cone', x: 74, y: 56 },
        { id: 'c6', kind: 'cone', x: 74, y: 70 },
        { id: 'p1', kind: 'player', team: 'blue', label: '1', x: 50, y: 16, hasBall: true },
        { id: 'p2', kind: 'player', team: 'blue', label: '2', x: 50, y: 40 },
        { id: 'p3', kind: 'player', team: 'red', label: '3', x: 36, y: 63 },
        { id: 'p4', kind: 'player', team: 'red', label: '4', x: 62, y: 63 },
        { id: 'ball', kind: 'ball', x: 50, y: 16 },
      ],
      sequence: [
        {
          id: 's1',
          description:
            'Il giocatore 1 trasmette d interno attraverso la porticina centrale verso il compagno 2.',
          duration: 2100,
          actions: [
            { id: 's1-a1', type: 'pass', subject: 'ball', target: 'p2', duration: 800, startAt: 0, easing: 'easeOut' },
            { id: 's1-a2', type: 'move', subject: 'p1', to: { x: 64, y: 22 }, duration: 1000, startAt: 500, easing: 'easeInOut' },
          ],
        },
        {
          id: 's2',
          description:
            'Controllo orientato verso destra e conduzione rapida in preparazione al cambio di porticina.',
          duration: 2200,
          actions: [
            { id: 's2-a1', type: 'dribble', subject: 'p2', to: { x: 60, y: 46 }, duration: 1200, startAt: 0, easing: 'easeInOut' },
            { id: 's2-a2', type: 'move', subject: 'p4', to: { x: 64, y: 63 }, duration: 900, startAt: 300, easing: 'easeInOut' },
          ],
        },
        {
          id: 's3',
          description:
            'Nuovo passaggio filtrante verso la coppia rossa che collega subito il lato destro con quello sinistro.',
          duration: 2300,
          actions: [
            { id: 's3-a1', type: 'pass', subject: 'ball', target: 'p4', duration: 750, startAt: 0, easing: 'easeOut' },
            { id: 's3-a2', type: 'run', subject: 'p2', to: { x: 40, y: 44 }, duration: 1150, startAt: 450, easing: 'easeInOut' },
          ],
        },
        {
          id: 's4',
          description:
            'Trasmissione tesa verso p3 per completare il circuito e ripartire attraverso la porticina sinistra.',
          duration: 2000,
          actions: [
            { id: 's4-a1', type: 'pass', subject: 'ball', target: 'p3', duration: 850, startAt: 0, easing: 'easeOut' },
          ],
        },
      ],
    },
  },
  {
    id: 'onside-crossing-shooting',
    title: 'Cross dalla fascia e attacco dell area',
    category: 'finalizzazione',
    tags: [
      'cross',
      'crossing',
      'fascia',
      'ala',
      'tiro',
      'finalizzazione',
      'shooting',
      'area',
      'attacco',
      'sovrapposizione',
      'secondo palo',
    ],
    sourceInspiration: '@onside-training: Crossing and shooting drill!',
    drill: {
      id: 'onside-crossing-shooting',
      name: 'Apertura, cross dalla fascia e tiro',
      description:
        'Il centrocampista apre sull esterno destro che guadagna il fondo e crossa in area mentre punta centrale ed esterno opposto incrociano sul primo e secondo palo.',
      category: 'finalizzazione',
      ageGroup: 'U16',
      pitch: { shape: 'half-pitch', width: 65, height: 50 },
      cycles: 2,
      objects: [
        { id: 'g1', kind: 'goal', x: 50, y: 10, width: 22, height: 4 },
        { id: 'gk', kind: 'player', team: 'yellow', label: 'GK', x: 50, y: 16 },
        { id: 'c1', kind: 'cone', x: 84, y: 36 },
        { id: 'c2', kind: 'cone', x: 50, y: 66 },
        { id: 'cc', kind: 'player', team: 'blue', label: '8', x: 42, y: 66, hasBall: true },
        { id: 'ad', kind: 'player', team: 'blue', label: '7', x: 78, y: 50 },
        { id: 'att', kind: 'player', team: 'blue', label: '9', x: 52, y: 42 },
        { id: 'as', kind: 'player', team: 'blue', label: '11', x: 24, y: 44 },
        { id: 'dc', kind: 'player', team: 'red', label: '4', x: 52, y: 28 },
        { id: 'ball', kind: 'ball', x: 42, y: 66 },
      ],
      sequence: [
        {
          id: 's1',
          description:
            'Il centrocampista cambia gioco in verticale sulla corsa dell esterno destro superando il cono di riferimento.',
          duration: 2400,
          actions: [
            { id: 's1-a1', type: 'pass', subject: 'ball', target: 'ad', duration: 950, startAt: 0, easing: 'easeOut' },
            { id: 's1-a2', type: 'run', subject: 'att', to: { x: 58, y: 28 }, duration: 1200, startAt: 350, easing: 'easeInOut' },
            { id: 's1-a3', type: 'run', subject: 'as', to: { x: 38, y: 26 }, duration: 1300, startAt: 450, easing: 'easeInOut' },
          ],
        },
        {
          id: 's2',
          description:
            'L esterno destro attacca il fondo in conduzione mentre il difensore centrale segue il movimento del numero 9 sul primo palo.',
          duration: 2400,
          actions: [
            { id: 's2-a1', type: 'dribble', subject: 'ad', to: { x: 86, y: 22 }, duration: 1400, startAt: 0, easing: 'easeInOut' },
            { id: 's2-a2', type: 'move', subject: 'dc', to: { x: 58, y: 22 }, duration: 1100, startAt: 400, easing: 'easeInOut' },
            { id: 's2-a3', type: 'run', subject: 'cc', to: { x: 50, y: 42 }, duration: 1300, startAt: 500, easing: 'easeInOut' },
          ],
        },
        {
          id: 's3',
          description:
            'Cross teso sul secondo palo alle spalle del difensore verso l inserimento dell esterno sinistro.',
          duration: 2100,
          actions: [
            { id: 's3-a1', type: 'pass', subject: 'ball', target: 'as', duration: 950, startAt: 0, easing: 'easeOut' },
            { id: 's3-a2', type: 'move', subject: 'gk', to: { x: 44, y: 16 }, duration: 800, startAt: 300, easing: 'easeInOut' },
          ],
        },
        {
          id: 's4',
          description:
            'Conclusione al volo di prima intenzione verso l angolo lontano.',
          duration: 1800,
          actions: [
            { id: 's4-a1', type: 'shoot', subject: 'ball', to: { x: 55, y: 11 }, duration: 650, startAt: 100, easing: 'easeOut' },
          ],
        },
      ],
    },
  },
  {
    id: 'onside-buildup-lines',
    title: 'Costruzione dal basso con terzo uomo',
    category: 'costruzione',
    tags: [
      'costruzione',
      'building out',
      'uscita',
      'dal basso',
      'pressing',
      'terzo uomo',
      'linee',
      'portiere',
      'centrale',
    ],
    sourceInspiration: '@onside-training: Building out / Play through the lines',
    drill: {
      id: 'onside-buildup-lines',
      name: 'Costruzione dal basso superando il pressing',
      description:
        'Il portiere e i due difensori centrali costruiscono contro la prima linea rossa di pressing cercando il terzino o il centrocampista tra le linee per avanzare nella zona meta.',
      category: 'costruzione',
      ageGroup: 'Senior',
      pitch: { shape: 'half-pitch', width: 65, height: 50 },
      cycles: 2,
      objects: [
        { id: 'g1', kind: 'goal', x: 50, y: 90, width: 22, height: 4 },
        { id: 'c1', kind: 'cone', x: 18, y: 24 },
        { id: 'c2', kind: 'cone', x: 82, y: 24 },
        { id: 'z1', kind: 'zone', x: 50, y: 24, width: 72, height: 18 },
        { id: 'gk', kind: 'player', team: 'yellow', label: 'GK', x: 50, y: 82, hasBall: true },
        { id: 'dc1', kind: 'player', team: 'blue', label: '4', x: 30, y: 74 },
        { id: 'dc2', kind: 'player', team: 'blue', label: '5', x: 70, y: 74 },
        { id: 'td', kind: 'player', team: 'blue', label: '2', x: 84, y: 50 },
        { id: 'cc', kind: 'player', team: 'blue', label: '6', x: 50, y: 48 },
        { id: 'r1', kind: 'player', team: 'red', label: '9', x: 42, y: 60 },
        { id: 'r2', kind: 'player', team: 'red', label: '10', x: 60, y: 58 },
        { id: 'r3', kind: 'player', team: 'red', label: '11', x: 76, y: 44 },
        { id: 'ball', kind: 'ball', x: 50, y: 82 },
      ],
      sequence: [
        {
          id: 's1',
          description:
            'Il portiere invita la pressione e apre sul centrale destro mentre il mediano si abbassa per attirare r1.',
          duration: 2400,
          actions: [
            { id: 's1-a1', type: 'pass', subject: 'ball', target: 'dc2', duration: 850, startAt: 0, easing: 'easeOut' },
            { id: 's1-a2', type: 'run', subject: 'r2', to: { x: 66, y: 66 }, duration: 1100, startAt: 300, easing: 'easeInOut' },
            { id: 's1-a3', type: 'move', subject: 'cc', to: { x: 46, y: 52 }, duration: 950, startAt: 350, easing: 'easeInOut' },
          ],
        },
        {
          id: 's2',
          description:
            'Palla verticale sul terzino largo che trova lo scarico interno per eludere il pressing laterale.',
          duration: 2400,
          actions: [
            { id: 's2-a1', type: 'pass', subject: 'ball', target: 'td', duration: 850, startAt: 0, easing: 'easeOut' },
            { id: 's2-a2', type: 'run', subject: 'r3', to: { x: 82, y: 46 }, duration: 950, startAt: 300, easing: 'easeInOut' },
            { id: 's2-a3', type: 'run', subject: 'cc', to: { x: 56, y: 38 }, duration: 1150, startAt: 400, easing: 'easeInOut' },
          ],
        },
        {
          id: 's3',
          description:
            'Scarico rapido al centrocampista centrale ormai fronte alla porta avversaria tra le linee.',
          duration: 2200,
          actions: [
            { id: 's3-a1', type: 'pass', subject: 'ball', target: 'cc', duration: 800, startAt: 0, easing: 'easeOut' },
            { id: 's3-a2', type: 'move', subject: 'dc1', to: { x: 32, y: 58 }, duration: 1050, startAt: 400, easing: 'easeInOut' },
          ],
        },
        {
          id: 's4',
          description:
            'Conduzione progressiva dentro la zona target superando completamente la prima linea di pressione.',
          duration: 2200,
          actions: [
            { id: 's4-a1', type: 'dribble', subject: 'cc', to: { x: 54, y: 22 }, duration: 1200, startAt: 0, easing: 'easeInOut' },
          ],
        },
      ],
    },
  },
  {
    id: 'onside-1v1-warmup-finish',
    title: 'Attivazione con scarico e duello 1v1 verso la porta',
    category: 'finalizzazione',
    tags: [
      '1v1',
      'duello',
      'finalizzazione',
      'riscaldamento',
      'warm-up',
      'sponda',
      'dribbling',
      'tiro',
      'attaccante',
      'difensore',
    ],
    sourceInspiration: '@onside-training: One warm-up, 3 ways to finish (1v1)',
    drill: {
      id: 'onside-1v1-warmup-finish',
      name: 'Combinazione e 1v1 finale in porta',
      description:
        'Un server trasmette all attaccante spalle alla porta che scarica e attacca in 1v1 il difensore centrale uscito dal cono laterale per concludere verso il portiere.',
      category: 'finalizzazione',
      ageGroup: 'U14',
      pitch: { shape: 'half-pitch', width: 35, height: 30 },
      cycles: 3,
      objects: [
        { id: 'g1', kind: 'goal', x: 50, y: 10, width: 22, height: 4 },
        { id: 'gk', kind: 'player', team: 'yellow', label: 'GK', x: 50, y: 16 },
        { id: 'c1', kind: 'cone', x: 24, y: 40 },
        { id: 'c2', kind: 'cone', x: 50, y: 82 },
        { id: 'srv', kind: 'player', team: 'blue', label: '8', x: 42, y: 78, hasBall: true },
        { id: 'att', kind: 'player', team: 'blue', label: '9', x: 50, y: 56 },
        { id: 'def', kind: 'player', team: 'red', label: '4', x: 32, y: 38 },
        { id: 'ball', kind: 'ball', x: 42, y: 78 },
      ],
      sequence: [
        {
          id: 's1',
          description:
            'Trasmissione tesa sull attaccante che si stacca verso il pallone attirando l uscita del difensore.',
          duration: 2100,
          actions: [
            { id: 's1-a1', type: 'pass', subject: 'ball', target: 'att', duration: 750, startAt: 0, easing: 'easeOut' },
            { id: 's1-a2', type: 'run', subject: 'def', to: { x: 46, y: 42 }, duration: 1000, startAt: 350, easing: 'easeInOut' },
          ],
        },
        {
          id: 's2',
          description:
            'Sponda di prima sul server e movimento in apertura dell attaccante per isolare il duello.',
          duration: 2200,
          actions: [
            { id: 's2-a1', type: 'pass', subject: 'ball', target: 'srv', duration: 700, startAt: 0, easing: 'easeOut' },
            { id: 's2-a2', type: 'run', subject: 'att', to: { x: 64, y: 44 }, duration: 1100, startAt: 350, easing: 'easeInOut' },
          ],
        },
        {
          id: 's3',
          description:
            'Imbucata sul piede forte e puntamento 1v1 a velocita verso l area di rigore.',
          duration: 2400,
          actions: [
            { id: 's3-a1', type: 'pass', subject: 'ball', target: 'att', duration: 700, startAt: 0, easing: 'easeOut' },
            { id: 's3-a2', type: 'dribble', subject: 'att', to: { x: 56, y: 28 }, duration: 1200, startAt: 750, easing: 'easeInOut' },
            { id: 's3-a3', type: 'run', subject: 'def', to: { x: 50, y: 30 }, duration: 1150, startAt: 650, easing: 'easeInOut' },
          ],
        },
        {
          id: 's4',
          description:
            'Finta di corpo e conclusione rapida in diagonale battendo il portiere.',
          duration: 1800,
          actions: [
            { id: 's4-a1', type: 'shoot', subject: 'ball', to: { x: 45, y: 11 }, duration: 650, startAt: 100, easing: 'easeOut' },
          ],
        },
      ],
    },
  },
];

function normalizeTokens(text: string): string[] {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .split(/[^a-z0-9+]+/)
    .filter((token) => token.length >= 2);
}

/**
 * Seleziona dal database gli esercizi di riferimento piu' affini al prompt
 * dell'allenatore per migliorare disposizione spaziale e coreografia animata.
 */
export function selectRelevantDrillExamples(
  prompt: string,
  maxExamples = 2,
): DrillFewShotEntry[] {
  if (maxExamples <= 0) return [];
  const normalizedPrompt = prompt
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
  const tokens = normalizeTokens(prompt);

  if (tokens.length === 0) {
    return [ONSIDE_DRILL_DATASET[0], ONSIDE_DRILL_DATASET[2]].slice(0, maxExamples);
  }

  const scored = ONSIDE_DRILL_DATASET.map((entry, idx) => {
    let score = 0;
    const catNorm = entry.category
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '');
    const titleTokens = new Set(normalizeTokens(`${entry.title} ${entry.drill.description}`));

    for (const tag of entry.tags) {
      const tagNorm = tag
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '');
      if (tokens.includes(tagNorm)) {
        score += 4;
      } else if (tagNorm.length >= 3 && normalizedPrompt.includes(tagNorm)) {
        score += 2;
      }
    }

    if (tokens.includes(catNorm)) {
      score += 3;
    }

    for (const t of tokens) {
      if (titleTokens.has(t)) score += 1;
    }

    return { entry, score, idx };
  }).sort((a, b) => b.score - a.score || a.idx - b.idx);

  if (scored[0].score === 0) {
    return [ONSIDE_DRILL_DATASET[0], ONSIDE_DRILL_DATASET[2]].slice(0, maxExamples);
  }

  return scored.slice(0, maxExamples).map((s) => s.entry);
}

/**
 * Serializza gli esempi scelti in forma compatta per il prompt Gemini.
 */
export function formatFewShotExamplesForPrompt(
  examples: DrillFewShotEntry[],
): string {
  if (examples.length === 0) return '';
  const blocks = examples.map(
    (ex, i) =>
      `ESEMPIO ${i + 1} (${ex.sourceInspiration}):\n${JSON.stringify(ex.drill)}`,
  );
  return [
    'ESEMPI DI RIFERIMENTO GOLD-STANDARD (stile Onside Training - imita la pulizia spaziale, la delimitazione con coni/porticine e la sincronizzazione degli step, SENZA copiare l esercizio ma adattando tutto alla richiesta dell allenatore):',
    ...blocks,
  ].join('\n\n');
}
