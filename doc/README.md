# 製品間の仕様と SDK

SDK パッケージは 0.2.0、プロジェクトファイル形式は 2.0。パッケージ更新とユーザーファイルの形式変更を別に管理する。

| 所在 | 用途 |
|---|---|
| [rust](../rust/src/lib.rs) | プロジェクト・モジュール・部品の型、ファイル名、スキーム、旧エディターでのメタデータ更新 |
| [typescript](../typescript/index.ts) | デスクトップの型、HUB の下書き受け取り、デスクトップを開くリンク |
| [ModelViewer.tsx](../typescript/ModelViewer.tsx) | GLB と STL の表示。両製品から必要時に読み込む |
| [schemas](../schemas/project.schema.json) | 保存形式。アプリ固有の拡張はルートに保持 |
| [protocols](../protocols/links.json) | Rust と TypeScript で共有する製品間リンクのテスト例 |

## 接続方法

Rust は rust、TypeScript は typescript をローカルパスで参照する。AIR BASE の公開版は sdk サブモジュールに特定のリビジョンを固定する。React、Three.js、lucide-react は利用側が提供する。

## 境界と互換性

- ユーザーの `.airbase/project.json` に UUID、相対パス、依存関係、部品表、確認基準を保存する。旧エディターで紹介情報を更新するときは既存の形式と未知のフィールドを保持する。排他制御とファイルアクセスはアプリが担当する。
- HUB は GitHub の公開 URL を `airbase://open/owner/repo` としてデスクトップに渡す。AIR EDA は `airbase://eda/?folder=...` を使用する。受信側でスキーム、対象、パスを検証し、ユーザーの確認後に開く。
- デスクトップから HUB の `/publish` に渡すフラグメントはタイトルと紹介文だけ。ログイン、公開範囲の選択、投稿は HUB に任せる。
- SDK は製品の起動、MCP の接続権限、GitHub OAuth、SQLite、PostgreSQL の管理を行わない。

## テスト


Docker が使える環境でリポジトリのルートから `make test` を実行する。Rust の保存互換性と TypeScript のリンク仕様を検証する。
