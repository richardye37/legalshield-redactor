export interface RedactionConfig {
  names: boolean;
  dates: boolean;
  addresses: boolean;
  idNumbers: boolean;
  financials: boolean;
  organizations: boolean;
  // New fields
  courtNames: boolean;
  caseNumbers: boolean;
  customInstructions: string;
}

export enum FileStatus {
  IDLE = 'idle',
  PROCESSING = 'processing',
  COMPLETED = 'completed',
  ERROR = 'error',
}

export type AIProvider = 'gemini' | 'local';

export interface LocalAIConfig {
  baseUrl: string;
  modelName: string;
  apiKey?: string;
}

export interface AIConfig {
  provider: AIProvider;
  geminiKey?: string;
  localConfig?: LocalAIConfig;
}

export interface ProcessedFile {
  id: string;
  name: string;
  originalSize: number;
  status: FileStatus;
  originalText?: string;
  desensitizedText?: string;
  error?: string;
  fileType: 'pdf' | 'docx' | 'image' | 'text';
  base64Data?: string;
  mimeType?: string;
}

export interface ProcessingResult {
  text: string;
}