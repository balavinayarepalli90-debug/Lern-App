import { describe, expect, it } from 'vitest';
import { createInitialAppState } from '../data/seedData';
import { DEMO_GAPS } from '../data/demoSeeds/sources';
import { currentGapCard } from './gapRules';
import { hubGroundedToSources } from './hubSources';

function biologySources() {
  const biology = createInitialAppState().subjects.find((subject) => subject.id === 'biology');
  return hubGroundedToSources(biology?.sources ?? [], 'biology');
}

describe('F101 biology demo', () => {
  it('shows one pending Vergleich card from the Photosynthese worksheet', () => {
    const sources = biologySources();
    const card = currentGapCard({
      subject: 'biology',
      unitId: 'bio-8-cell-energy',
      sources,
      gaps: DEMO_GAPS,
      examLock: false,
      grade: 8,
    });
    expect(card?.gap.missingSubtopic).toBe('Vergleich Photosynthese und Zellatmung');
    expect(card?.total).toBe(1);
  });

  it('stays quiet in strict exam mode', () => {
    const sources = biologySources();
    const card = currentGapCard({
      subject: 'biology',
      unitId: 'bio-8-cell-energy',
      sources,
      gaps: DEMO_GAPS,
      examLock: true,
      grade: 8,
    });
    expect(card).toBeNull();
  });
});
