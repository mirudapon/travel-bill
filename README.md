# 🧳 旅遊記帳

以旅程為單位的旅遊記帳 PWA，輕鬆記錄每段旅途中的每筆開銷。

> 本專案使用 [Claude Code](https://claude.ai/claude-code) 開發。

## 功能

- **旅程管理** — 建立多段旅程，設定日期、預算與幣別
- **開銷記錄** — 每筆開銷可分類（餐飲、住宿、交通、購物等 9 大類）
- **預算追蹤** — 即時顯示預算使用進度，超支警示
- **分類統計** — 長條圖呈現各分類花費分佈
- **每日小計** — 依日期分組，一眼掌握每日花費
- **多幣別支援** — TWD、JPY、USD、EUR、KRW、THB、GBP、CNY
- **離線可用** — PWA 架構，安裝後無需網路即可使用
- **資料本地儲存** — 使用 LocalStorage，隱私安全

## 使用方式

啟動本地伺服器後在瀏覽器開啟即可：

```bash
npx http-server
```

手機瀏覽器開啟後可點選「加入主畫面」安裝為 App。

## 技術

- 純 HTML / CSS / JavaScript，無框架相依
- PWA（Service Worker + Web App Manifest）
- LocalStorage 持久化
