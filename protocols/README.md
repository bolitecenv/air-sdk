# 製品間リンク

[links.json](links.json) はリンクの互換性を照合する入力例です。Rust の `core/tests/contracts.rs` と TypeScript の `links.test.mjs` が同じ例を使います。

| 方向 | 入力 | 受信側の処理 |
|---|---|---|
| HUB → AIR BASE | github → open | 登録済みの作業ツリーを探す。未登録なら Clone を提案 |
| AIR EDA → AIR BASE | folder → eda | 絶対パスをデコードし、確認後に親プロジェクトを開く |
| AIR BASE → HUB | title、description → draft | 投稿フォームに反映。自動公開しない |
