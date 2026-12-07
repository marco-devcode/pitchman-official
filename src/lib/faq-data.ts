export interface FAQItem {
  question: string;
  answer: string;
  category: string;
}

export const FAQ_DATA: FAQItem[] = [
  // 🚀 Primo Avvio
  {
    category: "Primo Avvio",
    question: "Come configuro la mia squadra per la prima volta?",
    answer: "Vai nelle Impostazioni (icona ingranaggio in basso) e cerca la sezione \"Gestione Squadra\". Da lì puoi impostare il nome della squadra, la categoria e le tue preferenze. Questo è il primo passo per iniziare a usare l'app."
  },
  {
    category: "Primo Avvio",
    question: "Come inserisco la rosa dei giocatori?",
    answer: "Hai due opzioni:\n\n• Manuale: Vai nella sezione \"Rosa\" e premi \"+\" per aggiungere i giocatori uno alla volta.\n• Import AI (Premium): Usa il bottone \"Importa\" per incollare del testo (es. da un PDF o una foto) e l'AI estrarrà automaticamente nomi, ruoli e numeri di maglia.\n\nAssicurati di assegnare i ruoli (Portiere, Difensore, Centrocampista, Attaccante) per sbloccare le analisi tattiche."
  },
  {
    category: "Primo Avvio",
    question: "Come inserisco il calendario delle partite?",
    answer: "Hai tre opzioni:\n\n• Import da TuttoCampo: Nella sezione \"Partite\", usa \"Importa da TuttoCampo\" per sincronizzare il calendario.\n• Import AI (Premium): Incolla il testo del calendario e l'AI lo trasformerà in partite strutturate.\n• Manuale: Premi \"NUOVA\" per aggiungere singole partite (amichevoli, recuperi, tornei)."
  },
  {
    category: "Primo Avvio",
    question: "Come genero le sessioni di allenamento?",
    answer: "Nella sezione \"Allenamento\", premi \"+\" per generare le giornate. Puoi scegliere se generare tutto il periodo o settimana per settimana. Nelle schede puoi poi segnare le presenze settimanali dei giocatori."
  },
  // ⚽ Partite
  {
    category: "Partite",
    question: "Come registro il risultato di una partita?",
    answer: "Apri la partita dalla sezione \"Partite\", vai nella tab \"Risultato\" e inserisci il punteggio finale. Da lì puoi anche segnare marcatori, assist e voti individuali."
  },
  {
    category: "Partite",
    question: "Come inserisco gol, cartellini e sostituzioni?",
    answer: "Nella scheda della partita, usa la tab \"Cronaca\" per aggiungere gli eventi in ordine cronologico: gol, assist, cartellini gialli/rossi, sostituzioni e note tattiche."
  },
  {
    category: "Partite",
    question: "Posso aggiungere amichevoli o partite fuori calendario?",
    answer: "Sì! Nella sezione \"Partite\", premi \"NUOVA\" e seleziona il tipo di partita. Le amichevoli vengono tracciate separatamente nelle statistiche."
  },
  // 👥 Rosa
  {
    category: "Rosa & Giocatori",
    question: "Come segnalo un infortunio?",
    answer: "Nella scheda del giocatore, c'è la sezione \"Infortuni\". Premi \"+\" per registrare un nuovo infortunio con data, tipo e tempo di recupero. I giocatori infortunati vengono evidenziati nella rosa e esclusi dai suggerimenti formazione."
  },
  {
    category: "Rosa & Giocatori",
    question: "Come funziona lo Scouting?",
    answer: "Dalla sezione \"Rosa\", tocca l'icona della lente d'ingrandimento per accedere allo Scout. Puoi aggiungere giocatori osservati, assegnare categorie di priorità (\"Priorità Alta\", \"Da Seguire\") e prendere appunti."
  },
  // 📊 Statistiche
  {
    category: "Statistiche",
    question: "Quali statistiche sono disponibili?",
    answer: "La sezione \"Statistiche\" offre: classifica marcatori e assistman, andamento risultati (grafico V/P/S), minutaggio medio per giocatore, cartellini e sanzioni, presenze allenamento e rendimento per ruolo."
  },
  {
    category: "Statistiche",
    question: "Le statistiche si aggiornano automaticamente?",
    answer: "Sì! Le statistiche si aggiornano ogni volta che inserisci un risultato, degli eventi di partita o delle presenze. Non devi fare nulla di manuale."
  },
  // 🤖 AI
  {
    category: "AI Assistant",
    question: "Cosa può fare l'assistente AI?",
    answer: "L'AI può: analizzare le statistiche e fornirti insight tattici, suggerire formazioni basate su rendimento e presenze, rispondere a domande come \"Chi è il mio miglior marcatore?\" o \"Come stiamo andando in trasferta?\", e aiutarti a usare l'app."
  },
  {
    category: "AI Assistant",
    question: "L'AI inventa dati?",
    answer: "No. L'AI è programmata per basarsi esclusivamente sui dati reali della tua squadra. Se non ha abbastanza dati, te lo dirà. Non inventerà mai statistiche."
  },
  // 🔗 Collaborazione
  {
    category: "Collaborazione",
    question: "Come condivido la stagione con un collaboratore?",
    answer: "Nelle Impostazioni, cerca \"Condivisione\" e copia il tuo \"Codice Stagione\". Condividilo con il collaboratore: potrà inserirlo nella sua app per accedere ai dati della tua squadra."
  },
  // 💎 Pro
  {
    category: "Piano Pro",
    question: "Cosa include il piano gratuito?",
    answer: "Il piano Free include: gestione completa della rosa, inserimento manuale partite e risultati, presenze allenamento e note, libreria esercizi privata."
  },
  {
    category: "Piano Pro",
    question: "Cosa include il piano Pro?",
    answer: "Il piano Pro aggiunge: AI Assistant illimitato, Import AI (da testo, foto o PDF), statistiche avanzate (grafici, trend, medie), export PDF/CSV e libreria esercizi sociale."
  },
  {
    category: "Piano Pro",
    question: "C'è un periodo di prova?",
    answer: "Sì! Ogni nuovo account riceve 24 ore di accesso completo a tutte le funzionalità Pro. Puoi importare la rosa, il calendario, provare l'AI e vedere le statistiche prima di decidere."
  },
  // 🔒 Privacy
  {
    category: "Privacy & Sicurezza",
    question: "I miei dati sono al sicuro?",
    answer: "Sì. PitchMan usa Firebase di Google per autenticazione e database. I tuoi dati sono criptati in transito e a riposo. Ogni utente vede solo i dati della propria squadra."
  },
  {
    category: "Privacy & Sicurezza",
    question: "Chi può vedere i dati della mia squadra?",
    answer: "Solo tu e le persone con cui hai condiviso il Codice Stagione. Il Direttore Sportivo (se presente) può vedere risultati e statistiche in sola lettura, ma non può modificare nulla."
  },
];

const APP_HELP_INTENT_RE = /\b(come|dove|posso|app|pitchman|impostazion|condivid|codice|import|tuttocampo|allenament|infortuni|scout|piano|pro|free|prova|sicur|privacy|account|stagion|pdf|csv|funzion|aiuto|supporto)\b/i;
const STOP_WORDS = new Set(['come', 'dove', 'cosa', 'chi', 'sono', 'della', 'delle', 'degli', 'dalla', 'nella', 'sulla', 'con', 'per', 'una', 'uno', 'gli', 'che', 'non', 'piu', 'puo', 'fare', 'suo', 'mia', 'miei', 'tuo', 'nel', 'sul', 'dal']);

/**
 * Seleziona solo le FAQ pertinenti alla domanda dell'utente (al massimo `maxItems`).
 * Per domande puramente tattiche/statistiche senza intento sull'uso dell'app,
 * restituisce [] cosi' da non sprecare token di sistema in ogni turno.
 */
export function selectRelevantFaqs(message: string, maxItems = 4): FAQItem[] {
  const normalized = message
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');

  const tokens = normalized
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length >= 3 && !STOP_WORDS.has(w));

  if (tokens.length === 0 && !APP_HELP_INTENT_RE.test(normalized)) {
    return [];
  }

  const scored = FAQ_DATA.map((item) => {
    const haystack = `${item.category} ${item.question} ${item.answer}`
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '');
    let score = 0;
    for (const token of tokens) {
      if (haystack.includes(token)) {
        const inQuestionOrCat = `${item.category} ${item.question}`
          .toLowerCase()
          .normalize('NFD')
          .replace(/[\u0300-\u036f]/g, '')
          .includes(token);
        score += inQuestionOrCat ? 3 : 1;
      }
    }
    return { item, score };
  }).filter((entry) => entry.score > 0);

  if (scored.length === 0) {
    return APP_HELP_INTENT_RE.test(normalized) ? FAQ_DATA.slice(0, maxItems) : [];
  }

  // Senza un intento esplicito sull'uso dell'app, servono almeno 2 parole chiave nella domanda/categoria (score >= 6)
  const hasAppIntent = APP_HELP_INTENT_RE.test(normalized);
  const filtered = hasAppIntent ? scored : scored.filter((s) => s.score >= 6);

  return filtered
    .sort((a, b) => b.score - a.score)
    .slice(0, maxItems)
    .map((s) => s.item);
}
