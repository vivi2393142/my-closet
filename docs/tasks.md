# Tasks — My Closet 開發任務追蹤

## Phase 0：規格與設計文件（已完成）
- [x] 確立「非 LLM 優先」與「瀏覽為主、助理為輔」架構
- [x] 建立 [STYLE.md](../STYLE.md) 與 [AGENTS.md](../AGENTS.md)
- [x] 建立 [docs/prd.md](./prd.md)、[docs/architecture.md](./architecture.md)、[docs/design-system.md](./design-system.md)
- [x] 建立 GitHub 展示用 [README.md](../README.md)

---

## Phase 1：MVP — 基礎建設與 iPhone PWA 外殼
- [x] 初始化 Vite + React + TypeScript + Tailwind CSS 專案與字體設定（`Newsreader`、`Inter`、`Space Mono`）
- [x] 設定 `vite-plugin-pwa`、iOS `apple-mobile-web-app-capable`、Icon 與 `safe-area-inset` 樣式
- [x] 建立單人存取驗證（Google OAuth `ALLOWED_EMAILS` 白名單 + `APP_ACCESS_KEY` 備援與 JWT Cookie）
- [x] 建立 Supabase Schema（`garments` 含 `pgvector`、`outfit_logs`）與 Storage Bucket
- [x] 建立基礎底部 3 Tab 導覽膠囊（衣櫃 / 穿搭 / 紀錄）與 FAB 快速按鈕骨架

## Phase 2：MVP — 拍照入庫（本地去背 + 向量 + AI 標註）
- [x] 實作瀏覽器端圖片壓縮（Canvas WebP 主圖/縮圖）與主色調提取
- [x] 整合 `@imgly/background-removal` 實作瀏覽器端本地去背（含保留原圖切換選項）
- [x] 整合 `@huggingface/transformers`（CLIP）於瀏覽器端計算 512 維圖片向量
- [x] 實作後端 `/api/ai/_provider.ts` 抽象層與 `/api/ai/tag-garment`（Gemini Flash 免費層）
- [x] 實作入庫確認頁（可微調 AI 標籤）並雙寫至 Supabase 與本地 `IndexedDB`

## Phase 3：MVP — 衣櫃瀏覽、篩選與「以圖找相似」
- [x] 實作 `IndexedDB` Local-First 快取與背景增量同步（確保 < 100ms 秒開）
- [x] 實作 Lookbook 網格（2/3 欄切換）、橫向分類標籤與多條件篩選抽屜
- [x] 實作單品詳情 Bottom Sheet（編輯、刪除、以此單品搭一套、找相似）
- [x] 實作「拍一件找相似」流程：本地計算向量 → `/api/garments/similar`（`pgvector`）回傳 Top 5

## Phase 4：MVP — 智慧穿搭建議（天氣 + 指定單品）
- [x] 整合 Open-Meteo 免費天氣 API（氣溫、體感、風速、降雨）與本地「騎機車 / 不騎車」穿衣提點規則引擎（0 LLM）
- [x] 實作 `/api/ai/recommend-outfits`（精簡衣櫃 JSON + 天氣 + 通勤模式 + 場合 → 3 套搭配）
- [x] 實作可左右滑動切換的穿搭 Lookbook 卡片與「指定單品配一套」流程
- [ ] 部署至 Vercel 並於 iPhone Safari 實機測試「加入主畫面」體驗
- [ ] 建立 Notion 專案維運紀錄（或產出完整 Markdown 供貼入 Notion）：比照 `bus-tracker` 格式記錄線上網址、GitHub Repo、各服務方案與是否自動扣款總表（Vercel / Supabase / Google AI Studio / Google OAuth）、控制台與停用方式、白名單增減步驟、免帳號外部資源（Open-Meteo / IndexedDB）及已實作省額度機制

---

## Phase 2 (Post-MVP)：對話式搜尋與 OOTD 日曆閉環
- [x] 實作 AI 造型師對話抽屜（自然語言搜尋 + 可點擊單品卡片回覆）
- [x] 實作 OOTD 每日穿搭紀錄（一鍵記錄「今日穿這套」、手動補登）
- [ ] 實作穿搭月曆視圖與統計（最常穿 Top 5 / 90 天沉睡單品）
- [x] 實作衣櫃 JSON 匯出／匯入備份與離線佇列優化
- [ ] 實作選填「AI 棚拍重繪（Studio Render）」：呼叫圖像生成 API 將皺摺或實穿照重繪為統一平拍商品圖
- [ ] 補齊真實 iPhone 實機截圖至 `docs/screenshots/` 並更新 `README.md`
