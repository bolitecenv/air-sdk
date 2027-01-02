# 製品間の仕様と SDK

SDK パッケージは 0.2.0、プロジェクトファイル形式は 2.0。パッケージ更新とユーザーファイルの形式変更を別に管理する。

| 所在 | 用途 |
|---|---|
| [設計情報 v1](design.md) | 組立位置・機構条件・基板間接続の受け渡し |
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

[Public design index v2](publication.md)

## ツール登録用 air-tool.json v1

公開リポジトリ直下の任意ファイル。契約は [JSON Schema](../schemas/air-tool.schema.json)、HUB での追加検証は [validateTool](../typescript/tool.js)。[分圧計算の実例](https://github.com/bolitecenv/voltage-divider-calculator/blob/e3336baa610c17ddf8ea625288a3ad4fe261cea4/air-tool.json) を参照。

- schemaVersion は 1。name、type、category、license、description、privacy を指定。type は web、download、cli、mcp。web には HTTPS の url が必要。
- description は ja、en、zh-Hans のうち1言語以上、各400文字以内。details は各8000文字以内の Markdown。devices、components、tags は各20件以内。thumbnail はリポジトリ内の相対パス（PNG、JPEG、WebP）。
- privacy.execution は browser、local、server のいずれか。privacy.externalTransmission は入力値を外部に送るかを真偽値で明記する。ファイルは32000バイト以内。掲載申請時はツール情報の JSON を29000文字以内に収める。認証情報や非公開の設計データを含めない。

### v2 オフライン計算関数

v1 の項目に ai を追加し schemaVersion を 2 にする。実装例は [分圧抵抗計算](https://github.com/bolitecenv/voltage-divider-calculator/blob/098fe92f6659db7cd9619df00b59229579dc3236/air-tool.json)。privacy.externalTransmission は false。ai は以下の7項目に限定する。

- runtime は javascript、entrypoint はルートの calculate.mjs、export は calculate。外部依存なし。関数は1個のオブジェクトを受け取って同期的に数値オブジェクトを返す。
- sha256 はモジュールの生バイト列の SHA-256 を小文字16進64桁で記載。モジュールは1〜64000バイト。
- inputs と outputs は英字始まりの変数名から単位文字列へのマップ。それぞれ1〜20項目。examples は input、output の組を1〜5件含む。全項目に有限数が必要。キーの一致は TypeScript パッケージの validateTool で確認できる。

ブラウザと AI で単位が違う場合は画面側で換算する。例では kΩ と mA を表示し、内部では Ω と A を使う。

## 専門エージェント

[air-agent.schema.json](../schemas/air-agent.schema.json) は署名済みリリース内の各役割を表す。schemaVersion 1 の payload に revision と agents を格納し、署名検証後に各要素を読む。execution は client、permissions は public-read のみ。スキル名は既存の skills/list と突き合わせる。役割の定義によって OS や MCP の認可は変わらない。

## Product theme

Edit `typescript/air-theme.css` here. Import `@air/sdk/theme.css` from applications using the SDK. Other products vendor this file during development and verify it byte for byte before release. Keep domain-specific canvas and waveform colors local to the product.
