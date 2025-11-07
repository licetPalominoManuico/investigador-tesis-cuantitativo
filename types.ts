
export enum Role {
  USER = 'user',
  ASSISTANT = 'assistant',
}

export interface Message {
  role: Role;
  text: string;
  files?: File[];
  timestamp: Date;
}
