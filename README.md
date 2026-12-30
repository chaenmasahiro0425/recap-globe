<div align="center">

# recap-globe

**Claude CodeかCodexに一言頼むだけで、1年の旅が地球儀の縦動画になります。**

<img src="docs/demo.gif" width="240" alt="見本の動画">

日本語 ・ [English](README.en.md)

</div>

```text
2026年の旅の動画を作って
```

- 旅の記録は **ファイルを入れる** か **APIでつなぐ** の2通り。集めるのも確かめるのもAIがやります
- 1080×1920・60fpsのMP4。InstagramリールやTikTok、Xにそのまま出せます
- 曲つき。プログラムが自分で演奏するオリジナル曲なので、権利の心配がありません
- 動画づくりにAPIキーは不要。追加料金もかかりません

## はじめかた

必要なもの：[Claude Code](https://claude.com/claude-code) か [Codex](https://developers.openai.com/codex)、[Node.js](https://nodejs.org/) 20以上、Google Chrome（Edgeでも可）

**1. 入れる**

```bash
git clone https://github.com/chaenmasahiro0425/recap-globe.git
cd recap-globe
```

**2. Claude Code（`claude`）か Codex（`codex`）を開いて、頼む**

```text
2026年の旅の動画を作って。拠点は東京。日本語で。
```

あとはAIが進めます。スキルが入っているので、設定はいりません。

| 1. 頼む | 2. 確かめる | 3. できあがり |
|:---:|:---:|:---:|
| <img src="docs/step1.png" width="240" alt="AIに頼む"> | <img src="docs/step2.png" width="240" alt="街の一覧"> | <img src="docs/step3.png" width="240" alt="地球儀の動画"> |
| 一言伝えます | 見つかった旅の一覧が出ます。間違いや、公開したくない旅を伝えます | `recap-2026.mp4` ができます |

> **Codexの場合**：途中で「サンドボックスの外で実行してよいか」と聞かれます。動画の書き出しにChromeを使うためです。許可すると進みます。

## 旅の記録の渡し方

どちらか片方で動きます。両方使ってもかまいません。

### 📁 A. ファイルを入れる

`my-trips` フォルダに入れます。ひとつだけでも動きます。

| ファイル | 用意のしかた |
|---|---|
| 📅 **Googleカレンダー**（.ics） | パソコンで カレンダーの設定 → インポート / エクスポート → エクスポート。zipを開いて中の .ics を入れます。Gmailから自動で入った便も読みます |
| 📷 **写真**（JPEG・HEIC） | 位置情報が残っていれば、自動でその街に入ります。ない写真と動画は `my-trips/photos/街の名前/` に入れます。HEICはMacだけ対応 |
| 📍 **Googleマップのタイムライン**（.json） | Android：設定 → 位置情報 → タイムライン → エクスポート<br>iPhone：マップの設定 → タイムラインのデータをエクスポート |
| 📄 **表**（.csv） | `date` と `city` の2列だけ。**帰ってきた日も1行**入れます（[見本](examples/trips.csv)） |

### 🔌 B. APIでつなぐ

| つなぎ方 | 向いている人 |
|---|---|
| **コネクタ / MCP**：Claude CodeやCodexに Googleカレンダー や Gmail をつないでおくと、AIが便名や予約メールを探します | すでにつないでいる人。予約メールまで見られるので、いちばん正確です |
| **カレンダーの非公開URL**：Googleカレンダー（パソコン）の設定 → カレンダー名 → 「iCal形式の非公開URL」を `my-trips/calendar-url.txt` に貼ります | つないでいない人。URLを1行貼るだけです |
| **Google Calendar APIの結果**：`events.list` のJSONを `my-trips/calendar.json` に保存します。そのまま読めます | 自分でAPIを使っている人 |

非公開URLはパスワードと同じです。チャットには貼らず、ファイルに直接書いてください。`my-trips` の中身はGitHubに上がらない設定です。

## AIを使わずに作る

**コマンドで：**

```bash
npm run make -- my-trips --lang ja --list    # 旅の一覧だけ見る
npm run make -- my-trips --lang ja           # 動画を作る
```

15秒の動画で、初回は約1分（衛星画像を読み込むため）、2回目から20秒ほどです（M系Macでの実測）。`npm run make -- --help` で全部の設定が見られます。

**画面で：** `npm start` で開く画面か、**https://chaenmasahiro0425.github.io/recap-globe/** にファイルを落とします。「見本で試す」もここにあります。

<img src="docs/app-ja.png" alt="画面の見本">

## よくある質問

<details><summary><b>写真が動画に出ません</b></summary>

位置情報が消えている写真は、どの街かわからないので入りません。`my-trips/photos/Seoul/` のように街の名前のフォルダに入れてください。画面で作るときは、一覧の「＋写真」から足します。画面ではHEICを映せないので、JPEGで書き出してください。
</details>

<details><summary><b>街が違う・足りない</b></summary>

AIにそのまま伝えてください。`my-trips/trips.json` を直してくれます。このファイルがあるときは、旅程はここに書いた内容だけになります（[見本](examples/trips.json)）。カレンダーには、取り消した便や変更前の便が残っていることがあります。
</details>

<details><summary><b>スマホで使えますか</b></summary>

画面は開きますが、書き出しが重いのでパソコンをおすすめします。
</details>

<details><summary><b>距離は正確ですか</b></summary>

2つの街を結ぶ最短距離の合計です。実際に飛んだ航路とは少し違います。
</details>

<details><summary><b>自分の曲を使いたい</b></summary>

「この曲を使って」とファイルを渡してください。コマンドでは `--music song.mp3` です。使ってよい曲かは各自で確かめてください。
</details>

## プライバシー

- 動画は自分のパソコンの中で作ります。このツールにはアップロード先も解析ツールもありません
- 外との通信は、NASAの衛星画像と、自分で書いたカレンダーURLの読み込みだけです。どのあたりの地図を見たかはNASAのサーバーに伝わります
- **AIに頼むと、AIが読んだ内容（旅の一覧やメールなど）はそのAIの会社に送られます。** 送りたくないときは、上の「AIを使わずに作る」を使ってください
- 動画には行った街と月が出ます。**投稿は帰ってからがおすすめです**

## しくみ

| ファイル | 役割 |
|---|---|
| `.claude/skills/recap-globe/` | AIへの手順書。Codexは `.agents/skills/` から同じものを読む |
| `src/make.js` | フォルダを渡すとMP4を作る。裏でChromeを動かす |
| `web/parse.js` | ファイルから街と日付を取り出し、1本の旅にまとめる |
| `web/engine.js` | 時刻を渡すとその瞬間の絵を描く。再生と書き出しは同じコード |
| `web/beat.js` | 曲を演奏する |
| `web/export.js` | MP4にする（WebCodecs） |

`npm test` で読み取りの試験が走ります。直してほしい所や読めなかったファイルの形式は Issue で教えてください。個人情報は消してからお願いします。

## ライセンス

コードは [MIT](LICENSE)。同梱・利用しているもの：

[MapLibre GL JS](https://github.com/maplibre/maplibre-gl-js)（BSD-3）・[exifr](https://github.com/MikeKovarik/exifr)（MIT）・[mp4-muxer](https://github.com/Vanilagy/mp4-muxer)（MIT）・[flag-icons](https://github.com/lipis/flag-icons)（MIT）・[Bebas Neue](https://fonts.google.com/specimen/Bebas+Neue)（OFL）・衛星画像 NASA Blue Marble（[NASA GIBS](https://earthdata.nasa.gov/gibs)）・国境と都市 [Natural Earth](https://www.naturalearthdata.com/)・空港 [OurAirports](https://ourairports.com/data/)

作った人：[チャエン](https://x.com/masahirochaen)
