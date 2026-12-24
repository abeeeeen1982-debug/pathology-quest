# 写メアプリ(学習クエスト 読込問題の入口)

- 写メアプリ: https://script.google.com/macros/s/AKfycbx-Hko1Y5O2vHyg_ifAaBngsaHAdL2hoytUVv9B9ggZBJEZCDLDocSiVQloGVDdCpEA/exec
- GAS エディタ: https://script.google.com/d/11_-yBBQ0zQ5AkSiE9wzUwS_A7VaIItAeGw66lFTN6dZrE9-H5mrs4Dqy/edit
- 写真の保存先: Google ドライブ「学習クエスト_写メ」フォルダ。写真ごとの説明欄に {user, share, subj, memo, at} が入る。
- `Secret.js`(API_KEY)は GitHub に入れない。ほかのPCで使うときは USB 等で渡す。無いまま `clasp push` すると GAS 側の Secret.js が消えるので注意。

## 「アプリ問題更新」と言われたら

1. 未処理の写真を取る: `curl -sL "<写メアプリURL>?api=list&key=<API_KEY>"` → `photos` のうち `q` が 0 のもの。
2. 画像・PDFを取る: `?api=img&id=<id>&key=<API_KEY>`(base64。`mime` が application/pdf ならPDF。PDFはページごとに読む)。読んで問題を作る。
3. `public/gakushu/yomikomi.json` の `items` に足す(1問1件):
   - `id`(重複しない)、`owner`(写真の user)、`share`(写真の share)、`subj`(科目。写真の subj か、内容から判断)
   - `src` = 出典の見出し(例: 「第3章 炎症 ＞ 急性炎症」。写真の見出しを書く)
   - `at` = 問題化した日時(YYYY-MM-DD HH:mm)、`batch` = 今回の更新の日時(同じ回は同じ値。「🆕 最新」に入る)
   - `photo` = 元の写真の id(写メアプリ側で「問題化 n問」と表示される)
   - `q` 問題文、`ch` 選択肢4つ、`a` 正解の番号(0〜3)、`hint`、`ex` 解説
4. `npm run build` → dist を gh-pages に入れて push。
5. 学習クエストでは、owner が自分の問題・share=true の問題・`to`(例 ["001"])に自分の番号がある問題だけが読込問題に出る。
