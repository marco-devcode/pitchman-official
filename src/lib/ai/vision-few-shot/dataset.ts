import type { Drill } from '@/lib/drill';
import {
  FINISH_1V1_IMAGE,
  RONDO_4V2_IMAGE,
  RONDO_6V2_IMAGE,
  SMALL_GOALS_2V2_IMAGE,
} from './crops-data';

export interface VisionFewShotExample {
  id: string;
  label: string;
  imageDataUrl: string;
  notes?: string;
  drill: Drill;
}

/**
 * Esempi multimodali gold-standard ricavati dai disegni a mano dell'allenatore
 * (con legenda confermata: O nero = squadra 1 / blu, O rosso = squadra 2 / rossa,
 * triangolo = cono, puntino pieno = pallone, cerchio in porta/davanti a porta = GK,
 * gruppi di cerchi ai lati = giocatori in attesa visibili fuori dal campo).
 */
export const VISION_FEW_SHOT_EXAMPLES: VisionFewShotExample[] = [
  {
    id: 'vision-rondo-6v2',
    label: 'Rondo 6v2 circolare con coni alternati e puntino pallone su b4',
    imageDataUrl: RONDO_6V2_IMAGE,
    drill: {
      id: 'vision-rondo-6v2',
      name: 'Rondo 6v2 circolare',
      objectives:
        'Trasmissione, Controllo orientato, Smarcamento, Creazione linee di passaggio, Intercetto, Transizione negativa',
      description: `ORGANIZZAZIONE
Creare un perimetro circolare di circa 16x16 metri alternando sei coni ai sei giocatori blu. Posizionare due difendenti rossi all'interno del cerchio. Palla iniziale al giocatore blu in basso a destra (individuato dal puntino nero nel disegno).

SVOLGIMENTO
- Al via dell'allenatore, i sei blu mantengono il possesso cercando di muovere rapidamente la coppia rossa
- Il portatore trasmette rasoterra aprendo la linea di passaggio verso il lato meno congestionato
- I giocatori esterni si aggiustano continuamente tra i coni per offrire due appoggi puliti
- Quando i rossi intercettano o la palla esce, avviene il cambio di ruolo con chi ha perso il possesso

REGOLE
- Tocchi liberi o massimo due tocchi per alzare la velocità di esecuzione
- Ogni 10 passaggi consecutivi si conquista un punto
- Cambio immediato del difendente al recupero del pallone

TEMI PER L'ALLENATORE
- Curare la postura aperta e il controllo orientato dei giocatori esterni
- Verificare la qualità del sostegno senza creare linee di passaggio piatte
- Incitare i due rossi a lavorare in coppia chiudendo lo spazio centrale
- Sollecitare reazione immediata alla transizione negativa`,
      category: 'possesso',
      ageGroup: 'U14',
      pitch: { shape: 'rectangle', width: 16, height: 16 },
      cycles: 3,
      objects: [
        { id: 'c1', kind: 'cone', x: 34, y: 24 },
        { id: 'c2', kind: 'cone', x: 66, y: 24 },
        { id: 'c3', kind: 'cone', x: 80, y: 50 },
        { id: 'c4', kind: 'cone', x: 66, y: 76 },
        { id: 'c5', kind: 'cone', x: 34, y: 76 },
        { id: 'c6', kind: 'cone', x: 20, y: 50 },
        { id: 'b1', kind: 'player', team: 'blue', label: '1', x: 50, y: 18 },
        { id: 'b2', kind: 'player', team: 'blue', label: '2', x: 76, y: 36 },
        { id: 'b3', kind: 'player', team: 'blue', label: '3', x: 76, y: 64, hasBall: true },
        { id: 'b4', kind: 'player', team: 'blue', label: '4', x: 50, y: 82 },
        { id: 'b5', kind: 'player', team: 'blue', label: '5', x: 24, y: 64 },
        { id: 'b6', kind: 'player', team: 'blue', label: '6', x: 24, y: 36 },
        { id: 'r1', kind: 'player', team: 'red', label: '7', x: 46, y: 44 },
        { id: 'r2', kind: 'player', team: 'red', label: '8', x: 54, y: 56 },
        { id: 'ball', kind: 'ball', x: 76, y: 64 },
      ],
      sequence: [
        {
          id: 's1',
          description:
            'Il blu 3 apre rapido sul vertice basso mentre il pressore rosso scala sulla linea di passaggio.',
          duration: 2200,
          actions: [
            { id: 's1-a1', type: 'pass', subject: 'ball', target: 'b4', duration: 750, startAt: 0, easing: 'easeOut' },
            { id: 's1-a2', type: 'run', subject: 'r2', to: { x: 56, y: 66 }, duration: 1000, startAt: 250, easing: 'easeInOut' },
          ],
        },
        {
          id: 's2',
          description:
            'Circolazione verso il lato sinistro per attirare la pressione fuori dal centro.',
          duration: 2200,
          actions: [
            { id: 's2-a1', type: 'pass', subject: 'ball', target: 'b5', duration: 800, startAt: 0, easing: 'easeOut' },
            { id: 's2-a2', type: 'move', subject: 'r1', to: { x: 38, y: 54 }, duration: 1050, startAt: 300, easing: 'easeInOut' },
          ],
        },
        {
          id: 's3',
          description:
            'Scarico in alto sul giocatore 6 che consolida il giro palla lontano dai difendenti.',
          duration: 2100,
          actions: [
            { id: 's3-a1', type: 'pass', subject: 'ball', target: 'b6', duration: 750, startAt: 0, easing: 'easeOut' },
            { id: 's3-a2', type: 'move', subject: 'b1', to: { x: 44, y: 18 }, duration: 950, startAt: 350, easing: 'easeInOut' },
          ],
        },
      ],
    },
  },
  {
    id: 'vision-rondo-4v2',
    label: 'Rondo 4v2 quadrato con puntino pallone sul giocatore in alto a destra',
    imageDataUrl: RONDO_4V2_IMAGE,
    drill: {
      id: 'vision-rondo-4v2',
      name: 'Rondo 4v2 nel quadrato',
      objectives:
        'Trasmissione, Controllo orientato, Smarcamento, Linee di passaggio, Intercetto, Reazione alla perdita palla',
      description: `ORGANIZZAZIONE
Creare un quadrato di gioco di 12x12 metri delimitato da quattro coni agli angoli. Disporre quattro giocatori blu accanto ai coni esterni e due difendenti rossi all'interno. Palla iniziale al giocatore blu in alto a destra (puntino nero nel disegno).

SVOLGIMENTO
- Al segnale dell'allenatore, i quattro blu mantengono il possesso lungo il perimetro del quadrato
- Il portatore trasmette sul lato libero o in diagonale per eludere la pressione centrale
- I compagni senza palla si spostano lungo il lato per garantire angoli di passaggio puliti
- A recupero avvenuto o palla uscita, chi ha perso il possesso entra come difendente

REGOLE
- Massimo due tocchi per favorire velocità di scelta e trasmissione
- Cambio del difendente ogni volta che un rosso intercetta il pallone
- Passaggi consentiti solo rasoterra

TEMI PER L'ALLENATORE
- Curare l'orientamento del corpo prima della ricezione per guardare l'appoggio successivo
- Incitare a muoversi subito dopo il passaggio mantenendo ampiezza accanto ai coni
- Verificare la collaborazione difensiva nella chiusura della linea interna`,
      category: 'possesso',
      ageGroup: 'U14',
      pitch: { shape: 'rectangle', width: 12, height: 12 },
      cycles: 3,
      objects: [
        { id: 'c1', kind: 'cone', x: 30, y: 30 },
        { id: 'c2', kind: 'cone', x: 70, y: 30 },
        { id: 'c3', kind: 'cone', x: 70, y: 70 },
        { id: 'c4', kind: 'cone', x: 30, y: 70 },
        { id: 'b1', kind: 'player', team: 'blue', label: '1', x: 22, y: 30 },
        { id: 'b2', kind: 'player', team: 'blue', label: '2', x: 78, y: 30, hasBall: true },
        { id: 'b3', kind: 'player', team: 'blue', label: '3', x: 78, y: 70 },
        { id: 'b4', kind: 'player', team: 'blue', label: '4', x: 22, y: 70 },
        { id: 'r1', kind: 'player', team: 'red', label: '5', x: 44, y: 44 },
        { id: 'r2', kind: 'player', team: 'red', label: '6', x: 56, y: 56 },
        { id: 'ball', kind: 'ball', x: 78, y: 30 },
      ],
      sequence: [
        {
          id: 's1',
          description:
            'Il blu in alto a destra trasmette sul lato alto sinistro mentre r1 scala per chiudere la diagonale.',
          duration: 2200,
          actions: [
            { id: 's1-a1', type: 'pass', subject: 'ball', target: 'b1', duration: 800, startAt: 0, easing: 'easeOut' },
            { id: 's1-a2', type: 'run', subject: 'r1', to: { x: 38, y: 38 }, duration: 1000, startAt: 250, easing: 'easeInOut' },
          ],
        },
        {
          id: 's2',
          description:
            'Palla verticale sul vertice basso sinistro per battere la prima linea di pressione.',
          duration: 2200,
          actions: [
            { id: 's2-a1', type: 'pass', subject: 'ball', target: 'b4', duration: 800, startAt: 0, easing: 'easeOut' },
            { id: 's2-a2', type: 'move', subject: 'r2', to: { x: 46, y: 60 }, duration: 1050, startAt: 300, easing: 'easeInOut' },
          ],
        },
        {
          id: 's3',
          description:
            'Chiusura del giro verso destra mantenendo ampiezza accanto ai coni.',
          duration: 2100,
          actions: [
            { id: 's3-a1', type: 'pass', subject: 'ball', target: 'b3', duration: 800, startAt: 0, easing: 'easeOut' },
            { id: 's3-a2', type: 'move', subject: 'r1', to: { x: 54, y: 50 }, duration: 950, startAt: 300, easing: 'easeInOut' },
          ],
        },
      ],
    },
  },
  {
    id: 'vision-onside-2v2-small-goals',
    label: '2v2 su mini-porte (1 per lato) con 4 giocatori in attesa per squadra fuori dal campo',
    imageDataUrl: SMALL_GOALS_2V2_IMAGE,
    drill: {
      id: 'vision-onside-2v2-small-goals',
      name: '2v2 su mini-porte con file in attesa',
      objectives:
        'Duello 2 contro 2, Smarcamento, Transizione offensiva e difensiva, Conduzione, Finalizzazione',
      description: `ORGANIZZAZIONE
Creare un campo di 20x15 metri con una mini-porta su ciascuna linea di fondo. Schierare una coppia blu contro una coppia rossa all'interno dello spazio attivo, lasciando visibili fuori dal campo le due file in attesa: quattro rossi in alto a sinistra e quattro blu in basso a destra. Palla iniziale al blu numero 9.

SVOLGIMENTO
- Al via dell'allenatore, i due blu attaccano la mini-porta opposta sfruttando conduzione e combinazione rapida
- Il portatore punta il primo difensore per liberare la linea di passaggio verso il compagno smarcato
- I due rossi difendono in collaborazione cercando di ripartire subito in transizione dopo il recupero
- Le coppie esterne restano pronte fuori dal campo per dare il cambio al termine di ogni azione

REGOLE
- Tocchi liberi con conclusione rapida una volta creata la linea di tiro
- Ripresa immediata dal lato opposto al termine del duello o se la palla esce
- Rotazione continua tra le coppie attive e i gruppi in attesa

TEMI PER L'ALLENATORE
- Curare la conduzione a testa alta per leggere subito lo spazio libero davanti alla mini-porta
- Verificare la distanza di collaborazione tra i due compagni sia in fase offensiva sia difensiva
- Incitare la massima intensità nelle transizioni subito dopo il recupero o la perdita del pallone`,
      category: 'transizione',
      ageGroup: 'U12',
      pitch: { shape: 'rectangle', width: 20, height: 15 },
      cycles: 2,
      objects: [
        { id: 'g1', kind: 'goal', x: 50, y: 12, width: 14, height: 4 },
        { id: 'g2', kind: 'goal', x: 50, y: 88, width: 14, height: 4 },
        { id: 'rw1', kind: 'player', team: 'red', label: 'A', x: 14, y: 10 },
        { id: 'rw2', kind: 'player', team: 'red', label: 'B', x: 24, y: 10 },
        { id: 'rw3', kind: 'player', team: 'red', label: 'C', x: 14, y: 20 },
        { id: 'rw4', kind: 'player', team: 'red', label: 'D', x: 24, y: 20 },
        { id: 'bw1', kind: 'player', team: 'blue', label: 'A', x: 76, y: 80 },
        { id: 'bw2', kind: 'player', team: 'blue', label: 'B', x: 86, y: 80 },
        { id: 'bw3', kind: 'player', team: 'blue', label: 'C', x: 76, y: 90 },
        { id: 'bw4', kind: 'player', team: 'blue', label: 'D', x: 86, y: 90 },
        { id: 'r1', kind: 'player', team: 'red', label: '4', x: 40, y: 32 },
        { id: 'r2', kind: 'player', team: 'red', label: '5', x: 60, y: 32 },
        { id: 'b1', kind: 'player', team: 'blue', label: '7', x: 40, y: 68 },
        { id: 'b2', kind: 'player', team: 'blue', label: '9', x: 60, y: 68, hasBall: true },
        { id: 'ball', kind: 'ball', x: 60, y: 68 },
      ],
      sequence: [
        {
          id: 's1',
          description:
            'Il blu 9 attacca in conduzione fissando il difensore mentre il compagno si apre sulla sinistra.',
          duration: 2300,
          actions: [
            { id: 's1-a1', type: 'dribble', subject: 'b2', to: { x: 56, y: 54 }, duration: 1100, startAt: 0, easing: 'easeInOut' },
            { id: 's1-a2', type: 'run', subject: 'b1', to: { x: 38, y: 48 }, duration: 1150, startAt: 250, easing: 'easeInOut' },
            { id: 's1-a3', type: 'move', subject: 'r2', to: { x: 58, y: 40 }, duration: 950, startAt: 350, easing: 'easeInOut' },
          ],
        },
        {
          id: 's2',
          description:
            'Combinazione rapida verso il blu libero che guadagna la linea di tiro centrale.',
          duration: 2200,
          actions: [
            { id: 's2-a1', type: 'pass', subject: 'ball', target: 'b1', duration: 750, startAt: 0, easing: 'easeOut' },
            { id: 's2-a2', type: 'move', subject: 'r1', to: { x: 42, y: 38 }, duration: 950, startAt: 300, easing: 'easeInOut' },
          ],
        },
        {
          id: 's3',
          description:
            'Conclusione nella mini-porta alta mentre le coppie esterne restano pronte al cambio.',
          duration: 1800,
          actions: [
            { id: 's3-a1', type: 'shoot', subject: 'ball', target: 'g1', duration: 700, startAt: 0, easing: 'easeOut' },
          ],
        },
      ],
    },
  },
  {
    id: 'vision-1v1-finish',
    label: '1v1 finish: cerchio davanti alla porta con rete = GK, freccia dritta = tiro',
    imageDataUrl: FINISH_1V1_IMAGE,
    drill: {
      id: 'vision-1v1-finish',
      name: 'Conclusione 1 contro portiere',
      objectives:
        'Conduzione rapida, Finalizzazione, Tiro di precisione, Presa di posizione del portiere',
      description: `ORGANIZZAZIONE
Utilizzare una porzione di metà campo di 30x25 metri con una porta grande sul lato basso difesa dal portiere (cerchio nero posizionato davanti alla porta con rete nel disegno). Collocare l'attaccante blu frontalmente con la palla iniziale (puntino nero).

SVOLGIMENTO
- Al segnale dell'allenatore, l'attaccante conduce frontalmente verso la porta riducendo la distanza dal portiere
- Il portiere si posiziona sull'asse palla-centro porta pronto ad accorciare lo specchio
- Seguendo la direzione indicata, l'attaccante finalizza con un tiro preciso verso l'angolo libero
- Al termine dell'azione si recupera la sfera e si riparte dalla stazione iniziale

REGOLE
- Tiro da effettuare entro la distanza prevista dall'area
- Non è ammesso rallentare eccessivamente prima della conclusione
- Recupero rapido tra una ripetizione e l'altra per mantenere alta la concentrazione

TEMI PER L'ALLENATORE
- Curare la rapidità e il controllo della conduzione prima del calcio
- Verificare che il tiratore alzi lo sguardo per leggere il posizionamento del portiere
- Curare postura del corpo, caviglia rigida e punto d'impatto al momento del tiro`,
      category: 'finalizzazione',
      ageGroup: 'U14',
      pitch: { shape: 'half-pitch', width: 30, height: 25 },
      cycles: 3,
      objects: [
        { id: 'g1', kind: 'goal', x: 50, y: 88, width: 24, height: 4 },
        { id: 'gk', kind: 'player', team: 'yellow', label: 'GK', x: 50, y: 80 },
        { id: 'a1', kind: 'player', team: 'blue', label: '9', x: 50, y: 26, hasBall: true },
        { id: 'ball', kind: 'ball', x: 50, y: 26 },
      ],
      sequence: [
        {
          id: 's1',
          description:
            'L attaccante controlla e si prepara ad attaccare la porta mentre il portiere prende posizione.',
          duration: 1900,
          actions: [
            { id: 's1-a1', type: 'dribble', subject: 'a1', to: { x: 52, y: 40 }, duration: 1000, startAt: 0, easing: 'easeInOut' },
            { id: 's1-a2', type: 'move', subject: 'gk', to: { x: 48, y: 78 }, duration: 850, startAt: 350, easing: 'easeInOut' },
          ],
        },
        {
          id: 's2',
          description:
            'Tiro deciso verso l angolo basso alla destra del portiere seguendo la direzione della freccia.',
          duration: 1700,
          actions: [
            { id: 's2-a1', type: 'shoot', subject: 'ball', to: { x: 58, y: 87 }, duration: 750, startAt: 0, easing: 'easeOut' },
          ],
        },
      ],
    },
  },
];

export interface GenkitMessageLike {
  role: 'user' | 'model';
  content: Array<
    | { text: string }
    | { media: { url: string; contentType: string } }
  >;
}

/**
 * Converte gli esempi multimodali in messaggi alternati user/model pronti
 * per `ai.generate({ messages })` in Genkit.
 */
export function buildVisionFewShotMessages(): GenkitMessageLike[] {
  const messages: GenkitMessageLike[] = [];
  for (const ex of VISION_FEW_SHOT_EXAMPLES) {
    messages.push({
      role: 'user',
      content: [
        {
          text: `Converti questo disegno tattico a mano ("${ex.label}") nel JSON Drill richiesto.`,
        },
        {
          media: {
            url: ex.imageDataUrl,
            contentType: 'image/jpeg',
          },
        },
      ],
    });
    messages.push({
      role: 'model',
      content: [
        {
          text: JSON.stringify(ex.drill),
        },
      ],
    });
  }
  return messages;
}
