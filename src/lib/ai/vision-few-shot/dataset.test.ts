import {
  buildVisionFewShotMessages,
  VISION_FEW_SHOT_EXAMPLES,
} from './dataset';
import { repairDrill } from '@/lib/repair-drill';
import { drillToTactical } from '@/lib/drill-to-tactical';

describe('VISION_FEW_SHOT_EXAMPLES', () => {
  it('contains all 4 cropped hand-drawn prototypes with compact JPEG data URLs', () => {
    expect(VISION_FEW_SHOT_EXAMPLES).toHaveLength(4);
    const ids = VISION_FEW_SHOT_EXAMPLES.map((e) => e.id);
    expect(ids).toEqual([
      'vision-rondo-6v2',
      'vision-rondo-4v2',
      'vision-onside-2v2-small-goals',
      'vision-1v1-finish',
    ]);
    for (const ex of VISION_FEW_SHOT_EXAMPLES) {
      expect(ex.imageDataUrl.startsWith('data:image/jpeg;base64,')).toBe(true);
      expect(ex.imageDataUrl.length).toBeGreaterThan(2000);
      expect(ex.imageDataUrl.length).toBeLessThan(50_000);
    }
  });

  it('passes repairDrill with zero fixes and converts cleanly to TacticalExercise', () => {
    for (const ex of VISION_FEW_SHOT_EXAMPLES) {
      const repaired = repairDrill(ex.drill);
      expect(repaired).not.toBeNull();
      expect({ id: ex.id, fixes: repaired!.fixes }).toEqual({
        id: ex.id,
        fixes: [],
      });
      expect(repaired!.drill.objectives).toBeTruthy();
      expect(repaired!.drill.description).toContain('ORGANIZZAZIONE');
      expect(repaired!.drill.description).toContain('SVOLGIMENTO');
      expect(repaired!.drill.description).toContain('REGOLE');
      expect(repaired!.drill.description).toContain("TEMI PER L'ALLENATORE");

      const tactical = drillToTactical(repaired!.drill);
      expect(tactical.initialEntities.length).toBeGreaterThan(0);
      expect(tactical.steps.length).toBeGreaterThanOrEqual(2);
    }
  });

  it('encodes every coach convention confirmed by the user', () => {
    // Rondo 4v2: puntino nero (palla) sul giocatore in alto a destra
    const rondo4v2 = VISION_FEW_SHOT_EXAMPLES.find((e) => e.id === 'vision-rondo-4v2')!;
    const holder4v2 = rondo4v2.drill.objects.find((o) => o.kind === 'player' && o.hasBall);
    expect(holder4v2).toBeDefined();
    expect(holder4v2!.x).toBeGreaterThan(50);
    expect(holder4v2!.y).toBeLessThan(50);

    // 2v2 small goals: 2 mini-porte + 4 attivi + 4 rossi in attesa + 4 blu in attesa = 12 giocatori
    const smallGoals = VISION_FEW_SHOT_EXAMPLES.find(
      (e) => e.id === 'vision-onside-2v2-small-goals',
    )!;
    expect(smallGoals.drill.objects.filter((o) => o.kind === 'goal')).toHaveLength(2);
    expect(smallGoals.drill.objects.filter((o) => o.kind === 'player')).toHaveLength(12);

    // 1v1 finish: cerchio davanti alla porta = GK
    const finish1v1 = VISION_FEW_SHOT_EXAMPLES.find((e) => e.id === 'vision-1v1-finish')!;
    const gk = finish1v1.drill.objects.find((o) => o.kind === 'player' && o.label === 'GK');
    expect(gk).toBeDefined();
  });

  it('buildVisionFewShotMessages returns alternating user/model messages with media and valid JSON', () => {
    const msgs = buildVisionFewShotMessages();
    expect(msgs).toHaveLength(8);
    msgs.forEach((msg, idx) => {
      if (idx % 2 === 0) {
        expect(msg.role).toBe('user');
        expect(msg.content.some((p) => 'media' in p)).toBe(true);
      } else {
        expect(msg.role).toBe('model');
        const txtPart = msg.content[0];
        expect('text' in txtPart).toBe(true);
        if ('text' in txtPart) {
          const parsed = JSON.parse(txtPart.text);
          expect(parsed.objects.length).toBeGreaterThan(0);
          expect(parsed.sequence.length).toBeGreaterThanOrEqual(2);
        }
      }
    });
  });
});
