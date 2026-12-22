export interface QuestionRef {
  exoId: string;
  seed: string;
}

export interface SavedAnswer {
  answers: Record<string, string>;
  correct: boolean;
  durationMs: number;
}

export interface ExamState {
  version: 1;
  id: string;
  deadline: number;
  questions: (QuestionRef & { points: 0.5 | 1 })[];
  results: SavedAnswer[];
}

// Journal pédagogique distinct des tentatives comptées dans les QR.
export interface ChallengeAttempt extends QuestionRef {
  id: string;
  studentId: string;
  classCode: string | null;
  createdAt: string;
  status: "success" | "fail";
  step: "replay" | "practice" | "variant" | "discovery";
}
