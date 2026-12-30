<div align="center">

# recap-globe

**手元のファイルを落とすだけで、1年の旅が地球儀の縦動画になります。**

<img src="docs/demo.gif" width="240" alt="見本の動画">

日本語 ・ [English](README.en.md)

</div>

- **無料・登録なし・APIキーなし**
- **ファイルはブラウザの外に出ません**（アップロードする場所がありません）
- 1080×1920のMP4。InstagramリールやTikTok、Xにそのまま出せます
- 曲つき。ブラウザが自分で演奏するオリジナル曲なので、権利の心配がありません

## 使い方

### ブラウザで開くだけ

**https://chaenmasahiro0425.github.io/recap-globe/**

パソコンのChromeかEdgeで開きます。まず「見本で試す」を押すと、どんな動画になるかわかります。

### 自分のパソコンで動かす

[Node.js](https://nodejs.org/) 20以上が必要です。追加のインストールはありません。

```bash
git clone https://github.com/chaenmasahiro0425/recap-globe.git
cd recap-globe
npm start
```

## 3ステップ

| 1. 落とす | 2. 確かめる | 3. 保存する |
|:---:|:---:|:---:|
| <img src="docs/step1.png" width="240" alt="ファイルを落とす"> | <img src="docs/step2.png" width="240" alt="街の一覧"> | <img src="docs/step3.png" width="240" alt="地球儀の動画"> |
| カレンダーや写真を画面に落とします。混ぜても大丈夫です | 見つかった街の一覧が出ます。公開したくない行は × で消します | 「動画を保存」を押すとMP4ができます |

保存にかかる時間は、30秒の動画で2分ほどです（M系Macでの実測。最初の1回は衛星画像を読み込みます）。

<img src="docs/app-ja.png" alt="画面の見本">

## 読み込めるファイル

ひとつあれば動きます。いちばん簡単なのは **Googleカレンダー** です。

| ファイル | 用意のしかた |
|---|---|
| 📅 **Googleカレンダー**（.ics） | パソコンで カレンダーの設定 → インポート / エクスポート → エクスポート。zipを開いて .ics を落とします。Gmailから自動で入った便も読みます |
| 📷 **写真**（JPEG） | 位置情報が残っている写真を落とします。街を見つけて、その街の場面で写真が開きます |
| 📍 **Googleマップのタイムライン**（.json） | Android：設定 → 位置情報 → タイムライン → エクスポート<br>iPhone：マップの設定 → タイムラインのデータをエクスポート |
| 📄 **表**（.csv） | `date` と `city` の2列だけで動きます（[見本](examples/trips.csv)） |
| 🤖 **それ以外** | メール・メモ・予約サイトなどは、AIに `trips.json` を書いてもらいます（下を見てください） |

## AIに集めてもらう

旅の記録がメールやメモに散らばっているなら、AIに1つのファイルへまとめてもらうのが早いです。

**Claude Code**：このフォルダで開いて「2026年の旅の動画を作りたい」と話しかけます。手順は [スキル](.claude/skills/recap-globe/SKILL.md) として入っています。

**ChatGPTなど**：次の文を貼って、予約メールやメモを渡します。

```text
渡した資料から、2026年の移動を1つのJSONにまとめてください。

{ "trips": [
  { "date": "2026-02-03", "from": "HND", "to": "ICN", "mode": "flight" },
  { "date": "2026-04-04", "from": "Tokyo", "to": "Kyoto", "mode": "train" }
] }

・date は YYYY-MM-DD。日がわからなければ YYYY-MM
・from と to は空港コードか英語の都市名
・mode は flight か train
・キャンセルした便と重複は除く
・資料にない移動は作らない。あいまいなものは最後に質問する
・氏名、予約番号、金額は入れない
```

できた内容を `trips.json` という名前で保存して、画面に落とします。

## よくある質問

<details><summary><b>写真が動画に出ません</b></summary>

iPhoneのHEIC形式は、場所は読めますがブラウザでは映せません。JPEGで書き出してください。LINEなどで送った写真は位置情報が消えているので自動では入りません。一覧の「＋写真」から直接足します。動画も同じです。
</details>

<details><summary><b>街が違う・足りない</b></summary>

一覧の × で消し、下の欄から日付と街を足せます。最後の帰り道は自動で足しているので、帰っていないときは × で消してください。「拠点の街」が違うときは書き換えてください。小さな町は `trips.json` に緯度と経度で書けます（[見本](examples/trips.json)）。
</details>

<details><summary><b>スマホで使えますか</b></summary>

画面は開きますが、書き出しが重いのでパソコンをおすすめします。
</details>

<details><summary><b>距離は正確ですか</b></summary>

2つの街を結ぶ最短距離の合計です。実際に飛んだ航路とは少し違います。
</details>

<details><summary><b>自分の曲を使いたい</b></summary>

保存ボタンの下の「自分の曲を使う」から選べます。使ってよい曲かは各自で確かめてください。
</details>

## プライバシー

- ファイルの読み取りから動画の書き出しまで、すべてブラウザの中で行います。解析ツールも入れていません
- 外との通信は、NASAの衛星画像の読み込みだけです。どのあたりの地図を見たかはNASAのサーバーに伝わります。ファイルの中身は送りません
- 動画には行った街と月が出ます。**投稿は帰ってからがおすすめです**

## しくみ

| ファイル | 役割 |
|---|---|
| `web/parse.js` | ファイルから街と日付を取り出し、1本の旅にまとめる |
| `web/engine.js` | 時刻を渡すとその瞬間の絵を描く。再生と書き出しは同じコード |
| `web/beat.js` | 曲を演奏する |
| `web/export.js` | MP4にする（WebCodecs） |

`npm test` で読み取りの試験が走ります。直してほしい所や読めなかったファイルの形式は Issue で教えてください。個人情報は消してからお願いします。

## ライセンス

コードは [MIT](LICENSE)。同梱・利用しているもの：

[MapLibre GL JS](https://github.com/maplibre/maplibre-gl-js)（BSD-3）・[exifr](https://github.com/MikeKovarik/exifr)（MIT）・[mp4-muxer](https://github.com/Vanilagy/mp4-muxer)（MIT）・[flag-icons](https://github.com/lipis/flag-icons)（MIT）・[Bebas Neue](https://fonts.google.com/specimen/Bebas+Neue)（OFL）・衛星画像 NASA Blue Marble（[NASA GIBS](https://earthdata.nasa.gov/gibs)）・国境と都市 [Natural Earth](https://www.naturalearthdata.com/)・空港 [OurAirports](https://ourairports.com/data/)

作った人：[チャエン](https://x.com/masahirochaen)
