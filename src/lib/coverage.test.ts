import { describe, expect, it } from 'vitest';
import { CONCEPT_MAPS } from '../data/conceptMaps';
import { DEMO_SOURCES } from '../data/demoSeeds/sources';
import { extractCoverage } from './coverage';

describe('coverage', () => {
  it('keeps Zellatmung missing when only Photosynthese is present', () => {
    const concept = CONCEPT_MAPS.biology.find((item) => item.id === 'bio-zellatmung');
    expect(concept).toBeTruthy();
    const teacher = DEMO_SOURCES.filter((source) => source.subject === 'biology' && source.origin === 'teacher');
    const result = extractCoverage(concept!, teacher);
    expect(result.coverage).toBe('missing');
  });
});
