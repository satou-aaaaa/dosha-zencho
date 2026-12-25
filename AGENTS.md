# AGENTS.md

土砂の前ぶれ：前ぶれ（水・音やにおい・割れ目）や動き方から、土砂災害（土石流・がけ崩れ・地すべり）を当てる1日5問の学習ゲーム。ふつうの問題は正解のあとに「きっかけは？」（3つ）も選ぶ。気づいたときの動き方など、決まりの問題も出る。`index.html` と `data.js`（問題の種類）を GitHub Pages で公開する。

## 準備（最初に一度）

```bash
bash scripts/setup.sh   # Node.js（版は .nvmrc）を確かめ、検査の依存とブラウザを入れる。何度実行してもよい
```

Claude Code のクラウドセッションでは `.claude/settings.json` のフックが自動で実行する。

## push する前の確認

```bash
node qa/run.mjs   # 問題（13種類×3000問：選び肢・答えは1つ・答えと2段目が出典の決め方どおり・出典）・今日の5問と上級（3年分）・とことん・通しで遊ぶ・続きから・2段目・復習・幅320px・PWA・引き継ぎ・見やすさ（CI の QA と同じ）
```

## このリポジトリの決まり

- 中身は国土交通省「土砂災害と前兆現象の種類」・福岡管区気象台（気象庁）「土砂災害の前兆現象」・内閣府「広報ぼうさい」特集 土砂災害に備える（URL は `data.js` の `SRC`）に書いてあることだけ（2026-12-25 に読んだ。要点は共有フォルダ games/dosha-research.md）。前ぶれは、どの災害の前ぶれかが2つ以上の資料（国交省の表・福岡管区気象台・千葉県）でそろったものだけ。どの災害にも書かれている前ぶれ（山鳴りなど）・資料どうしで食いちがうもの（樹木が傾く）は使わない。前ぶれを足すときも資料を読み、`qa/run.mjs` の表（`SIGN`）にも足す。
- 扱うのは土石流・がけ崩れ・地すべりの前ぶれと動き方、気づいたとき・警戒情報・避難がむずかしいときの動き方だけ。避難の基準の数字は出さない。キキクルよみ・防災の判断（bousai-handan）と重ねない。
- 言い方：遊び方と「このゲームについて」と README に、実際の避難の判断には使わず市町村の避難情報や気象庁などの最新の情報を見ることを置く（QA が見る）。
- 問題は2つの形。災害を選ぶ問題（前ぶれ・動き方。選び肢は3つの災害ぜんぶ）と、決まりの問題（前ぶれさがし・ちがう前ぶれ・行動。選び肢4つ）。ふつうの災害を選ぶ問題は、正解したら2段目「きっかけは？」（3つ）を選ぶ。2回目のヒントはまちがいを消して要点（`key`）も見せる。
- 今日の5問（やさしい2・ふつう2・むずかしい1、種類は重ねない）・上級（むずかしい3、今日のむずかしいと別）は日本時間の日付の種で決まり、だれでも同じ。`Math.random()` は練習・とことんの種だけ。乱数は `sort` の比較の中で引かない。`KINDS`・言い回し・まちがいの選び肢は、足すだけでも過去の日の問題が変わる。公開後は変えず、変えるときは QA の `PINS`・`PINQ` を作り直して理由を PR に書く。`data.js` を変える PR は自動ではマージされない（`hold_paths`）。
- 上級の種類は `hardPick`（`data.js` の部品。shared-workflows `template/parts/data/hardPick.js` の写しで、ここでは直さない）で回して選び、前の日の上級と重ならない（QA が見る）。
- ★はまちがい＋ヒントの数（0で★3・1で★2・2以上で★1）。上級はヒントなし。時間制限なし。
- 好きなだけ遊べる：チケット・ライフ・回数制限・🔒で開くモードを入れない（shared-workflows `routines/game-dev.md` F1〜F7。QA が見る）。とことん（`runs.e`）はまちがえても続き、「ここで降りる」で終わる。
- 1問を深くする：`depth.js` と `qa/depth-check.mjs` は shared-workflows `template/` の写しで、ここでは直さない。自信あり・2段目「きっかけは？」・復習（1→3→7日後）。記録 `dsz-v1`・文字 `dsz-fs`・復習 `dsz-depth`。
- 共有は遊ぶ人が押したときに開くリンクだけ。シェアの文に問題・答えを出さない。感想は Issue フォーム（`.github/ISSUE_TEMPLATE/feedback.yml`）を開くだけ。応援は Ko-fi へのただのリンクだけ。
- 外へ通信しない（CSP の `connect-src 'self'` を広げない）。見やすさ（`<!-- a11y:begin -->`〜`end`・`qa/a11y.mjs`）と引き継ぎ（`transfer.js`・`qa/transfer-check.mjs`）は shared-workflows `template/` の写しで、ここでは直さない。
- 画面の土台は雪よみ（yuki-yomi）から写した（ひな形の部品は `node scripts/new-game.mjs` で入れた）。写し元の言葉が残っていないかを QA が見る。保存の読み直しは共通部品 GameStore（`<!-- store:begin -->`〜`end`。shared-workflows `template/store/store.js` の写しで、ここでは直さない）。
- PWA：画面のファイルを足したら `sw.js` の `SHELL` にも足し、中身を大きく変えたら `CACHE` の版を上げる。アイコンは `node tools/make-icons.cjs`、`og.png` は `node tools/make-og.cjs`。

## 公開

- GitHub Pages は `main` のルート（`/`）を公開する。PR の QA と Secret scan が ✅ になると `automerge.yml` が自動でマージする。止めたいときは下書きにするか、ラベル「自動マージしない」を付ける。
- `sw.js`・`manifest.webmanifest`・`data.js` を変える PR は自動ではマージされない（`hold_paths`）。CodeRabbit のレビューを読み、手でマージする直前に今の head へのレビューを読み直す。CodeRabbit は PR に `@coderabbitai review` とコメントして頼む。

## 共通のきまり

- PR の作り方・マージの仕方は satou-aaaaa/shared-workflows の `routines/pr.md`、全体のきまりは `routines/common.md` に従う。
- CI の部品は shared-workflows の共通部品を呼ぶ。リポジトリ側の .github/workflows には呼び出しと設定値だけを書く。
- Claude 以外の AI・人が作業するときは、shared-workflows の `routines/tool-map.md` と `routines/without-claude.md` を読む。
