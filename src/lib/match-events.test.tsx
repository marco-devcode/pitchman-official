import React from 'react';
import { GiSoccerBall } from 'react-icons/gi';
import { Target } from 'lucide-react';
import { getEventIcon, getEventLabel } from './match-events';

describe('match-events goal icon and label', () => {
  it('uses the classic soccer ball icon for action, free kick and corner goals', () => {
    const actionIcon = getEventIcon({ type: 'goal', goalType: 'azione' });
    const freeKickIcon = getEventIcon({ type: 'goal', goalType: 'punizione' });
    const cornerIcon = getEventIcon({ type: 'goal', goalType: 'calcio_angolo' });
    const penaltyIcon = getEventIcon({ type: 'goal', goalType: 'rigore' });

    expect(React.isValidElement(actionIcon) && actionIcon.type).toBe(GiSoccerBall);
    expect(React.isValidElement(freeKickIcon) && freeKickIcon.type).toBe(GiSoccerBall);
    expect(React.isValidElement(cornerIcon) && cornerIcon.type).toBe(GiSoccerBall);
    expect(React.isValidElement(penaltyIcon) && penaltyIcon.type).toBe(Target);
  });

  it('includes Punizione and Angolo labels in goal descriptions', () => {
    expect(getEventLabel({ type: 'goal', goalType: 'azione' })).toBe('GOL');
    expect(getEventLabel({ type: 'goal' })).toBe('GOL');
    expect(getEventLabel({ type: 'goal', goalType: 'punizione' })).toBe('GOL · PUNIZIONE');
    expect(getEventLabel({ type: 'goal', goalType: 'calcio_angolo' })).toBe('GOL · ANGOLO');
    expect(getEventLabel({ type: 'goal', goalType: 'rigore' })).toBe('RIGORE');
  });
});
