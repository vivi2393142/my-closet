# Design System: Quiet-Luxury Editorial Lookbook UI

本設計規範改編自根目錄 [STYLE.md](../STYLE.md) 與 `bus-tracker` 設計語言，將 **Editorial-restraint, quiet-luxury** 美學轉化為適合 **iPhone 單手瀏覽、衣物照片為主角** 的個人衣櫃 PWA。

---

## 1. 核心視覺原則 (Visual Philosophy)

- **衣物才是主角，介面徹底安靜**：衣服本身就有豐富的顏色與材質，因此整個 UI 保持高度中性（瓷白底色 ＋ 純白畫框 ＋ 墨黑文字），讓每件去背衣物像精品 Lookbook 雜誌目錄一樣被呈現。
- **瀏覽與按鈕優先，極致呼吸感**：以清楚的網格、橫向標籤、滑動卡片與 Bottom Sheet 完成絕大多數操作；不讓滿版聊天室或花俏特效干擾視覺。
- **單一強調色紀律**：全站僅使用一個飽和強調色 **Oxblood 深酒紅 `#8a2233`**，嚴格限制只出現在關鍵焦點（當前選中分類底線、主要 CTA 按鈕、Eyebrow 標籤、相似度/常穿高亮指標），其餘一律中性色階。
- **零干擾元素**：不使用漸層（No gradients）、不使用第二種強調色、不使用發光特效（No glow）。

---

## 2. 色彩系統 (Color Tokens)

| Token 名稱 | 色碼 | 用途說明 |
| :--- | :--- | :--- |
| `--bg-ground` | `#f5f4f2` | **Cool Porcelain Off-White**（帶冷調的瓷白底色，非暖象牙白），作為全站主背景。 |
| `--bg-surface` | `#ffffff` | 衣物畫框卡片、底部浮動導覽膠囊、Bottom Sheet 抽屜底板。 |
| `--bg-garment-stage` | `#f9f8f6` | 去背衣物在卡片內的柔和展示底色，讓白色衣服也能看清輪廓。 |
| `--ink-primary` | `#17161a` | **Near-Black**，頁面主標題、單品名稱、主要數據。 |
| `--ink-muted` | `#6b6a72` | 次要資訊（副標題、季節/材質標籤、更新時間、空白提示）。 |
| `--border-hairline` | `#e3e1dd` | `1px` / `0.5px` 細緻分隔線、搜尋框與標籤邊線。 |
| `--accent-oxblood` | `#8a2233` | **唯一強調色（Deep Claret / Oxblood）**：選中分類底線、主 CTA 按鈕、Eyebrow 微標籤、相似匹配度高亮。 |
| `--status-neutral` | `#ededeb` | 一般標籤膠囊底色（未選中篩選、季節標籤）。 |

---

## 3. 字體系統 (Three-Face Typography)

透過「字體家族對比 ＋ 字重 ＋ 級距」建立層級，而非依賴花俏的顏色：

1. **Display Serif — `Newsreader`**
   - 用途：頁面大標題（如「My Closet」、「Today's Edit」、「Outfit Log」）、空白狀態主標。
   - 風格：Medium (`500`)、緊緻字距（`-0.02em`），展現精品編輯雜誌質感。
2. **Grotesk Sans — `Inter`（搭配系統繁中黑體 `PingFang TC`）**
   - 用途：單品名稱、篩選按鈕、穿搭理由說明、表單與導覽標籤。
3. **Monospace — `Space Mono`**
   - 用途：**嚴格限定**於大寫 Eyebrow 微標籤（如 `124 ITEMS · CLOSET`、`TAIPEI · 21°C · 10% RAIN`）、日期（`2026.12.04`）、相似百分比（`94% MATCH`）與穿著次數（`WORN 12×`）。

---

## 4. 形狀與陰影語言 (Shape & Elevation)

- **圓角規範**：
  - 按鈕與篩選膠囊：`8px`（`rounded-lg`），維持俐落平坦感。
  - 衣物卡片與穿搭卡片：`12px`（`rounded-xl`）。
  - 底部導覽膠囊：`9999px`（或 `20px` 浮動膠囊，視 safe-area 而定）。
- **招牌「Embedded UI」多層柔陰影（無硬邊框）**：
  ```css
  box-shadow:
    0 2px 3px -1px rgba(0, 0, 0, 0.08),
    0 0 0 0.5px rgba(23, 22, 26, 0.10),
    inset 0 1px 0 rgba(255, 255, 255, 0.9);
  ```

---

## 5. iPhone PWA 佈局與手勢互動規範 (Mobile UX)

1. **Safe Area 與全螢幕**：
   - 頂部預留 `env(safe-area-inset-top)`，底部導覽與 FAB 預留 `env(safe-area-inset-bottom)`。
   - 使用 `100dvh` 防止 iOS Safari 動態工具列跳動。
2. **類原生滑動與轉場手感**：
   - 穿搭推薦採用**水平 Snap 滑動卡片**（`scroll-snap-type: x mandatory` + 彈性減速），左右滑動即可瀏覽 3 套建議。
   - 單品詳情、篩選面板與 AI 造型師助理採用**可下拉關閉的 Bottom Sheet**（支援觸控拖曳阻尼與背景微縮放）。
   - 分類標籤列支援流暢橫向捲動，選中項下方呈現 `2px` `#8a2233` 底線。
3. **快速相機 FAB**：
   - 懸浮於右下角導覽列上方，單手拇指可輕鬆觸及；點擊展開「拍照入庫」與「拍一件找相似」兩顆明確操作。
4. **穿搭頁天氣與通勤切換列**：
   - 頂部卡片以 Monospace Eyebrow 顯示 `TAIPEI · 21°C · WIND 18KM/H · 10% RAIN`，右側放置簡潔的雙段切換膠囊（`騎機車` / `不騎車`），下方以一行高可讀性的 `Inter` / `PingFang TC` 顯示今日穿衣提點文字，不佔過多垂直空間。
5. **Loading 體感優化**：
   - 優先渲染 `IndexedDB` 本地快取，不顯示全螢幕轉圈；去背與向量運算時顯示步驟進度文字（`去背中...` → `提取特徵...` → `AI 建檔中...`），讓等待可預期。
