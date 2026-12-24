export interface QuizResponseRecord {
  id: string;
  eventType: 'quiz' | 'gift_opened';
  choiceId:
    | 'excited_so'
    | 'excited_yes'
    | 'excited_no'
    | 'obviously'
    | 'ofcourse'
    | 'stillme'
    | 'gift_opened';
  choiceLabel: string;
  answeredAt: string;
  deviceHint: string;
}

export interface AdminStatusResponse {
  configured: boolean;
  envControlled: boolean;
  authenticated: boolean;
}
