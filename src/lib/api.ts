import type {
  AuthSession,
  CommuteMode,
  Garment,
  GarmentCategory,
  GarmentColor,
  GarmentMatch,
  OutfitLog,
  OutfitSuggestion,
} from '../types/closet';

async function apiFetch<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...(options?.headers || {}),
    },
    ...options,
  });

  if (!res.ok) {
    let msg = `API error (${res.status})`;
    try {
      const errData = (await res.json()) as { error?: string };
      if (errData.error) msg = errData.error;
    } catch {
      // ignore json parse error
    }
    throw new Error(msg);
  }

  return (await res.json()) as T;
}

export function buildCompactCloset(garments: Garment[]) {
  return garments.map((g) => ({
    id: g.id,
    name: g.name,
    category: g.category,
    subCategory: g.sub_category || undefined,
    colors: g.colors || [],
    seasons: g.seasons || [],
    styles: g.styles || [],
    occasions: g.occasions || [],
    material: g.material || undefined,
    notes: g.notes || undefined,
    wearCount: g.wear_count,
    lastWornAt: g.last_worn_at || null,
  }));
}

export const api = {
  getSession: () => apiFetch<AuthSession>('/api/auth/session'),
  loginWithPin: (key: string) =>
    apiFetch<{ ok: boolean }>('/api/auth/pin', {
      method: 'POST',
      body: JSON.stringify({ key }),
    }),
  logout: () => apiFetch<{ ok: boolean }>('/api/auth/session', { method: 'DELETE' }),

  listGarments: () => apiFetch<{ garments: Garment[] }>('/api/garments'),

  createGarment: (payload: {
    name: string;
    category: GarmentCategory;
    subCategory?: string;
    colors: GarmentColor[];
    seasons: string[];
    styles: string[];
    occasions: string[];
    material?: string;
    brand?: string;
    notes?: string;
    imageBase64: string;
    thumbBase64: string;
    embedding?: number[] | null;
  }) =>
    apiFetch<{ garment: Garment }>('/api/garments', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updateGarment: (
    id: string,
    updates: Partial<{
      name: string;
      category: GarmentCategory;
      subCategory: string | null;
      colors: GarmentColor[];
      seasons: string[];
      styles: string[];
      occasions: string[];
      material: string | null;
      brand: string | null;
      notes: string | null;
    }>
  ) =>
    apiFetch<{ garment: Garment }>(`/api/garments/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(updates),
    }),

  deleteGarment: (id: string) =>
    apiFetch<{ ok: boolean }>(`/api/garments/${id}`, { method: 'DELETE' }),

  findSimilarGarments: (payload: {
    embedding?: number[];
    garmentId?: string;
    limit?: number;
  }) =>
    apiFetch<{ matches: GarmentMatch[] }>('/api/garments/similar', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  tagGarmentWithAI: (imageBase64: string, mimeType = 'image/webp') =>
    apiFetch<{
      tags: {
        name: string;
        category: GarmentCategory;
        subCategory: string;
        seasons: string[];
        styles: string[];
        occasions: string[];
        material: string;
        notes: string;
      };
    }>('/api/ai/tag-garment', {
      method: 'POST',
      body: JSON.stringify({ imageBase64, mimeType }),
    }),

  recommendOutfits: (payload: {
    weatherSummary: string;
    commuteMode: CommuteMode;
    occasion: string;
    lockedGarmentId?: string;
    compactCloset: ReturnType<typeof buildCompactCloset>;
    recentGarmentIds: string[];
  }) =>
    apiFetch<{ outfits: OutfitSuggestion[] }>('/api/ai/recommend-outfits', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  conversationalSearch: (
    query: string,
    compactCloset: ReturnType<typeof buildCompactCloset>
  ) =>
    apiFetch<{ garmentIds: string[]; reply: string }>('/api/ai/search', {
      method: 'POST',
      body: JSON.stringify({ query, compactCloset }),
    }),

  listOutfitLogs: () => apiFetch<{ logs: OutfitLog[] }>('/api/outfits'),

  createOutfitLog: (payload: {
    garmentIds: string[];
    wornDate?: string;
    occasion?: string;
    weatherSummary?: string;
    memo?: string;
  }) =>
    apiFetch<{ log: OutfitLog }>('/api/outfits', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
};
