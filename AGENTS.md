# AGENTS.md — My Closet 專案開發規範

本檔案為 AI Coding Agent（含 Antigravity）在 `my-closet` 專案中的通用規則與開發指引。

## 1. 專案總覽與常駐文件
本專案為專為 **iPhone Safari PWA** 設計的個人極簡衣櫃管理與穿搭建議應用，強調 **瀏覽與按鈕為主、AI 助理為輔**、Editorial Quiet-Luxury 設計風格、以及 **能不打 LLM 就不打 LLM** 的長期免費架構。

開發與修改前，請優先參閱 `docs/` 下的常駐文件：
- [docs/prd.md](./docs/prd.md)：功能需求規格、核心使用情境與 MVP / Phase 2 範圍
- [docs/architecture.md](./docs/architecture.md)：系統架構、非 LLM vs. LLM 分工表、資料模型與免費服務選型
- [docs/design-system.md](./docs/design-system.md)：色彩 Tokens、三字體系統、Embedded UI 陰影與 iPhone PWA 手勢/互動規範
- [docs/tasks.md](./docs/tasks.md)：開發階段與任務進度追蹤

## 2. 技術棧與環境規範
- **前端**：React + Vite + TypeScript + Tailwind CSS（搭配 `vite-plugin-pwa`）
- **後端代理 (BFF)**：Vercel Serverless Functions（位於 `/api/*`）
- **資料庫與儲存**：Supabase Free Tier（Postgres + `pgvector` + Storage）
- **本地快取**：瀏覽器 IndexedDB（衣櫃中繼資料與縮圖本地快取，確保秒開體驗）
- **瀏覽器端 AI / 影像處理**：`@imgly/background-removal`（本地去背）、Canvas WebP 壓縮與主色提取、`@huggingface/transformers`（本地 CLIP 圖片向量計算）
- **目標平台**：專注 iPhone Safari PWA（`display: standalone`、`safe-area-inset` 適配、類原生滑動手勢），暫不針對 Android 做額外相容處理。

## 3. 核心開發原則：「非 LLM 優先」與「瀏覽為主」
1. **能不用 LLM 就不用 LLM**：
   - 去背、壓縮、取色 → 瀏覽器端本地運算。
   - 以圖找衣櫃相似款 → 本地計算視覺向量 + `pgvector` 餘弦相似度檢索，**0 LLM token**。
   - 多條件篩選、衣櫃統計、OOTD 日曆 → 本地 IndexedDB / SQL 查詢，**0 LLM token**。
   - 即時天氣 → Open-Meteo 免費 API，**0 LLM token**。
   - **僅在兩處呼叫免費 LLM**：(1) 新衣物入庫時的一次性結構化標註；(2) 穿搭組合建議與對話式搜尋。
2. **瀏覽與按鈕為主、助理為輔**：
   - 首頁與主要操作必須透過點擊、滑動與卡片瀏覽即時完成，不把聊天機器人設為主畫面或強迫使用者打字操作。
3. **Provider 抽象化**：
   - 後端 `/api/ai/*` 必須封裝統一的 LLM Provider 介面（預設 Google AI Studio Gemini Flash 免費層，可透過環境變數無痛切換 OpenRouter `:free` 或 Groq），絕不綁死單一付費訂閱。

## 4. 設計與 UI 紀律
- 嚴格遵守 [docs/design-system.md](./docs/design-system.md)（源自 [STYLE.md](./STYLE.md)）：
  - 底色 `#f5f4f2`（Cool Porcelain）、卡片 `#ffffff`、主字 `#17161a`、次要字 `#6b6a72`、分隔線 `#e3e1dd`。
  - **單一強調色**：僅使用 `#8a2233`（Oxblood）於關鍵觸發點（選中標籤底線、主 CTA 按鈕、Eyebrow 標籤、高亮指標）。
  - **三字體系統**：`Newsreader`（Display Serif 標題）、`Inter` + 系統繁中黑體 `PingFang TC`（UI 內文）、`Space Mono`（僅限大寫 Eyebrow、日期、數量與等寬數據）。
  - **禁止事項**：不使用漸層（No gradients）、不使用第二種強調色、不使用發光特效（No glow）、不加入廣告。

## 5. 安全、隱私與配額原則
- **金鑰保護**：`GEMINI_API_KEY`、`SUPABASE_SERVICE_ROLE_KEY`、`APP_ACCESS_KEY`、`GOOGLE_CLIENT_SECRET` 等僅能存於 Vercel 環境變數與 `/api/*` Serverless Functions 中，嚴禁寫入前端程式碼或提交至 Git。
- **單人存取鎖**：所有 `/api/*` 端點（除登入驗證與公開健康檢查外）皆須驗證使用者 Session（Google OAuth 白名單或單一 PIN 碼驗證），防止公開網址遭外部濫用免費額度。

## 6. Git 與工作流程規範
- **Conventional Commits**：所有 commit 訊息必須遵循 Conventional Commits 格式（例如 `docs: ...`、`feat: ...`、`fix: ...`、`chore: ...`、`refactor: ...`）。
- **進度同步**：每完成一個實作階段或重要任務，須同步更新 [docs/tasks.md](./docs/tasks.md) 中的勾選狀態。
