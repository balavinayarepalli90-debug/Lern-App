import type { ConceptSpec } from '../types/sources';

export const ZELLATMUNG: ConceptSpec = {
  id: 'bio-zellatmung',
  name: 'Zellatmung',
  ruleTokens: ['wortgleichung', 'mitochond'],
  exampleTokens: ['glucose', 'atp'],
};

export const PHOTOSYNTHESE_NOTES =
  'Photosynthese findet im Chloroplast statt. Wortgleichung: Kohlenstoffdioxid + Wasser -> Glucose + Sauerstoff. Beispiel: ein Blatt im Licht.';

export const ZELLATMUNG_TEACHER_NOTES =
  `${PHOTOSYNTHESE_NOTES} Zellatmung findet im Mitochondrium statt. Wortgleichung umgekehrt. Beispiel: Glucose wird zu ATP.`;
