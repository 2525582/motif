# MOTIF — THE CREATIVE COLLECTION
## WEBSITE MASTER SPECIFICATION
Version 1.0 / 2026.12

> 2026-12-16にぱすから受領した正式な基本仕様の記録。勝手に変更しない。
> 既存サイトの丸パクリ禁止。参考は完成度・情報設計・演出の考え方のみ。
> Muse担当：実装・記録・動作検証。コード前に仕様整理を報告する。

## 01. PROJECT OVERVIEW
- Project Name: MOTIF / Subtitle: THE CREATIVE COLLECTION
- Concept: オリジナルキャラクター・画像・画像生成プロンプトを収集、整理、検索、閲覧できる総合クリエイティブアーカイブ。単なる展示やプロンプト集ではなく、3種類の創作素材が相互に繋がることが最大の特徴。
- Main Collections: 1) CHARACTER ARCHIVE 2) PROMPT LIBRARY 3) VISUAL ARCHIVE
- Target: 誰でも閲覧できる公開サイト。スマホとPC対応、主環境はスマホ。画像やコンテンツは後から追加可能。

## 02. DESIGN DIRECTION
- Design Concept: DARK LUXURY × GRAPH PAPER × EDITORIAL
- Colors: Main Background #101114 / Surface #191B20 / Border #292C34 / Signal Red #D83C46 / Signal Blue #4778D2 / Paper White #F1F0EC
- Visual Rules: ダーク基本。方眼紙・グラフ用紙モチーフ背景。赤と青をアクセント。英字ロゴ中心のブランドデザイン。細い罫線、座標、管理番号、ページ番号を活用。ページにより余白と情報密度を使い分ける。画像ページはビジュアルを大胆に、探すページは検索性と一覧性を優先。
- Category Colors: CHARACTER=RED / PROMPT=BLUE / VISUAL=SILVER・WHITE

## 03. SITE STRUCTURE
- Main Navigation: HOME / CHARACTERS / PROMPTS / VISUALS / DISCOVERY / ABOUT
- Common Navigation: SEARCH / FAVORITES / MENU
- HOME: HERO / ARCHIVE INDEX / FEATURED COLLECTION / LATEST ADDITIONS / DISCOVER / CROSS REFERENCE / ABOUT MOTIF / FOOTER
- CHARACTER ARCHIVE: CHARACTER INDEX / CHARACTER DETAIL / SERIES INDEX / TAG INDEX
- PROMPT LIBRARY: PROMPT INDEX / PROMPT DETAIL / CATEGORY INDEX / TAG INDEX
- VISUAL ARCHIVE: VISUAL INDEX / VISUAL DETAIL / SERIES INDEX / TAG INDEX
- OTHER: GLOBAL SEARCH / FAVORITES / RANDOM DISCOVERY / DISCOVERY ROOM / COLLECTIONS / ABOUT / CREDITS

## 04. CHARACTER ARCHIVE
- Index表示: Character Image / Name / ID / Series / Tags
- Index機能: 名前検索、シリーズ検索、タグ検索、属性フィルター、新着順、名前順、ランダム表示
- Detail表示: メインビジュアル、名前、管理番号、プロフィール、外見、性格、設定、関連キャラクター、関連イラスト、関連プロンプト
- 既存のオリジナルキャラクターを掲載できる構造にする。

## 05. PROMPT LIBRARY
- Categories: HAIR / EYES / OUTFIT / BACKGROUND / POSE / EXPRESSION / ACCESSORY / LIGHTING / EFFECT / STYLE / NEGATIVE PROMPT / OTHERS
- Index機能: キーワード検索、カテゴリ検索、タグ検索、お気に入り、コピー、並び替え
- Detail表示: タイトル、カテゴリ、英文プロンプト全文、日本語説明、使用例画像、関連キャラクター、関連画像、関連プロンプト
- Copy: 全文コピー、コピー完了表示、複数プロンプトのまとめコピー

## 06. VISUAL ARCHIVE
- Index表示: 非対称グリッド、大型メイン画像、小型サムネイル、シリーズ別、カテゴリ別
- Index機能: 画像検索、タグ検索、シリーズ分類、お気に入り、ランダム表示
- Detail: 大きな画像、タイトル、説明、カテゴリ、タグ、関連キャラクター、関連プロンプト
- 画像素材は完成後にも追加できるようにする。

## 07. CROSS REFERENCE
- MOTIFの中心的な独自機能。キャラクター・画像・プロンプトを相互に関連付ける。
- 例: CHARACTER A → 関連衣装プロンプト → 関連背景プロンプト → 使用イラスト → 同シリーズのキャラクター
- 各素材の詳細ページに関連素材を表示。関連付けは固有IDで管理。

## 08. DISCOVERY SYSTEM
- GLOBAL SEARCH: 3アーカイブ横断検索。結果をCHARACTER / PROMPT / VISUALに分類表示。
- FAVORITES: お気に入り素材一覧。
- RANDOM DISCOVERY: ランダム表示。
- DISCOVERY ROOM: キャラクター・画像・プロンプトを組み合わせて新しい素材を発見できる専用ページ。
- COLLECTIONS: テーマ別に複数素材をまとめて表示。
- TAG INDEX: 同じタグの素材を横断表示。
- RECENTLY VIEWED: 最近閲覧した素材を表示。

## 09. ANIMATION & TRANSITION SYSTEM
- MOTIF独自の演出体系。参考サイトのデザイン、レイアウト、アニメーションをそのまま複製しない。
- INITIALIZATION: 暗い背景 → 赤い点 → 方眼状の線が広がる → 青い座標線が交差 → MOTIFロゴ中央出現 → サブタイトル → ホームへ移行。
- PAGE TRANSITION: 黒パネルが覆う → ページ番号とタイトル → 赤と青のライン交差 → パネルが開く → コンテンツが順番に表示。
- ARCHIVE RETURN: 現在ページ縮小 → 方眼オーバーレイ → 赤ラインが横切る → 前ページ再表示 → 前のスクロール位置復元。
- CARD REVEAL: カードが順番に表示。
- IMAGE REVEAL: 画像が拡大状態から自然に定位置へ展開。
- SCANNING EFFECT: 細いスキャンラインが横切る。
- MICRO INTERACTION: ボタンホバー、コピー完了、お気に入り登録、検索パネル展開、フィルター切り替え。
- Requirements: スマホで滑らか。操作不能になるほど長くしない。戻る・進む対応。連打で破綻しない。スクロール位置と検索条件を保持。動きを減らす設定に対応。画像読み込み中もレイアウトを崩さない。

## 10. DATA MANAGEMENT
- データファイルを編集して更新する方式。
- Required Data: characters.json / prompts.json / visuals.json / collections.json / tags.json
- Data Rules: 各素材に固有ID。関連素材はIDで紐付け。画像パスをデータに登録。タグは共通管理。カテゴリを後から追加可能。画像未登録の素材にも対応。データが増えても検索・分類が正常に動作。
- Example Character: id CHR-001, name, series, description, appearance, personality, image, tags[], relatedCharacters[], relatedPrompts[], relatedVisuals[]
- Example Prompt: id PRM-001, title, category OUTFIT, prompt, description, tags[], relatedCharacters[], relatedVisuals[]
- Example Visual: id VIS-001, title, image, description, category, tags[], relatedCharacters[], relatedPrompts[]

## 11. TECHNICAL REQUIREMENTS
- 通常の2Dウェブサイト。HTML / CSS / JavaScript基本。スマホ・PC対応。
- GitHub Pages等の静的ホスティングに対応できる構造。データと表示を分離。画像は後から追加可能。
- お気に入りや閲覧履歴はブラウザ内に保存。ページ遷移・ブラウザバック対応。画像の遅延読み込み。表示速度と操作性を重視。
- GitHub Pagesだけでは安全なサーバー管理画面やユーザー投稿機能は提供できない。必要なら別途バックエンド検討。

## 12. IMPLEMENTATION ORDER
- PHASE 01 FOUNDATION: 基本構造、カラーパレット、ロゴ、ヘッダー、フッター、共通レイアウト
- PHASE 02 HOME: HERO、ARCHIVE INDEX、FEATURED、LATEST、DISCOVER
- PHASE 03 ARCHIVES: CHARACTER / PROMPT / VISUAL の INDEX・DETAIL
- PHASE 04 CORE FUNCTIONS: SEARCH、FAVORITES、TAGS、RANDOM DISCOVERY、CROSS REFERENCE、COLLECTIONS
- PHASE 05 ANIMATIONS: INITIALIZATION、PAGE TRANSITION、ARCHIVE RETURN、CARD REVEAL、IMAGE REVEAL、MICRO INTERACTION
- PHASE 06 FINAL POLISH: スマホ最適化、PC最適化、動作確認、表示速度改善、アクセシビリティ確認、データ追加テスト

## 13. ORIGINALITY POLICY
- MOTIFは既存サイトの模倣ではなく独自ブランド。
- 参考から学ぶ: 情報設計の完成度、ページ構成の工夫、世界観の統一、画面遷移の気持ちよさ、コンテンツの見せ方。
- MOTIF独自: ロゴ、色彩、方眼紙モチーフ、レイアウト、タイポグラフィ、アニメーション、アイコン、UIパーツ、コンテンツ構造。
- 参考サイトの画面やコードをそのまま複製しない。

## 14. FINAL PROJECT GOAL
- 実用性と、眺めているだけでも楽しいビジュアル体験を両立した総合クリエイティブアーカイブ。
- MOTIF — THE CREATIVE COLLECTION / CHARACTERS. PROMPTS. VISUALS. / A COLLECTION OF CREATIVE POSSIBILITIES.

## ADDENDUM 2026-12-16（ぱす決定）
- キャラ置き場（CHARACTERS）にはプロンプトも置け、簡単な紹介がある形にする。
- プロンプト置き場（PROMPTS）には、既存のぱす専用プロンプト置き場サイト（PROMPT VAULT、衣装50＋背景50＝100件、画像付き）のプロンプトを丸ごと使う。
- キャラはAFTERIMAGE（https://2525582.github.io/afterimage/）のキャラを全部出す。確認済み内訳：RECORD 001〜015（詩織・棘薔薇・アルマ・ノエル・ABYSS組10人・ヒイロ）＋WANTED 3人（ノース・ルル・アストラル）＝18人。
- ABYSS組10人のプロンプトはABYSSサイト（PIXAI_PROMPTS）に全員分あることを確認済みで、プロンプト含めて載せる。
- ABYSS組以外の8人のプロンプトは、ぱすが後から持ってくる。それまでは未登録として扱える構造にする。
- 背景は白（2026-12-16、ぱす指示でダークから変更）。文字は黒〜濃いグレーで大きく読みやすくし、白地に薄いグレー／淡い青の方眼紙モチーフ、カードは白〜ごく薄いグレー面＋はっきりした境界線とする。赤#D83C46と青#4778D2のアクセント、CHARACTER=赤／PROMPT=青／VISUAL=銀〜グレーは維持する。
