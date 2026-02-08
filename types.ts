
export enum NodeType {
  CHAT = 'CHAT',
  RESEARCH = 'RESEARCH',
  IMAGE = 'IMAGE',
  EDITOR = 'EDITOR',
  DETECTOR = 'DETECTOR',
  ARTICLE = 'ARTICLE'
}

export interface WorkspaceNode {
  id: string;
  type: NodeType;
  title: string;
  content: string; // Used for general content or prompt
  metadata?: {
    articleTitle?: string;
    focusKeyword?: string;
    relatedKeyword?: string;
    writingStyle?: string;
    wordCount?: number;
  };
  output?: any;
  status: 'idle' | 'loading' | 'success' | 'error';
  timestamp: number;
}

export interface GroundingSource {
  title: string;
  uri: string;
}

export interface ImageResult {
  url: string;
  prompt: string;
}

export interface DetectionResult {
  aiProbability: number;
  reasoning: string;
  wordCount: number;
  sentenceCount: number;
}
