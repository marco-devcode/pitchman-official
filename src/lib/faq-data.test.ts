import { selectRelevantFaqs } from './faq-data';

describe('selectRelevantFaqs', () => {
  it('returns empty array for pure tactical/stats questions without app help intent', () => {
    expect(selectRelevantFaqs('Chi ha segnato più gol in campionato?')).toEqual([]);
    expect(selectRelevantFaqs('Analizza la fase difensiva delle ultime 3 partite')).toEqual([]);
  });

  it('returns relevant FAQs when user asks about app features', () => {
    const importFaqs = selectRelevantFaqs('Come importo la rosa giocatori da PDF?');
    expect(importFaqs.length).toBeGreaterThan(0);
    expect(importFaqs.length).toBeLessThanOrEqual(4);
    expect(importFaqs.some((f) => /rosa/i.test(f.question))).toBe(true);

    const shareFaqs = selectRelevantFaqs('Come condivido la stagione con il mio vice?');
    expect(shareFaqs.some((f) => /condivido/i.test(f.question))).toBe(true);
  });
});
