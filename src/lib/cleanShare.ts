export interface ShareSourceTurn {
  id: string;
  title: string;
  date: string;
  answer: string;
  laterMessages: string[];
  points?: number;
  note?: number;
  redPen?: string[];
  teacherDna?: string[];
  studentName?: string;
  school?: string;
  drivePath?: string;
}

export interface CleanSharePayload {
  title: string;
  date: string;
  answer: string;
  privacyNotice: string;
}

export const SHARE_PRIVACY_NOTICE =
  'Messages after this share are not included. Grades are not included.';

export function buildCleanShare(turn: ShareSourceTurn): CleanSharePayload {
  return {
    title: turn.title,
    date: turn.date,
    answer: turn.answer,
    privacyNotice: SHARE_PRIVACY_NOTICE,
  };
}

export function sharePayloadHasSensitiveFields(payload: Record<string, unknown>): boolean {
  const banned = ['points', 'note', 'redPen', 'teacherDna', 'laterMessages', 'studentName', 'school', 'drivePath'];
  return banned.some((key) => key in payload);
}
