<div align="center">
  <h1>My Closet</h1>
  <p>專為 iPhone Safari PWA 設計的個人極簡智慧衣櫃與穿搭建議應用</p>
</div>

---

## 畫面預覽

> 開發完成後將補上 iPhone 實機截圖至 `docs/screenshots/`。

<!--
<div align="center">
  <table>
    <tr>
      <td align="center">
        <img src="./docs/screenshots/closet.png" alt="衣櫃 Lookbook 瀏覽" width="240" /><br />
        <sub>衣櫃 Lookbook 瀏覽</sub>
      </td>
      <td align="center">
        <img src="./docs/screenshots/outfits.png" alt="今日天氣與穿搭推薦" width="240" /><br />
        <sub>今日天氣與穿搭推薦</sub>
      </td>
      <td align="center">
        <img src="./docs/screenshots/similar.png" alt="以圖找衣櫃相似款" width="240" /><br />
        <sub>以圖找衣櫃相似款</sub>
      </td>
    </tr>
  </table>
</div>
-->

## 功能特色

- **瀏覽與按鈕為主、助理為輔**：Quiet-Luxury Lookbook 網格介面，點選分類與滑動卡片即可完成日常操作，需要彈性條件時再喚出 AI 造型師
- **拍照入庫（瀏覽器本地去背）**：手機拍照後於瀏覽器端自動去背、壓縮 WebP 與取色（0 LLM 消耗），再由免費 Vision LLM 一次性自動標註分類、季節與風格
- **逛街防撞衫（以圖找衣櫃相似款）**：拍下店內看到的單品，透過本地視覺向量 ＋ `pgvector` 直接比對自己衣櫃內最像的 5 件衣服（0 LLM 消耗）
- **今日天氣與指定單品穿搭**：串接免費 Open-Meteo 氣象 API，依氣溫、降雨機率與場合推薦 3 套搭配，也支援鎖定某件單品請系統搭配其餘單品
- **彈性與對話式搜尋**：支援即時本地關鍵字／標籤篩選，以及自然語言條件搜尋
- **iPhone PWA 極速體驗**：`IndexedDB` 本地優先載入（< 100ms 秒開）、獨立視窗執行、`safe-area-inset` 適配與單人存取鎖

## iPhone 安裝與使用

1. 使用 iPhone Safari 開啟站點 → 分享 → **加入主畫面**
2. 首次開啟依畫面指示完成 Google 帳號白名單登入或存取密碼驗證
3. 點擊右下角相機按鈕即可「拍照入庫」或「找衣櫃相似款」

## Tech Stack

- **Frontend**: React, Vite, TypeScript, Tailwind CSS, `vite-plugin-pwa`, IndexedDB
- **Client-side Vision**: `@imgly/background-removal` (WASM 去背), `@huggingface/transformers` (CLIP 向量)
- **Serverless BFF**: Vercel Functions (`/api/*`)
- **Database & Storage**: Supabase (Postgres + `pgvector` + Storage)
- **Weather & AI**: Open-Meteo API, Google AI Studio (Gemini Flash Free Tier, 可切換 OpenRouter / Groq)

## Documentation

- [PRD 產品需求規格書](./docs/prd.md)
- [系統架構與非 LLM 優先設計](./docs/architecture.md)
- [設計系統與 Mobile UI 規範](./docs/design-system.md)
- [開發任務追蹤](./docs/tasks.md)

## Local Development

```bash
npm install
cp .env.example .env.local
npm run dev
```

## Environment Variables

- `SUPABASE_URL` (required)
- `SUPABASE_SERVICE_ROLE_KEY` (required)
- `AI_PROVIDER` (`gemini` | `openrouter` | `groq`, default `gemini`)
- `GEMINI_API_KEY` (required when `AI_PROVIDER=gemini`)
- `GOOGLE_CLIENT_ID` (optional, for Google OAuth)
- `GOOGLE_CLIENT_SECRET` (optional, for Google OAuth)
- `ALLOWED_EMAILS` (optional, comma-separated whitelist)
- `APP_ACCESS_KEY` (optional, simple passcode fallback)
- `AUTH_JWT_SECRET` (required, session signing secret)
