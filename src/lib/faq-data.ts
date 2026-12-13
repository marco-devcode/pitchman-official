export interface FAQItem {
  question: string;
  answer: string;
  category: string;
}

export const FAQ_DATA: FAQItem[] = [
  // Primo Avvio
  {
    category: "Primo Avvio",
    question: "Come configuro la mia squadra per la prima volta?",
    answer: "Vai in Impostazioni (icona ingranaggio in basso) e apri \"Gestione Squadra\". Da lì puoi impostare nome squadra, durata delle partite, giorni di allenamento settimanali, filtro iniziale predefinito e gestione delle stagioni."
  },
  {
    category: "Primo Avvio",
    question: "Come inserisco la rosa dei giocatori?",
    answer: "Hai tre opzioni:\n\n• Manuale: vai nella sezione \"Rosa\" e premi \"+\" per aggiungere un giocatore alla volta.\n• Import Smart / AI (da testo o PDF): dal modale giocatore scegli l'importazione smart per incollare l'elenco e far estrarre automaticamente nomi e ruoli.\n• Import da TuttoCampo: importa direttamente la rosa dal testo copiato.\n\nAssegna il ruolo principale (e gli eventuali secondari) per sbloccare statistiche per reparto e coperture."
  },
  {
    category: "Primo Avvio",
    question: "Come inserisco il calendario delle partite?",
    answer: "Dalla sezione \"Calendario\" trovi nella riga in alto i filtri (Tutte, Campionato, Torneo, Amichevole) e le azioni rapide:\n\n• + Partita: inserimento manuale di singole gare.\n• Importazione Smart (icona appunti): incolla il calendario da TuttoCampo o testo libero per creare più partite insieme."
  },
  // Calendario & Partite
  {
    category: "Calendario & Partite",
    question: "Come funziona il box Ultimi Incontri?",
    answer: "Nel box \"Ultimi Incontri\" del Calendario trovi i pallini V (vittoria), N (pareggio) e P (sconfitta) degli ultimi 5 incontri: tocca qualsiasi pallino per vedere subito avversario, data, casa/trasferta e risultato. Cliccando la riga apri il dettaglio completo della gara."
  },
  {
    category: "Calendario & Partite",
    question: "Come registro risultato, gol, cartellini e sostituzioni?",
    answer: "Apri una partita dal Calendario o dalla Dashboard. Nello scoreboard vedi competizione, giornata, esito, data, durata e modulo. Nella tab \"Cronaca\" puoi usare \"Aggiungi eventi\" oppure avviare la modalità \"LIVE\" per segnare gol (azione, rigore, punizione, calcio d'angolo), assist, ammonizioni, espulsioni, sostituzioni e note. Le etichette mostrano subito anche \"GOL · PUNIZIONE\" e \"GOL · ANGOLO\" con la classica icona del pallone."
  },
  {
    category: "Calendario & Partite",
    question: "Come elimino o modifico una partita?",
    answer: "Per modificare data, avversario, durata o luogo apri la partita e premi \"Modifica\" in alto a destra. Per eliminare una o più gare usa il tasto \"Modifica\" sopra la lista in Calendario (con possibilità di confermare le rimozioni o svuotare l'intero calendario)."
  },
  // Allenamento
  {
    category: "Allenamento",
    question: "Come genero e gestisco le sessioni di allenamento?",
    answer: "Dalla barra superiore di \"Allenamento\" premi \"Genera\" e scegli il periodo: le sessioni vengono create automaticamente nei giorni configurati in Impostazioni -> Gestione Squadra. Sotto la barra \"Settimana del\" vedi la striscia L-M-M-G-V-S-D con i giorni di allenamento evidenziati. Apri una sessione per segnare presenze, ritardi, assenze ed esercizi."
  },
  {
    category: "Allenamento",
    question: "Come elimino una singola sessione, una settimana o tutto?",
    answer: "Per evitare tocchi accidentali, i cestini sulle card sono nascosti di default. Premi \"Modifica\" nella barra superiore di Allenamento per mostrare il cestino su ogni sessione e la barra rapida con \"Elimina Settimana\" ed \"Elimina Tutto\". Al termine premi \"Fine\" o \"Annulla\"."
  },
  {
    category: "Allenamento",
    question: "Dove trovo Report, Archivio, Libreria Esercizi e Test Fisici?",
    answer: "Sono tutti nella parte alta della schermata \"Allenamento\": \"Report\" mostra i riepiloghi presenze, \"Archivio\" elenca tutte le sedute, mentre nella seconda riga accedi rapidamente a \"Esercizi\" (libreria ed editor) e \"Test\" (prove fisiche con grafici evolutivi e posizionamento rispetto alla squadra)."
  },
  // Rosa & Giocatori
  {
    category: "Rosa & Giocatori",
    question: "Come filtro i giocatori per reparto?",
    answer: "Sotto la barra di ricerca in \"Rosa\" trovi i quattro riquadri compatti POR, DIF, CEN e ATT. Funzionano in logica opt-in: senza alcuna selezione vedi tutta la squadra; toccando un reparto filtri subito la lista (puoi attivarne più di uno) e toccando di nuovo deselezioni. I numeri sui riquadri mostrano sempre il totale reale del reparto."
  },
  {
    category: "Rosa & Giocatori",
    question: "A cosa servono Sondaggi Spogliatoio, Infortuni e Scout?",
    answer: "Dalla schermata \"Rosa\", apri il menu a 3 barre in alto a destra accanto alla ricerca per accedere a: \"Crea sondaggio\" (sondaggi spogliatoio condivisibili su WhatsApp), \"Scout\" (giocatori osservati e priorità), \"Infortuni\" (assenze e rientri) e \"Panoramica rosa\" (copertura posizione per posizione)."
  },
  {
    category: "Rosa & Giocatori",
    question: "Cosa trovo nella scheda di un singolo giocatore?",
    answer: "Apri un giocatore dalla Rosa per vedere: statistiche compatte in stile SofaScore (sezioni Attacco e Squadra separate), storico presenze con pallini cliccabili (avversario, stato titolare/subentrato/panchina/non convocato e minuti giocati), barra percentuale V/N/P dei risultati personali e i grafici dei test fisici."
  },
  // Statistiche
  {
    category: "Statistiche",
    question: "Dove si trova la schermata Statistiche e come è organizzata?",
    answer: "Puoi aprirla dalla Dashboard tramite \"Vedi Statistiche\" oppure toccando direttamente lo snapshot V/N/P. In alto mantieni il filtro per competizione (Totale, Campionato, Torneo, Amichevole) e hai quattro tab:\n\n• Record: riepilogo stagione compatto con barra V/N/P, GF/GS, medie per gara, Casa/Trasferta e Statistiche Avanzate (Muro Difensivo, Impatto da Titolare, Risolutore, Amuleto Squadra).\n• Giocatori: classifica stagionale completa.\n• Utilizzo: distribuzione in tabella Rosa e Formazione.\n• Grafici: Risultati, Differenza Reti (verde chiaro/scuro per gol fatti, rosso chiaro/scuro per gol subiti), Andamento Risultati (V/N/P) e Gol per Intervallo a barre."
  },
  {
    category: "Statistiche",
    question: "Le statistiche si aggiornano automaticamente?",
    answer: "Sì. Ogni volta che salvi un risultato, un evento in cronaca o una sostituzione, i minuti giocati, le statistiche dei giocatori, lo snapshot V/N/P in Dashboard e i grafici vengono aggiornati automaticamente."
  },
  // AI Assistant
  {
    category: "AI Assistant",
    question: "Cosa può fare l'assistente AI?",
    answer: "L'AI può analizzare i dati reali della tua squadra, rispondere a domande sui risultati o sui giocatori, suggerire idee tattiche e aiutarti a capire come usare ogni funzione dell'app."
  },
  {
    category: "AI Assistant",
    question: "L'AI inventa dati?",
    answer: "No. L'AI si basa esclusivamente sui dati reali salvati nella tua stagione. Se mancano informazioni sufficienti, te lo segnala chiaramente senza inventare statistiche."
  },
  // Collaborazione
  {
    category: "Collaborazione",
    question: "Come condivido la stagione con un collaboratore?",
    answer: "Vai in Impostazioni -> Gestione Squadra e usa la funzione di condivisione della stagione per generare un codice invito temporaneo. Il collaboratore può inserirlo dalla propria app per accedere ai dati condivisi. Il codice può essere revocato in qualsiasi momento."
  },
  // Impostazioni & Tema
  {
    category: "Impostazioni & Tema",
    question: "Dove vedo stagione attiva, durata gare, notifiche e colori?",
    answer: "Nella schermata \"Impostazioni\" le voci sono raggruppate in Squadra & Stagione, Preferenze App e Account & Sicurezza. Vedi subito inline la stagione attiva, la durata delle partite e se le notifiche sono attive o spente. Nella riga \"Tema\" puoi passare tra Chiaro e Scuro oppure premere \"scegli\" per personalizzare i colori dell'app."
  },
  // Piano Pro
  {
    category: "Piano Pro",
    question: "Cosa include il piano gratuito e cosa aggiunge il Pro?",
    answer: "Il piano Free include gestione completa di rosa, calendario, partite, presenze allenamento e libreria esercizi privata. Il piano Pro aggiunge AI Assistant esteso, Import Smart/AI, statistiche avanzate ed export CSV."
  },
  {
    category: "Piano Pro",
    question: "C'è un periodo di prova?",
    answer: "Sì! Ogni nuovo account riceve 24 ore di accesso completo a tutte le funzionalità Pro per testare importazione, analisi e AI prima di decidere."
  },
  // Privacy & Sicurezza
  {
    category: "Privacy & Sicurezza",
    question: "I miei dati sono al sicuro e chi può vederli?",
    answer: "PitchMan usa Firebase di Google per autenticazione e database, con cifratura in transito e a riposo. Solo tu e le persone a cui hai fornito un codice invito valido potete accedere ai dati della stagione. Da Impostazioni -> Privacy & Sicurezza puoi anche esportare i dati in CSV."
  },
];

const APP_HELP_INTENT_RE = /\b(come|dove|posso|app|pitchman|impostazion|condivid|codice|import|tuttocampo|allenament|infortuni|scout|sondagg|piano|pro|free|prova|sicur|privacy|account|stagion|pdf|csv|tema|notific|funzion|aiuto|supporto|modifica|elimina|filtra)\b/i;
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

  const hasAppIntent = APP_HELP_INTENT_RE.test(normalized);
  const filtered = hasAppIntent ? scored : scored.filter((s) => s.score >= 6);

  return filtered
    .sort((a, b) => b.score - a.score)
    .slice(0, maxItems)
    .map((s) => s.item);
}
