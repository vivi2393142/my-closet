export interface GarmentTags {
  name: string;
  category: '上衣' | '下身' | '外套' | '連身' | '鞋履' | '包袋' | '配件';
  subCategory: string;
  seasons: string[];
  styles: string[];
  occasions: string[];
  material: string;
  notes: string;
}

export interface CompactGarment {
  id: string;
  name: string;
  category: string;
  subCategory?: string;
  colors: { hex: string; name: string }[];
  seasons: string[];
  styles: string[];
  occasions: string[];
  material?: string;
  notes?: string;
  wearCount: number;
  lastWornAt?: string | null;
}

export interface OutfitPromptContext {
  weatherSummary: string;
  commuteMode: 'scooter' | 'transit';
  occasion: string;
  lockedGarmentId?: string;
  compactCloset: CompactGarment[];
  recentGarmentIds: string[];
}

export interface OutfitSuggestion {
  title: string;
  garmentIds: string[];
  reasoning: string;
  tags: string[];
}

export interface SearchResult {
  garmentIds: string[];
  reply: string;
}

type ProviderName = 'gemini' | 'openrouter' | 'groq';

function extractJson<T>(raw: string): T {
  const cleaned = raw
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  return JSON.parse(cleaned) as T;
}

function getProviderOrder(): ProviderName[] {
  const primary = (process.env.AI_PROVIDER || 'gemini').toLowerCase() as ProviderName;
  const all: ProviderName[] = ['gemini', 'openrouter', 'groq'];
  const ordered = [primary, ...all.filter((p) => p !== primary)];
  return ordered.filter((p) => {
    if (p === 'gemini') return Boolean(process.env.GEMINI_API_KEY);
    if (p === 'openrouter') return Boolean(process.env.OPENROUTER_API_KEY);
    if (p === 'groq') return Boolean(process.env.GROQ_API_KEY);
    return false;
  });
}

async function callGemini(
  prompt: string,
  image?: { base64: string; mimeType: string }
): Promise<string> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error('GEMINI_API_KEY is missing');

  const model = process.env.GEMINI_MODEL || 'gemini-2.5-flash';
  const parts: Array<Record<string, unknown>> = [{ text: prompt }];
  if (image) {
    parts.push({
      inline_data: {
        mime_type: image.mimeType,
        data: image.base64,
      },
    });
  }

  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts }],
        generationConfig: {
          responseMimeType: 'application/json',
          temperature: 0.3,
        },
      }),
    }
  );

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Gemini error ${res.status}: ${errText}`);
  }

  const data = (await res.json()) as {
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
  };
  const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) throw new Error('Empty response from Gemini');
  return text;
}

async function callOpenAICompatible(
  provider: 'openrouter' | 'groq',
  prompt: string,
  image?: { base64: string; mimeType: string }
): Promise<string> {
  const isOpenRouter = provider === 'openrouter';
  const apiKey = isOpenRouter
    ? process.env.OPENROUTER_API_KEY
    : process.env.GROQ_API_KEY;
  if (!apiKey) throw new Error(`${provider.toUpperCase()} API key is missing`);

  const url = isOpenRouter
    ? 'https://openrouter.ai/api/v1/chat/completions'
    : 'https://api.groq.com/openai/v1/chat/completions';

  const model = isOpenRouter
    ? process.env.OPENROUTER_MODEL || 'google/gemini-2.0-flash-exp:free'
    : process.env.GROQ_MODEL ||
      (image ? 'llama-3.2-11b-vision-preview' : 'llama-3.3-70b-versatile');

  const content: Array<Record<string, unknown>> = [{ type: 'text', text: prompt }];
  if (image) {
    content.push({
      type: 'image_url',
      image_url: { url: `data:${image.mimeType};base64,${image.base64}` },
    });
  }

  const res = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      messages: [{ role: 'user', content }],
      temperature: 0.3,
      response_format: { type: 'json_object' },
    }),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`${provider} error ${res.status}: ${errText}`);
  }

  const data = (await res.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  const text = data.choices?.[0]?.message?.content;
  if (!text) throw new Error(`Empty response from ${provider}`);
  return text;
}

async function executeWithFallback<T>(
  prompt: string,
  image?: { base64: string; mimeType: string }
): Promise<T> {
  const providers = getProviderOrder();
  if (providers.length === 0) {
    throw new Error('No AI provider API key configured (GEMINI_API_KEY / OPENROUTER_API_KEY / GROQ_API_KEY).');
  }

  let lastError: Error | null = null;
  for (const provider of providers) {
    try {
      const raw =
        provider === 'gemini'
          ? await callGemini(prompt, image)
          : await callOpenAICompatible(provider, prompt, image);
      return extractJson<T>(raw);
    } catch (err) {
      lastError = err instanceof Error ? err : new Error(String(err));
      console.warn(`[AI Provider ${provider}] failed, trying next:`, lastError.message);
    }
  }

  throw lastError || new Error('All AI providers failed');
}

export async function analyzeGarmentImage(
  imageBase64: string,
  mimeType: string
): Promise<GarmentTags> {
  const prompt = `你是一位極簡精品雜誌編輯與專業服裝造型師。請分析這張衣物圖片，並嚴格回傳一個 JSON 物件（繁體中文），不要有任何額外文字：
{
  "name": "簡潔優雅的單品名稱，例如「米白寬版牛津襯衫」或「深藍直筒丹寧褲」",
  "category": "必須嚴格為以下之一：上衣 | 下身 | 外套 | 連身 | 鞋履 | 包袋 | 配件",
  "subCategory": "細項分類，例如：襯衫、T恤、針織衫、牛仔褲、西裝褲、風衣、運動鞋、托特包",
  "seasons": ["從 春、夏、秋、冬 中選擇適合的季節，可複選"],
  "styles": ["1~3個風格標籤，例如：簡約、日系、商務休閒、運動、法式、復古"],
  "occasions": ["1~3個場合標籤，例如：日常、上班、約會、運動、正式"],
  "material": "推測材質，例如：純棉、針織、丹寧、亞麻、皮革、聚酯纖維",
  "notes": "25字以內的版型與細節特徵描述，供後續純文字穿搭推理使用"
}`;

  return executeWithFallback<GarmentTags>(prompt, {
    base64: imageBase64,
    mimeType,
  });
}

export async function recommendOutfits(
  context: OutfitPromptContext
): Promise<OutfitSuggestion[]> {
  const lockedNote = context.lockedGarmentId
    ? `【強制指定單品】：每一套穿搭都必須包含 id="${context.lockedGarmentId}" 這件單品，並從其他單品中挑出最適合的搭配。`
    : '';

  const commuteNote =
    context.commuteMode === 'scooter'
      ? '【通勤模式：騎機車】需考慮迎風體感較低、防風外套或薄防曬外套、下身好跨坐不易捲入車輪或弄髒（優先褲裝或中長好活動單品）。'
      : '【通勤模式：不騎車（步行／大眾運輸）】需考慮室內冷氣房與室外溫差（洋蔥式）、步行舒適度。';

  const prompt = `你是一位擅長 Quiet-Luxury 極簡風格的個人造型師。請根據以下條件，從使用者的衣櫃 JSON 中挑選出 3 套截然不同且協調的穿搭組合。

天氣摘要：${context.weatherSummary}
場合：${context.occasion}
${commuteNote}
${lockedNote}
近期已穿過的單品 ID（盡量避免重複）：${JSON.stringify(context.recentGarmentIds)}

使用者衣櫃單品清單（JSON）：
${JSON.stringify(context.compactCloset)}

請嚴格回傳 JSON 格式（一個物件包含 outfits 陣列，共 3 套，繁體中文）：
{
  "outfits": [
    {
      "title": "簡短有質感的穿搭命名，例如「俐落米黑通勤層次」",
      "garmentIds": ["從上方衣櫃挑選的真實 uuid 字串，每套至少包含上衣+下身(或連身)+鞋履，視天氣加外套或包袋配件"],
      "reasoning": "35~60字說明為何這樣搭適合今天的天氣、通勤模式與場合，語氣精練溫潤",
      "tags": ["2~3個簡短標籤，例如：防風、顯高、簡約"]
    }
  ]
}`;

  const result = await executeWithFallback<{ outfits: OutfitSuggestion[] }>(prompt);
  return result.outfits || [];
}

export async function conversationalSearch(
  query: string,
  compactCloset: CompactGarment[]
): Promise<SearchResult> {
  const prompt = `你是個人極簡衣櫃的 AI 造型師助理。使用者正在搜尋衣櫃裡的衣服，請根據他的自然語言描述，從衣櫃 JSON 中挑出最符合的單品（最多 8 件），並給出一句簡潔親切的回覆（繁體中文）。

使用者查詢：「${query}」

衣櫃單品清單（JSON）：
${JSON.stringify(compactCloset)}

請嚴格回傳 JSON：
{
  "garmentIds": ["符合條件的真實 uuid 陣列，依適合度排序"],
  "reply": "50字以內的造型師簡評與挑選理由"
}`;

  return executeWithFallback<SearchResult>(prompt);
}
