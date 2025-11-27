export type Category = 'Skin Tone' | 'Pride' | 'Culture' | 'Custom';

export interface TileSubmission {
  id: string;
  color: string;
  category: Category;
  palette: string[];
  word: string;
  pronouns?: string;
  country?: string;
  lat: number;
  lng: number;
  createdAt: string;
}

export interface GeneratedTile extends TileSubmission {
  tileURL: string;
  thumbURL: string;
  normalURL: string;
  metadata: {
    dominantColor: string; // Hex
    patternType: Category;
    hueVector?: number[];
  };
}

export type LayoutType = 'grid' | 'spiral' | 'globe' | 'heart' | 'weave' | 'peace' | 'star' | 'lotus' | 'rainbow';

export interface LayoutTarget {
  x: number;
  y: number;
  z: number;
  scale: number;
  rx: number;
  ry: number;
  rz: number;
}