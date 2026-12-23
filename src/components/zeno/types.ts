export type ZenoView =
  | 'home'
  | 'notes'
  | 'whiteboard'
  | 'quiz'
  | 'plan'
  | 'spickzettel'
  | 'focus'
  | 'probelek'
  | 'teacherdna'
  | 'settings';

export type FolderDot = 'coral' | 'amber' | 'sage' | 'slate' | 'charcoal';

export interface ZenoFolder {
  code: string;
  name: string;
  dot: FolderDot;
}

export const VALID_DOTS: FolderDot[] = ['coral', 'amber', 'sage', 'slate', 'charcoal'];