export type AspectRatio = "1:1" | "3:4" | "4:3" | "9:16" | "16:9";

export interface GeneratedImage {
  id: string;
  url: string;
  prompt: string;
  aspectRatio: AspectRatio;
  timestamp: number;
  referenceImage?: string; // Base64 of input image if used
}

export interface GenerationConfig {
  prompt: string;
  aspectRatio: AspectRatio;
  referenceImage?: File | null;
}

export interface GenerationError {
  message: string;
  details?: string;
}
