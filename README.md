# Stormworks server_config.xml コンバータ

セーブデータの `scene.xml` から、専用サーバー用の `server_config.xml` を生成するブラウザツールです。
既存の `server_config.xml` を読み込んで編集・再保存するエディタとしても使えます。

バックエンドはありません。すべてブラウザ内で完結し、ファイルはどこにも送信されません。

## 使い方

1. `scene.xml`（または既存の `server_config.xml`）をドラッグ＆ドロップ
2. 各項目を確認・入力する
3. 「server_config.xml をダウンロード」

入力値は `localStorage` に自動保存され、次回アクセス時に復元されます。

## 出典バッジ

各項目には値の出どころが表示されます。

| バッジ | 意味 |
| --- | --- |
| scene 由来 | 読み込んだ `scene.xml` から取得した値 |
| 設定ファイル由来 | 読み込んだ `server_config.xml` から取得した値 |
| デフォルト | 取得できなかったため既定値 |
| 編集済み | 手で入力した値 |

Stormworks は既定値の属性を `scene.xml` に書き出さないことがあるため、
「デフォルト」の項目は「false と保存されていた」ではなく「不明」を意味します。必要に応じて手で確認してください。

## scene.xml から自動取得される項目

| server_config | scene.xml の出どころ |
| --- | --- |
| `seed` | `<tiles seed>` |
| `starting_currency` | `<game_data currency>` |
| `base_island` | `<game_mode_settings base_island>` |
| `day_length` `night_length` | `<game_mode_settings day_length>`（scene には昼夜の区別が無いため両方に同じ値を入れる） |
| bool 設定（下表） | `<game_mode_settings>` / `<difficulty_settings>` |
| `dlc_weapons` `dlc_arid` `dlc_space` | `<scene dlc>` のビットマスク（1 / 2 / 4） |
| `<playlists>` | `<active_playlists><playlist_name>` |
| `<mods>` | `<active_mods><mod_path>` |

### 省略された設定の扱い

Stormworks は**既定値から変更されていない設定を `scene.xml` に書き出しません**。
bool 設定については「属性が無い＝既定値」と確定できるため、
省略されていても既定値を採用し、**scene 由来**として表示します。

既定値は2つのサンプル（`scene.xml` / `other_scene.xml`）で実際に書き出された値の反対から求めています。
例えば `other_scene.xml` に `third_person="false"` があるので、`third_person` の既定値は `true` です。
対応表は `schema.js` の `SCENE_BOOLS` にあります。

`base_island` や `day_length` のような bool 以外は、省略されると既定値を復元できないため、
属性が無い場合はフォームの既定値のままにします（バッジは「デフォルト」）。

### 名前が異なる設定

| scene.xml | server_config.xml |
| --- | --- |
| `infinite_money` | `infinite_resources` |
| `creative_menu` | `settings_menu` |
| `host_lock` | `settings_menu_lock` |
| `vehicle_spawning` | `vehicle_spawn` |
| `sharks` | `aggressive_animals` |
| `megalodon` | `sea_monsters` |
| `dev_goto` | `map_teleport` |

`auto_refuel` は両方で同じ名前です。
`server_config_parameters.md` には記載がありませんが、`server_config.xml` にも書き出します。

### scene.xml に無い設定

`wildlife_enabled` `fish_spawn_rate` `engine_overheating` `unlock_components` `component_mods`
`despawn_on_leave` `physics_timestep`、および `port` `name` `password` `max_players`
`<admins>` `<authorized>` などは `scene.xml` に対応する属性が無いため手入力です。

`megalodon` はどちらのサンプルにも書き出されていないため、既定値 `false` は
対になる `server_config.xml` の `sea_monsters="false"` から判断しています。

## scene.xml の不正な XML への対応

Stormworks は `<transform 30="-12000" 31="-1.125"/>` のように**数字で始まる属性名**を書き出しますが、
これは XML 仕様では不正で、ブラウザの `DOMParser` は解析を拒否します
（サンプルの scene.xml には該当する `transform` 要素が 5454 個あります）。

そのため `convert.js` の `sanitizeAttributeNames()` で、解析前に属性名だけを `_30` の形にリネームしています。
属性値やテキスト中の `30="..."` を巻き込まないよう、タグの内側／引用符の内側を追跡しながら走査します。
scene.xml は読み取り専用で、`server_config.xml` は別途組み立てるため、この改名は出力に影響しません。

## ローカルでの実行

静的ファイルのみなので、`index.html` をブラウザで開くだけで動作します。

## テスト

`test.html`（変換ロジック）と `test-ui.html`（UI 込みのエンドツーエンド）をブラウザで開くと、
実際のサンプルファイルに対して検証が走り、結果が画面に表示されます。

**テストの実行には `samples/` 以下のファイルが必要です。**
このディレクトリは個人情報を含むため `.gitignore` で除外してあり、リポジトリには入っていません
（後述）。テストを動かす場合は、以下を自分で用意して `samples/` に置いてください。

| ファイル | 入手元 |
| --- | --- |
| `scene.xml` `other_scene.xml` | セーブデータ（設定内容の異なる2つ） |
| `server_config.xml` | 既存のサーバー設定 |
| `server_config_parameters.md` | 設定一覧のドキュメント（`キー="値"  説明` の形式） |

`fetch` でこれらを読むため、`file://` で開く場合はローカルファイルアクセスの許可が必要です。

```
msedge --headless=new --allow-file-access-from-files --dump-dom "file:///.../test-ui.html"
```

主な検証内容は、サニタイザが属性値やテキストを壊さないこと、2種類の scene からの抽出値、
`server_config_parameters.md` の全パラメータを網羅していること、
そして**既存の `server_config.xml` を読み込んで再生成しても元の属性が1つも失われないこと**です。

## GitHub Pages での公開

1. このディレクトリをリポジトリとして push する
2. リポジトリの Settings → Pages → Source を `Deploy from a branch` にし、ブランチ `main` / フォルダ `/ (root)` を選択
3. 数分後に `https://<ユーザー名>.github.io/<リポジトリ名>/` で公開される

開発に使ったサンプル（セーブデータ・既存のサーバー設定・設定一覧のドキュメント）は
`samples/` にまとめ、`.gitignore` で除外しています。
Steam ID やローカルの絶対パスが含まれるため、リポジトリには入れていません。

## ファイル構成

| ファイル | 役割 |
| --- | --- |
| `index.html` | 画面の骨格 |
| `schema.js` | `server_config.xml` の全属性定義。UI・出力順はここから生成される |
| `convert.js` | XML の解析と組み立て（DOM に触らない純粋関数） |
| `app.js` | UI の組み立てと状態管理 |
| `style.css` | スタイル（ライト／ダーク対応） |
| `test.html` `test-ui.html` | テスト（実行には `samples/` が必要） |

対応属性を増やすときは `schema.js` の配列に1行足せば、UI と出力の両方に反映されます。
