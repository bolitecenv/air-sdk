# AIR design intent v1

プロジェクト直下の `air-design.json` で、設計を生成するツールから組立・接続の意図を受け渡す。既存の project.json とは独立に版を管理する。

- [JSON Schema](../schemas/design.schema.json) と [合成例](../schemas/design.example.json) を参照。Rust では `air_sdk::design::parse` が構造と参照を検証する。ファイルの存在、内容、ハッシュ照合は利用側が担当する。
- version は 1。boards は1〜32件。先頭は main。各搭載位置には固有で安定した ID を付ける。同一の設計を再利用するときは files のパスを共有する。各パスはプロジェクト相対。board は AIR EDA ZIP、mech は機構 JSON、step は基板 STEP、cad は SolidCraft、shell は筐体 STEP、bom は設計 CSV。
- pose は基板下面原点から共通製品座標への変換。右手系で固定軸 X、Y、Z の順に度数で回転し、offset を mm で加算する。occurrence は任意の SolidCraft 親→子経路（例 occ-3-5）。配置未定なら pose に null を指定する。
- constraints の ref は基板内の参照番号。1参照番号に1条件。feature は有効な CAD フィーチャー名、target は表示名。at は基板上の部品原点または取付穴中心の期待製品座標で3要素。axis は x、y、z、xy、xyz のいずれか。tolerance は選択軸での距離の許容値。width は X または Y の開口幅、centerOffset はその軸での開口中心と参照点の差。height と z は開口高さと中心高さ。単位は mm。
- links は最大2000件。固有 ID と kind（cable、mate、signal）、from と to を持つ。両端は別々の基板を指す。pin は REF.PIN、net はその端子のローカルな期待信号名。同名の必要はない。1ピン対に1件を記録する。
- hashes は相対パスから SHA-256 小文字16進文字列への任意の対応表。更新時に再確認したファイルの値のみ変更する。pending は未確定事項の配列。利用側は不明点を明示し、照合できない値を推定で承認しない。
