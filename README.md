# Fun School — Let's Make a Sentence!

一款為台灣國小五年級英語課設計的離線互動句型遊戲，內容對應 Super Fun 5 Lesson 4。

## 直接開啟

以 Chrome 或 Edge 開啟 `dist/index.html` 即可遊玩。所有核心程式、插畫與音效都在本地端，不需要登入、伺服器或 API Key。

若瀏覽器限制本機檔案功能，可在專案資料夾啟動簡易靜態伺服器：

```powershell
python -m http.server 8080 --directory dist
```

再開啟 `http://localhost:8080`。

## 操作快捷鍵

- `Space`：隨機抽題
- `Enter`：顯示／隱藏答案
- `F`：全螢幕
- `M`：音效開／關

## GitHub Pages 部署

1. 將專案推送到 GitHub。
2. Repository → Settings → Pages。
3. Source 選擇 `Deploy from a branch`。
4. 若將 `dist` 內容放在儲存庫根目錄，選擇 `main / (root)`；或使用 GitHub Actions 將 `dist` 發布為 Pages artifact。

不需建置工具。英文朗讀使用瀏覽器 Web Speech API，語音可用性取決於裝置與瀏覽器。

