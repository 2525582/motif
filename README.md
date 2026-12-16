# MOTIF — THE CREATIVE COLLECTION

CHARACTERS. PROMPTS. VISUALS.
A COLLECTION OF CREATIVE POSSIBILITIES.

オリジナルキャラクター・画像生成プロンプト・イラストを収集し、固有IDで相互に関連付ける（CROSS REFERENCE）総合クリエイティブアーカイブ。作者：ぱんだ。

## 構成
- `index.html` — 入口（ハッシュルーティング `#/characters/CHR-001` 形式）
- `css/style.css` / `js/app.js` — 表示部分（キャッシュ対策に `?v=` を上げる）
- `data/` — `characters.json` / `prompts.json` / `visuals.json` / `collections.json` / `tags.json`（表示と分離）
- `images/characters/` / `images/prompts/` — 画像素材
- `MASTER_SPEC.md` — 正式仕様 Version 1.0 / 2026.12 ＋追加決定
- `tools/build-data.mjs` — AFTERIMAGE / ABYSS / PROMPT VAULT のローカル原本からデータを再生成（原本は変更しない）
- `tools/validate-data.mjs` — ID重複・壊れた関連・画像欠落の検査（`node tools/validate-data.mjs`）

## データ追加のしかた
1. 画像を `images/characters/` か `images/prompts/` に置く
2. 対応する `data/*.json` に固有ID（CHR-/PRM-/VIS-）で1件追加し、関連素材のIDを書く
3. `node tools/validate-data.mjs` で検査してから公開する

プロンプト未登録キャラは、prompts.jsonに1件追加してキャラの `relatedPrompts` にそのIDを入れると詳細ページに表示される。

## 現在の収録数（2026-12-16 初版）
- CHARACTERS 18（AFTERIMAGE RECORD 001–015 ＋ WANTED 3名。ABYSS組10人は生成プロンプト付き、他8人は未登録）
- PROMPTS 110（PROMPT VAULT 衣装50・背景50 ＋ ABYSSキャラクター10）
- VISUALS 118（キャラクター画像18 ＋ プロンプト使用例100）
