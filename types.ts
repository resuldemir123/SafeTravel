export enum Severity {
  LOW = 'LOW',
  MEDIUM = 'MEDIUM',
  HIGH = 'HIGH',
  SAFE = 'SAFE'
}

export enum Category {
  SAFETY = 'GUVENLIK',
  TIP = 'TAVSIYE',
  OTHER = 'DIGER'
}

export interface Coordinates {
  lat: number;
  lng: number;
}

export interface IncidentReport {
  id: string;
  title: string;
  description: string;
  coordinates: Coordinates;
  severity: Severity;
  category: Category;
  timestamp: number;
  authorName?: string;
  status?: string;
}

export interface IncidentReportInput {
  title: string;
  description: string;
  coordinates: Coordinates;
  severity: Severity;
  category: Category;
  authorName?: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  isGrounding?: boolean;
  groundingLinks?: Array<{title: string, uri: string}>;
}
