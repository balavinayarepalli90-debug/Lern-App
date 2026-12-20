import { describe, expect, it } from 'vitest';
import { biologyHub } from '../data/biology';
import { DEMO_GAPS } from '../data/demoSeeds/sources';
import { currentGapCard } from './gapRules';
import { hubDocsToSources } from './hubSources';

describe('F101 biology demo', () => {
  it('shows one pending Zellatmung card from the Photosynthese worksheet', () => {
    const sources = hubDocsToSources(biologyHub.sources, 'biology');
    const card = currentGapCard({
      subject: 'biology',
      unitId: 'bio-8-cell-energy',
      sources,
      gaps: DEMO_GAPS,
      examLock: false,
      grade: 8,
    });
    expect(card?.gap.missingSubtopic).toBe('Zellatmung');
    expect(card?.total).toBe(1);
  });

  it('stays quiet in strict exam mode', () => {
    const sources = hubDocsToSources(biologyHub.sources, 'biology');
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
