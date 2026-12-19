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
      objectives:
        'Trasmissione, Controllo orientato, Smarcamento, Creazione linee di passaggio, Intercetto, Transizione negativa',
      description: `ORGANIZZAZIONE
Creare un quadrato di gioco di 12x12 metri con quattro coni agli angoli. Posizionare quattro giocatori blu lungo il perimetro esterno e due difendenti rossi all'interno. Palla iniziale al giocatore blu sul lato alto.

SVOLGIMENTO
- Al via dell'allenatore, i quattro blu mantengono il possesso della palla cercando di eludere la pressione dei due rossi interni
- Il portatore di palla trasmette lungo il perimetro oppure trova la linea diagonale aperta
- I giocatori senza palla modificano costantemente la posizione sul lato per garantire due appoggi liberi
- Quando i difendenti intercettano o fanno uscire il pallone, avviene il cambio di ruolo con il possessore che ha commesso l'errore

REGOLE
- Tocchi liberi in prima fase, poi massimo due tocchi
- Ogni 8 passaggi consecutivi la coppia in possesso conquista un punto
- Cambio immediato del difendente al recupero della palla

TEMI PER L'ALLENATORE
- Curare l'orientamento del corpo del ricevente per vedere sia la palla sia il compagno successivo
- Verificare lo scaglionamento continuo dei blu esterni evitando linee piatte
- Incitare i due rossi a chiudere le linee di passaggio interne prima di uscire sul portatore
- Sollecitare una reazione immediata alla transizione negativa in caso di palla persa`,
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
      objectives:
        'Mantenimento del possesso, Gioco posizionale, Terzo uomo, Cambio gioco, Orientamento del corpo, Transizioni',
      description: `ORGANIZZAZIONE
Creare un rettangolo di gioco di 22x16 metri con quattro coni agli angoli. Suddividere i giocatori in due squadre da tre elementi (blu contro rossi) più tre jolly gialli: due collocati sui lati corti come sponde esterne e uno all'interno del campo. Palla iniziale al jolly giallo sinistro.

SVOLGIMENTO
- Al segnale dell'allenatore, la squadra blu si associa ai tre jolly gialli per creare superiorità numerica 6 contro 3
- Il gioco si sviluppa da un lato corto all'altro cercando di attivare il jolly centrale come terzo uomo
- I tre rossi lavorano in blocco per chiudere il corridoio centrale e indirizzare la manovra verso l'esterno
- A palla recuperata i ruoli si invertono immediatamente e i rossi diventano la squadra in possesso

REGOLE
- Massimo due tocchi per i jolly esterni, liberi o due tocchi per i giocatori interni
- Si conquista un punto collegando le due sponde corte opposte passando almeno una volta dal centro
- Rotazione dei jolly al termine di ogni serie

TEMI PER L'ALLENATORE
- Curare la postura aperta del jolly centrale per leggere le intenzioni del portatore prima di ricevere
- Incitare i blu a creare triangoli di possesso e non affollare la stessa zona
- Verificare i tempi di smarcamento preventivo sul lato opposto alla palla
- Richiedere riaggressione immediata sul portatore al momento della transizione negativa`,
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
      objectives:
        'Smarcamento, Duelli 2 contro 2, Sovrapposizione, Transizione offensiva, Difesa della porta, Finalizzazione',
      description: `ORGANIZZAZIONE
Creare un rettangolo di gioco di 20x15 metri delimitato da quattro coni agli angoli. Collocare due mini-porte su ciascuna linea di fondo. Disporre due giocatori blu contro due rossi all'interno dello spazio di gioco; palla iniziale al blu numero 7.

SVOLGIMENTO
- Al via dell'allenatore, la coppia blu attacca le due mini-porte avversarie puntando a isolare il lato debole
- Il portatore conduce per fissare il primo difendente mentre il compagno attacca la corsia esterna
- Sulla pressione laterale si ricerca lo scarico diagonale o il taglio senza palla per liberare la porta opposta
- In caso di recupero rosso, transizione rapida verso le due mini-porte difese dai blu

REGOLE
- Tocchi liberi con obbligo di concludere entro 10 secondi dal recupero palla
- Il gol vale doppio se preceduto da un passaggio diagonale o da un uno-due
- Inversione di possesso immediata ogni volta che la palla esce

TEMI PER L'ALLENATORE
- Curare la guida palla a testa alta per riconoscere quale mini-porta rimane scoperta
- Verificare il timing del taglio alle spalle del difendente quando la palla è sul lato esterno
- Incitare i difendenti a scaglionarsi per proteggere contemporaneamente entrambe le porte
- Richiedere reazione immediata alla perdita della palla per chiudere subito la conclusione`,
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
      objectives:
        'Trasmissione, Controllo orientato, Gioco a muro, Terzo uomo, Smarcamento, Tiro in porta',
      description: `ORGANIZZAZIONE
Utilizzare metà campo davanti all'area di rigore posizionando una porta con il portiere e tre coni a formare un triangolo di gioco. Collocare tre giocatori blu sulle rispettive stazioni (vertice basso e due mezzeali/attaccanti laterali). Palla iniziale al vertice basso.

SVOLGIMENTO
- Al via dell'allenatore, il giocatore 6 trasmette sulla stazione sinistra e accompagna l'azione in sostegno
- Sulla ricezione orientata parte lo sviluppo in diagonale verso la stazione destra con taglio centrale di p2
- Il ricevente destro gioca una palla filtrante nello spazio per l'inserimento frontale al limite dell'area
- Il tiratore finalizza di prima intenzione o dopo un solo controllo sul secondo palo

REGOLE
- Massimo due tocchi sulle stazioni di trasmissione e scarico
- Rotazione progressiva delle posizioni al termine di ogni conclusione (gioco e seguo)
- Ripresa immediata dal vertice basso quando il pallone esce

TEMI PER L'ALLENATORE
- Curare la qualità e la velocità del passaggio sul piede forte del compagno
- Verificare che il controllo orientato indirizzi già il corpo verso la giocata successiva
- Sollecitare il timing dell'inserimento senza palla per evitare di arrivare in anticipo
- Richiedere precisione e caviglia rigida nel punto d'impatto al momento della conclusione`,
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
      objectives:
        'Trasmissione rasoterra, Ricezione, Controllo orientato, Conduzione palla, Visione periferica, Mobilita',
      description: `ORGANIZZAZIONE
Allestire un'area rettangolare di 24x18 metri posizionando tre porticine formate ciascuna da una coppia di coni. Formare coppie di giocatori (blu e rossi in figura) con un pallone per sequenza. Palla iniziale al giocatore blu numero 1 davanti alla porticina centrale.

SVOLGIMENTO
- Al via dell'allenatore, il giocatore 1 trasmette d'interno piede attraverso la porticina centrale verso il compagno
- Il ricevente effettua un controllo orientato verso l'esterno e conduce in rapidità verso il settore destro
- Dalla nuova linea di trasmissione parte un passaggio filtrante verso la coppia rossa collocata sulla porticina laterale
- I rossi collegano subito la porticina opposta per dare continuità al circuito tecnico

REGOLE
- Il passaggio assegna un punto solo se attraversa integralmente la porticina senza toccare i coni
- Non è consentito attraversare due volte consecutive la stessa porticina
- Tempo minimo tra controllo e passaggio successivo

TEMI PER L'ALLENATORE
- Curare la precisione e la forza calibrata del passaggio rasoterra
- Incitare i giocatori a guardare prima di ricevere per individuare la porticina libera
- Verificare la qualità della conduzione alternando interno ed esterno piede
- Sollecitare la mobilità continua senza palla dopo ogni trasmissione`,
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
      objectives:
        'Cambio gioco, Ampiezza, Traversone, Tempi di inserimento, Finalizzazione, Tiro al volo',
      description: `ORGANIZZAZIONE
Utilizzare una metà campo di 65x50 metri con una porta grande difesa dal portiere. Posizionare due coni di riferimento sulla linea centrale e lungo la corsia destra. Schierare quattro attaccanti blu (centrocampista, esterno destro, punta ed esterno sinistro) contro un difensore centrale rosso. Palla iniziale al centrocampista blu.

SVOLGIMENTO
- Al segnale dell'allenatore, il centrocampista trasmette sulla corsia esterna per l'esterno destro che supera il cono di riferimento
- L'esterno destro attacca il fondo in conduzione mentre la punta incrocia sul primo palo per attirare il difensore
- L'esterno opposto attacca il secondo palo con tempo d'inserimento coordinato e il centrocampista segue a rimorchio
- Dal fondo parte un traversone teso per la conclusione al volo o di prima intenzione in area

REGOLE
- Cross da effettuare preferibilmente al primo tocco utile superato il cono laterale
- Il difensore centrale può intercettare o contrastare attivamente la prima traiettoria
- Rotazione tra esterni, punta e centrocampista al termine della serie

TEMI PER L'ALLENATORE
- Curare la precisione della palla aperta in fascia per consentire la corsa senza rallentare
- Verificare i movimenti d'incrocio in area per liberare lo spazio sul secondo palo
- Incitare l'esterno a calciare il traversone con visione periferica sui tempi dei compagni
- Curare coordinazione e punto d'impatto nella conclusione al volo`,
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
      objectives:
        'Costruzione dal basso, Uscita dal pressing, Ampiezza, Terzo uomo, Smarcamento tra le linee, Transizione',
      description: `ORGANIZZAZIONE
Preparare metà campo di 65x50 metri con una porta grande sul lato basso e una zona meta larga sul lato opposto delimitata da due coni. Schierare portiere, due difensori centrali, terzino destro e centrocampista blu contro tre attaccanti rossi in prima pressione. Palla iniziale al portiere.

SVOLGIMENTO
- Al via dell'allenatore, il portiere invita il pressing e trasmette al centrale destro aperto in ampiezza
- Sulla pressione rossa, il difensore serve il terzino largo mentre il centrocampista si smarca alle spalle della prima linea
- Il terzino effettua uno scarico interno sul centrocampista ormai orientato fronte alla porta avversaria
- Il ricevente attacca in conduzione la zona meta superando integralmente la linea di pressione

REGOLE
- Tocchi liberi per la squadra in costruzione in prima fase, poi massimo tre tocchi
- I blu ottengono un punto entrando con palla controllata nella zona meta
- Se i rossi recuperano palla hanno 6 secondi per concludere nella porta grande

TEMI PER L'ALLENATORE
- Curare la postura dei centrali aperta verso l'ampiezza per non farsi chiudere su un lato
- Verificare la mobilità del play nel liberare la linea di passaggio al momento dello scarico
- Incitare la squadra a non buttare via la palla riconoscendo l'uomo libero con il terzo uomo
- Richiedere pressione coordinata ai rossi sulle linee di passaggio interne`,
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
      objectives:
        'Sponda, Smarcamento preventivo, Controllo orientato, Duello 1 contro 1, Finta, Finalizzazione',
      description: `ORGANIZZAZIONE
Allestire una porzione di metà campo di 35x30 metri con una porta grande difesa dal portiere e due coni di partenza. Posizionare il server blu sul vertice basso, l'attaccante blu spalle alla porta e il difensore rosso sul cono laterale sinistro. Palla iniziale al server.

SVOLGIMENTO
- Al via dell'allenatore, il server trasmette teso sull'attaccante che effettua un contromovimento corto verso la palla
- Sull'uscita del difensore rosso, l'attaccante esegue uno scarico di prima e apre sul lato esterno per isolare il duello
- Il server imbuca nello spazio sul piede forte dell'attaccante che punta in conduzione 1 contro 1 verso l'area
- L'azione termina con finta e tiro in diagonale per battere il portiere

REGOLE
- Il difensore può attivarsi solo sul primo passaggio diretto all'attaccante
- L'attaccante dispone di al massimo 6 secondi per concludere dopo il controllo finale
- Alternare il cono di uscita del difensore e il lato di imbucata a ogni ripetizione

TEMI PER L'ALLENATORE
- Curare il contromovimento dell'attaccante per creare spazio luce davanti al marcatore
- Verificare precisione e tempi dello scarico a muro sul server
- Incitare l'attaccante a puntare con decisione il difensore variando ritmo di conduzione
- Sollecitare determinazione e precisione nella scelta finale sul palo lontano`,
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
