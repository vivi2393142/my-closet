# System Architecture — My Closet

本文件定義 `my-closet` 的系統架構、技術選型、**「非 LLM 優先」分工矩陣**、資料庫結構與免費配額控管策略。

---

## 1. 技術選型與免費服務矩陣 (Zero-Cost Stack)

承襲 `bus-tracker` 的單純、集中、好維護原則，全系統以免費方案即可長期穩定運行：

| 層級 | 選型方案 | 免費額度 / 限制 | 決策理由 |
| :--- | :--- | :--- | :--- |
| **託管與部署** | **Vercel (Hobby Plan)** | 100GB 流量 / 月、Serverless Functions | 單一平台託管靜態前端與 `/api/*` BFF，GitHub Push 自動部署，免維運。 |
| **前端框架** | **React + Vite + TypeScript + Tailwind CSS** | NT$ 0 | 輕量、手機首屏極快；搭配 `vite-plugin-pwa` 產出 iOS 獨立 App 體驗。 |
| **資料庫 + 向量 + 圖床** | **Supabase (Free Tier)** | 500MB Postgres（含 `pgvector`）、1GB Storage | 100–300 件衣物 WebP（約 60–90MB）遠低於 1GB 上限；內建 `pgvector` 直接支援相似圖向量檢索。 |
| **本地快取** | **瀏覽器 IndexedDB** | 視裝置空間（數百 MB 以上） | 衣櫃中繼資料與縮圖本地 mirror，達成 < 100ms 秒開與離線瀏覽。 |
| **圖片去背** | **`@imgly/background-removal`** | NT$ 0（瀏覽器端 WASM / WebGPU） | 完全在 iPhone Safari 本地執行，零伺服器費用、零 API 額度消耗。 |
| **圖片向量 (相似搜尋)** | **`@huggingface/transformers` (CLIP / SigLIP)** | NT$ 0（瀏覽器端 ONNX / WebGPU） | 上傳與搜圖時於本地產生 512 維特徵向量，送至 `pgvector` 比對，零 LLM 消耗。 |
| **即時天氣** | **Open-Meteo API** | 完全免費、免 API Key | 提供即時氣溫、體感與降雨機率，直接由前端或 BFF 呼叫。 |
| **Vision / Text LLM** | **Google AI Studio (Gemini Flash Free Tier)**（+ OpenRouter `:free` / Groq 備援） | 免綁信用卡、具 RPM / RPD 免費額度 | 僅於「新衣入庫標註」與「穿搭推理／對話搜尋」呼叫，不依賴個人付費訂閱。 |

> [!NOTE]
> **Supabase Free Tier 休眠提醒**：Supabase 免費專案若連續 7 天完全無請求會暫停（Pause）。日常打開 App 同步或設定一個輕量的 `/api/health` 定時喚醒（如 GitHub Actions 每 5 天 ping 一次）即可維持常駐喚醒。

---

## 2. 「非 LLM 優先」分工矩陣

| 使用者動作 | 實際執行引擎 | 是否呼叫 LLM | 預估延遲 / 成本 |
| :--- | :--- | :---: | :--- |
| 開啟 App 瀏覽衣櫃 | `IndexedDB` 本地快取 + Supabase 背景增量同步 | ❌ 否 | < 100ms / 0 token |
| 拍照去背、壓縮 WebP、取主色 | `@imgly/background-removal` + Canvas API | ❌ 否 | 本地 1–3 秒 / 0 token |
| 標籤／色系／季節／排序篩選 | 本地記憶體 / `IndexedDB` 過濾 | ❌ 否 | < 10ms / 0 token |
| 拍一件衣服找衣櫃相似款 | 本地 CLIP 向量 + Supabase `pgvector` cosine similarity | ❌ 否 | ~1–2 秒 / 0 token |
| 取得今日天氣與騎車/非騎車穿衣提點 | Open-Meteo REST API（含風速/體感）＋ 本地規則引擎 | ❌ 否 | ~200ms / 0 token |
| OOTD 記錄與穿著次數統計 | Supabase Postgres + `IndexedDB` | ❌ 否 | < 100ms / 0 token |
| **新衣物入庫自動打標籤** | **Vision LLM**（Gemini Flash，每件一生僅 1 次） | ✅ 是 | ~1.5 秒 / ~500 tokens |
| **今日穿搭推薦 / 指定單品搭配** | **Text LLM**（傳入精簡衣櫃 JSON，不含圖片） | ✅ 是 | ~1.5 秒 / ~4K tokens |
| **自然語言 / 對話式搜尋** | **Text LLM**（解析條件並回傳匹配的 `garment_ids`） | ✅ 是 | ~1 秒 / ~3.5K tokens |

---

## 3. 系統架構與資料流 (Architecture & Data Flow)

```mermaid
flowchart LR
  PWA["iPhone Safari PWA<br/>(React + IndexedDB + WASM 去背/向量)"] -->|"1. 靜態資源 & API"| BFF["Vercel Serverless Functions<br/>(/api/* Auth + AI Proxy)"]
  PWA -->|"2. 即時天氣"| Meteo["Open-Meteo API"]
  BFF -->|"3. CRUD & pgvector 相似搜尋"| Supa["Supabase<br/>(Postgres + pgvector + Storage)"]
  BFF -->|"4. 入庫標註 & 穿搭推理"| AI["AI Provider 抽象層<br/>(Gemini Free -> OpenRouter/Groq)"]
```

### AI Provider 抽象層設計 (`/api/ai/_provider.ts`)
所有 LLM 呼叫統一經由介面封裝：
- `analyzeGarmentImage(imageBase64, mimeType): Promise<GarmentTags>`
- `recommendOutfits(context: OutfitPromptContext): Promise<OutfitSuggestion[]>`
- `conversationalSearch(query: string, compactCloset: CompactGarment[]): Promise<SearchResult>`

透過環境變數 `AI_PROVIDER=gemini | openrouter | groq` 切換，當主要免費額度觸發 `429` 時可自動 fallback 至備援 Provider，確保長期穩定免費。

---

## 4. 資料庫模型 (Supabase Postgres + `pgvector`)

```sql
create extension if not exists vector;

-- 1. 衣物單品表
create table garments (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  category text not null,          -- 上衣 / 下身 / 外套 / 連身 / 鞋履 / 包袋 / 配件
  sub_category text,               -- 襯衫 / 牛仔褲 / 風衣...
  colors jsonb not null default '[]', -- [{ "hex": "#f5f4f2", "name": "米白" }]
  seasons text[] not null default '{}',
  styles text[] not null default '{}',
  occasions text[] not null default '{}',
  material text,
  notes text,
  image_url text not null,         -- 去背後主圖 (WebP)
  thumb_url text not null,         -- 列表縮圖 (WebP)
  original_url text,               -- 選填：原始照片
  embedding vector(512),           -- CLIP 視覺特徵向量，供相似搜尋使用
  wear_count integer not null default 0,
  last_worn_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 向量檢索索引
create index garments_embedding_idx
  on garments using ivfflat (embedding vector_cosine_ops)
  with (lists = 20);

-- 2. OOTD 穿搭紀錄表
create table outfit_logs (
  id uuid primary key default gen_random_uuid(),
  worn_date date not null default current_date,
  garment_ids uuid[] not null,
  occasion text,
  weather_summary text,            -- e.g. "Taipei 21°C Cloudy"
  memo text,
  created_at timestamptz not null default now()
);
```

---

## 5. 安全性與單人存取控制

1. **Auth Gate**：
   - `/api/auth/*` 提供 Google OAuth（檢查 `ALLOWED_EMAILS` 白名單）或 `APP_ACCESS_KEY` 密碼驗證，簽發 `HttpOnly` + `Secure` + `SameSite=Lax` JWT Cookie。
   - 未通過驗證的所有 `/api/*` 請求一律回傳 `401 Unauthorized`，確保公開部署網址不會被陌生人查看衣櫃或消耗免費 API 額度。
2. **Supabase RLS & Service Role**：
   - 僅由 Vercel Serverless Functions 持有 `SUPABASE_SERVICE_ROLE_KEY` 讀寫資料與產生 Storage Signed URL / 代理上傳，前端不直接暴露資料庫寫入權限。
