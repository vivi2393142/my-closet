export type GarmentCategory =
  | '上衣'
  | '下身'
  | '外套'
  | '連身'
  | '鞋履'
  | '包袋'
  | '配件';

export const GARMENT_CATEGORIES: readonly GarmentCategory[] = [
  '上衣',
  '下身',
  '外套',
  '連身',
  '鞋履',
  '包袋',
  '配件',
];

export const SEASONS = ['春', '夏', '秋', '冬'] as const;
export const OCCASIONS = ['日常', '上班', '約會', '運動', '正式'] as const;

export interface GarmentColor {
  hex: string;
  name: string;
}

export interface Garment {
  id: string;
  name: string;
  category: GarmentCategory;
  sub_category?: string | null;
  colors: GarmentColor[];
  seasons: string[];
  styles: string[];
  occasions: string[];
  material?: string | null;
  brand?: string | null;
  notes?: string | null;
  image_url: string;
  thumb_url: string;
  original_url?: string | null;
  embedding?: number[] | null;
  wear_count: number;
  last_worn_at?: string | null;
  created_at: string;
  updated_at: string;
}

export interface GarmentMatch extends Garment {
  similarity: number;
}

export interface OutfitLog {
  id: string;
  worn_date: string;
  garment_ids: string[];
  occasion?: string | null;
  weather_summary?: string | null;
  memo?: string | null;
  created_at: string;
}

export interface OutfitSuggestion {
  title: string;
  garmentIds: string[];
  reasoning: string;
  tags: string[];
}

export type CommuteMode = 'scooter' | 'transit';

export interface WeatherData {
  city: string;
  temp: number;
  apparentTemp: number;
  tempMin: number;
  tempMax: number;
  windSpeed: number;
  rainProb: number;
  conditionLabel: string;
  fetchedAt: number;
}

export interface AuthSession {
  authenticated: boolean;
  user: { sub: string; mode: 'google' | 'pin'; email?: string } | null;
  authConfig: {
    googleEnabled: boolean;
    pinEnabled: boolean;
    configured: boolean;
  };
}
