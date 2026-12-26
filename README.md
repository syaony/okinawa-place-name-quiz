# 沖縄の地名、読めますか？

漢字を見て読みを答える、全10問の沖縄地名クイズです。答えるたびに正解と、その場所の地図が出ます。

公開先: https://syaony.github.io/okinawa-place-name-quiz/

## 開発

Vite、React、TypeScript で作っています。サーバーやデータベースは使いません。

```sh
npm install
npm run dev    # 開発用サーバー
npm test       # テスト
npm run build  # 公開用ファイルを dist/ に作成
```

`main` ブランチに変更が入ると、GitHub Actions が GitHub Pages に公開します。

## 問題を増やす

1. `scripts/source/quiz.txt` に地名を1行追加します(書式はファイルの先頭にあります)。
2. `npm run data` を実行します。読みと位置は元データから自動で入ります。
3. `npm test` で確認します。

位置データを最新にするときは `npm run data:fetch` のあとに `npm run data` を実行します。

## データの出典

- 読み: 日本郵便の郵便番号データ([posuto](https://github.com/polm/posuto) 2026.12.0 から取得)
- 位置: [Geolonia 住所データ v2](https://github.com/geolonia/japanese-addresses-v2)([CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.ja)、元データはデジタル庁のアドレス・ベース・レジストリ)を加工
- 地図: [国土数値情報(行政区域データ)](https://nlftp.mlit.go.jp/ksj/)(国土交通省)を加工した [スマートニュース メディア研究所の地形データ](https://github.com/smartnews-smri/japan-topography)を使用
