import {
  formatFewShotExamplesForPrompt,
  ONSIDE_DRILL_DATASET,
  selectRelevantDrillExamples,
} from './drill-few-shot-dataset';
import { repairDrill } from '@/lib/repair-drill';
import { drillToTactical } from '@/lib/drill-to-tactical';

describe('ONSIDE_DRILL_DATASET', () => {
  it('contains at least 8 unique entries', () => {
    expect(ONSIDE_DRILL_DATASET.length).toBeGreaterThanOrEqual(8);
    const ids = new Set(ONSIDE_DRILL_DATASET.map((e) => e.id));
    expect(ids.size).toBe(ONSIDE_DRILL_DATASET.length);
  });

  it('passes repairDrill with zero fixes and converts cleanly to TacticalExercise', () => {
    for (const entry of ONSIDE_DRILL_DATASET) {
      const repaired = repairDrill(entry.drill);
      expect(repaired).not.toBeNull();
      expect({ id: entry.id, fixes: repaired!.fixes }).toEqual({
        id: entry.id,
        fixes: [],
      });
      expect(repaired!.drill.objectives).toBeTruthy();
      expect(repaired!.drill.description).toContain('ORGANIZZAZIONE');
      expect(repaired!.drill.description).toContain('SVOLGIMENTO');
      expect(repaired!.drill.description).toContain('REGOLE');
      expect(repaired!.drill.description).toContain("TEMI PER L'ALLENATORE");

      const tactical = drillToTactical(repaired!.drill);
      expect(tactical.initialEntities.length).toBeGreaterThan(0);
      expect(tactical.steps.length).toBeGreaterThanOrEqual(3);
    }
  });

  it('selectRelevantDrillExamples retrieves matching Onside archetypes', () => {
    expect(selectRelevantDrillExamples('rondo 4v2 possesso palla')[0].id).toBe(
      'onside-rondo-4v2',
    );
    expect(selectRelevantDrillExamples('partitella 2v2 con porticine')[0].id).toBe(
      'onside-2v2-small-goals',
    );
    expect(selectRelevantDrillExamples('cross dalla fascia e tiro in porta')[0].id).toBe(
      'onside-crossing-shooting',
    );
    expect(selectRelevantDrillExamples('triangolo di passaggi e tiro')[0].id).toBe(
      'onside-triangle-passing-goal',
    );
    expect(selectRelevantDrillExamples('costruzione dal basso contro pressing')[0].id).toBe(
      'onside-buildup-lines',
    );
    expect(selectRelevantDrillExamples('passaggi tra porticine di coni')[0].id).toBe(
      'onside-gates-passing',
    );
  });

  it('falls back to two diverse drills for generic or empty prompts', () => {
    const empty = selectRelevantDrillExamples('');
    expect(empty).toHaveLength(2);
    expect(empty[0].id).not.toBe(empty[1].id);

    const generic = selectRelevantDrillExamples('esercizio generico per la squadra');
    expect(generic).toHaveLength(2);
    expect(generic[0].id).not.toBe(generic[1].id);
  });

  it('formats selected examples into a compact prompt block', () => {
    const block = formatFewShotExamplesForPrompt(ONSIDE_DRILL_DATASET.slice(0, 2));
    expect(block).toContain('ESEMPI DI RIFERIMENTO GOLD-STANDARD');
    expect(block).toContain('ESEMPIO 1');
    expect(block).toContain('ESEMPIO 2');
    expect(formatFewShotExamplesForPrompt([])).toBe('');
  });
});
