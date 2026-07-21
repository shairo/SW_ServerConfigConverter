// server_config.xml の属性定義。UI・パース・出力すべてこの1枚から生成する。
// 配列の順序が、そのまま出力XMLの属性順になる。
//
// def（既定値）は server_config_parameters.md に記載のある項目はその値に合わせている。

const CATEGORIES = [
	{ id: 'server',   label: 'サーバー基本' },
	{ id: 'world',    label: 'ワールド' },
	{ id: 'gameplay', label: 'ゲームプレイ' },
	{ id: 'damage',   label: 'ダメージ・危険' },
	{ id: 'ui',       label: '表示・UI' },
	{ id: 'dlc',      label: 'DLC' },
];

// type: 'bool' | 'int' | 'string' | 'select'
// select は options: [{ value, label }] を持ち、値は数値として出力する。
const SCHEMA = [
	{ key: 'port',                 type: 'int',    def: 25000,  cat: 'server',   label: 'ポート番号' },
	{ key: 'name',                 type: 'string', def: 'Stormworks Server', cat: 'server', label: 'サーバー名' },
	{ key: 'seed',                 type: 'string', def: '0',    cat: 'world',    label: 'ワールドシード', help: 'セーブデータと同じ地形にするには scene.xml の値と一致させること' },
	{ key: 'save_name',            type: 'string', def: 'server_save', cat: 'server', label: 'セーブ名' },
	{ key: 'max_players',          type: 'int',    def: 8,      cat: 'server',   label: '最大プレイヤー数' },
	{ key: 'password',             type: 'string', def: '',     cat: 'server',   label: 'パスワード', help: '空欄でパスワードなし' },
	{ key: 'day_length',           type: 'int',    def: 30,     cat: 'world',    label: '昼の長さ（分）' },
	{ key: 'night_length',         type: 'int',    def: 30,     cat: 'world',    label: '夜の長さ（分）' },
	{ key: 'infinite_resources',   type: 'bool',   def: true,   cat: 'gameplay', label: '資源無限', help: 'ワークベンチでの費用・燃料・鉱石の要求をなくす' },
	{ key: 'unlock_all_islands',   type: 'bool',   def: false,  cat: 'gameplay', label: '全島開放', help: 'すべての拠点を購入済みにする（メニューから戻せない）' },
	{ key: 'settings_menu',        type: 'bool',   def: true,   cat: 'gameplay', label: '設定メニューを表示' },
	{ key: 'base_island',          type: 'string', def: 'data/tiles/island_33_multiplayer_base.xml', cat: 'world', label: '開始拠点タイル' },
	{ key: 'settings_menu_lock',   type: 'bool',   def: false,  cat: 'gameplay', label: '設定メニューをロック' },
	{ key: 'infinite_batteries',   type: 'bool',   def: false,  cat: 'gameplay', label: 'バッテリー無限', help: '部品の電力要求をなくす' },
	{ key: 'infinite_fuel',        type: 'bool',   def: false,  cat: 'gameplay', label: '燃料無限', help: '部品の燃料・空気の要求をなくす' },
	{ key: 'auto_refuel',         type: 'bool',   def: false,  cat: 'gameplay', label: '自動給油' },
	{ key: 'engine_overheating',   type: 'bool',   def: true,   cat: 'gameplay', label: 'エンジンの加熱を再現' },
	{ key: 'ceasefire',            type: 'bool',   def: false,  cat: 'damage',   label: '武器の無力化', help: '有効にすると武器が使用できなくなる（DLC が必要）' },
	{ key: 'infinite_ammo',        type: 'bool',   def: false,  cat: 'gameplay', label: '弾薬無限', help: 'DLC が必要' },
	{ key: 'no_clip',              type: 'bool',   def: true,   cat: 'gameplay', label: 'ノークリップカメラを許可' },
	{ key: 'map_teleport',         type: 'bool',   def: true,   cat: 'gameplay', label: 'マップからのテレポート' },
	{ key: 'vehicle_spawn',        type: 'bool',   def: true,   cat: 'gameplay', label: 'ビークル生成許可', help: '認可プレイヤーのワークベンチ生成を許可' },
	{ key: 'photo_mode',           type: 'bool',   def: true,   cat: 'gameplay', label: 'フォトモード' },
	{ key: 'respawning',           type: 'bool',   def: true,   cat: 'gameplay', label: 'リスポーン許可' },
	{ key: 'cleanup_vehicle',      type: 'bool',   def: true,   cat: 'gameplay', label: 'マップからの車両削除' },
	{ key: 'clear_fow',            type: 'bool',   def: true,   cat: 'gameplay', label: 'マップの霧を解除', help: 'メニューからは元に戻せない' },
	{ key: 'third_person',         type: 'bool',   def: true,   cat: 'gameplay', label: '三人称視点（徒歩）' },
	{ key: 'third_person_vehicle', type: 'bool',   def: true,   cat: 'gameplay', label: '三人称視点（ビークル）' },
	{ key: 'vehicle_damage',       type: 'bool',   def: true,   cat: 'damage',   label: 'ビークルダメージ' },
	{ key: 'player_damage',        type: 'bool',   def: true,   cat: 'damage',   label: 'プレイヤーダメージ' },
	{ key: 'npc_damage',           type: 'bool',   def: true,   cat: 'damage',   label: 'NPCダメージ' },
	{ key: 'aggressive_animals',   type: 'bool',   def: true,   cat: 'damage',   label: '敵対的なモンスターの発生' },
	{ key: 'sea_monsters',         type: 'bool',   def: true,   cat: 'damage',   label: 'シーモンスター' },
	{ key: 'lightning',            type: 'bool',   def: false,  cat: 'damage',   label: '落雷', help: '一定高度のビークルに落雷する' },
	{ key: 'teleport_vehicle',     type: 'bool',   def: true,   cat: 'gameplay', label: 'マップからの車両回収' },
	{ key: 'fast_travel',          type: 'bool',   def: true,   cat: 'gameplay', label: 'ファストトラベル' },
	{ key: 'starting_currency',    type: 'int',    def: 0,      cat: 'gameplay', label: '初期所持金' },
	{ key: 'despawn_on_leave',     type: 'bool',   def: true,   cat: 'gameplay', label: '退出時にキャラクターを消す' },
	{ key: 'map_show_players',     type: 'bool',   def: true,   cat: 'ui',       label: 'マップにプレイヤー表示' },
	{ key: 'map_show_vehicles',    type: 'bool',   def: true,   cat: 'ui',       label: 'マップにビークル表示' },
	{ key: 'show_3d_waypoints',    type: 'bool',   def: true,   cat: 'ui',       label: '3Dウェイポイント表示' },
	{ key: 'show_name_plates',     type: 'bool',   def: true,   cat: 'ui',       label: 'ネームプレート表示' },
	{ key: 'override_weather',     type: 'bool',   def: false,  cat: 'world',    label: '天候を固定', help: '霧・風・雨/雪' },
	{ key: 'override_time',        type: 'bool',   def: false,  cat: 'world',    label: '時刻を固定' },
	{ key: 'override_wind',        type: 'bool',   def: false,  cat: 'world',    label: '風向きを固定' },
	{
		key: 'physics_timestep', type: 'select', def: 0, cat: 'world', label: '物理タイムステップ',
		options: [
			{ value: 0,   label: 'Auto（自動）' },
			{ value: 90,  label: 'Low（低）' },
			{ value: 120, label: 'Medium（中）' },
			{ value: 180, label: 'High（高）' },
		],
	},
	{ key: 'wildlife_enabled',     type: 'bool',   def: true,   cat: 'damage',   label: '野生生物を出現させる' },
	{
		key: 'fish_spawn_rate', type: 'select', def: 1, cat: 'damage', label: '魚の出現量',
		options: [
			{ value: 0, label: '0' },
			{ value: 1, label: '1' },
			{ value: 2, label: '2' },
			{ value: 3, label: '3' },
		],
		help: '0〜3 の4段階。各値が示す量は未確認',
	},
	{ key: 'unlock_components',    type: 'bool',   def: true,   cat: 'gameplay', label: '全パーツ開放', help: '部品の研究を不要にする' },
	{ key: 'component_mods',       type: 'bool',   def: false,  cat: 'gameplay', label: 'パーツMODを許可' },
	{ key: 'dlc_weapons',          type: 'bool',   def: false,  cat: 'dlc',      label: 'Weapons DLC' },
	{ key: 'dlc_arid',             type: 'bool',   def: false,  cat: 'dlc',      label: 'Industrial Frontier (Arid) DLC' },
	{ key: 'dlc_space',            type: 'bool',   def: false,  cat: 'dlc',      label: 'Space DLC' },
];

// 子要素のリスト。kind:'id' は <id value="..."/>、kind:'path' は <path path="..."/>
const LISTS = [
	{ key: 'admins',     tag: 'admins',     kind: 'id',   label: '管理者 Steam ID', help: '1行に1つ' },
	{ key: 'authorized', tag: 'authorized', kind: 'id',   label: '認可プレイヤー Steam ID', help: '1行に1つ' },
	{ key: 'blacklist',  tag: 'blacklist',  kind: 'id',   label: 'ブラックリスト Steam ID', help: '1行に1つ' },
	{ key: 'whitelist',  tag: 'whitelist',  kind: 'id',   label: 'ホワイトリスト Steam ID', help: '1行に1つ' },
	{ key: 'playlists',  tag: 'playlists',  kind: 'path', label: 'プレイリスト（アドオン）パス', help: '1行に1つ' },
	{ key: 'mods',       tag: 'mods',       kind: 'path', label: 'MOD パス', help: '1行に1つ' },
];

/**
 * scene.xml の <difficulty_settings> / <game_mode_settings> にある bool 設定と
 * server_config.xml の属性との対応表。
 *
 * Stormworks は既定値から変更された属性しか scene.xml に書き出さない。
 * そのため「属性が無い＝既定値」であり、def にはその既定値を入れている。
 * def は2つのサンプル（scene.xml / other_scene.xml）で実際に書き出された値の反対。
 * 例: other_scene に third_person="false" があるので、既定値は true。
 *
 * el: 'difficulty' = <difficulty_settings>, 'game_mode' = <game_mode_settings>
 */
const SCENE_BOOLS = [
	// --- difficulty_settings ---
	{ el: 'difficulty', scene: 'third_person',         config: 'third_person',         def: true },
	{ el: 'difficulty', scene: 'third_person_vehicle', config: 'third_person_vehicle', def: true },
	{ el: 'difficulty', scene: 'vehicle_damage',       config: 'vehicle_damage',       def: false },
	{ el: 'difficulty', scene: 'player_damage',        config: 'player_damage',        def: false },
	{ el: 'difficulty', scene: 'npc_damage',           config: 'npc_damage',           def: false },
	{ el: 'difficulty', scene: 'sharks',               config: 'aggressive_animals',   def: false },
	{ el: 'difficulty', scene: 'megalodon',           config: 'sea_monsters',         def: false },
	{ el: 'difficulty', scene: 'auto_refuel',         config: 'auto_refuel',          def: false },
	{ el: 'difficulty', scene: 'fast_travel',          config: 'fast_travel',          def: true },
	{ el: 'difficulty', scene: 'teleport_vehicle',     config: 'teleport_vehicle',     def: true },
	{ el: 'difficulty', scene: 'lightning',            config: 'lightning',            def: false },
	{ el: 'difficulty', scene: 'map_show_players',     config: 'map_show_players',     def: true },
	{ el: 'difficulty', scene: 'map_show_vehicles',    config: 'map_show_vehicles',    def: true },
	{ el: 'difficulty', scene: 'show_3d_waypoints',    config: 'show_3d_waypoints',    def: true },
	{ el: 'difficulty', scene: 'show_name_plates',     config: 'show_name_plates',     def: true },
	// --- game_mode_settings ---
	{ el: 'game_mode',  scene: 'infinite_money',       config: 'infinite_resources',   def: false },
	{ el: 'game_mode',  scene: 'creative_menu',        config: 'settings_menu',        def: false },
	{ el: 'game_mode',  scene: 'host_lock',            config: 'settings_menu_lock',   def: true },
	{ el: 'game_mode',  scene: 'unlock_all_islands',   config: 'unlock_all_islands',   def: false },
	{ el: 'game_mode',  scene: 'infinite_ammo',        config: 'infinite_ammo',        def: false },
	{ el: 'game_mode',  scene: 'no_clip',              config: 'no_clip',              def: false },
	{ el: 'game_mode',  scene: 'dev_goto',            config: 'map_teleport',         def: false },
	{ el: 'game_mode',  scene: 'cleanup_vehicle',      config: 'cleanup_vehicle',      def: false },
	{ el: 'game_mode',  scene: 'clear_fow',            config: 'clear_fow',            def: false },
	{ el: 'game_mode',  scene: 'override_weather',     config: 'override_weather',     def: false },
	{ el: 'game_mode',  scene: 'override_time',        config: 'override_time',        def: false },
	{ el: 'game_mode',  scene: 'override_wind',        config: 'override_wind',        def: false },
	{ el: 'game_mode',  scene: 'infinite_batteries',   config: 'infinite_batteries',   def: false },
	{ el: 'game_mode',  scene: 'infinite_fuel',        config: 'infinite_fuel',        def: false },
	{ el: 'game_mode',  scene: 'ceasefire',            config: 'ceasefire',            def: false },
	{ el: 'game_mode',  scene: 'vehicle_spawning',     config: 'vehicle_spawn',        def: true },
	{ el: 'game_mode',  scene: 'photo_mode',           config: 'photo_mode',           def: true },
	{ el: 'game_mode',  scene: 'respawning',           config: 'respawning',           def: true },
];

// bool 以外で scene から取れるもの。configs に複数書くと同じ値を全部に入れる。
// scene.xml には昼夜の区別が無く day_length しか無いため、夜の長さにも同じ値を使う。
const SCENE_SCALARS = [
	{ el: 'game_mode', scene: 'base_island', configs: ['base_island'], type: 'string' },
	{ el: 'game_mode', scene: 'day_length',  configs: ['day_length', 'night_length'], type: 'int' },
];

// scene.xml の dlc 属性はビットマスク
const DLC_BITS = { dlc_weapons: 1, dlc_arid: 2, dlc_space: 4 };

const SCHEMA_BY_KEY = Object.fromEntries(SCHEMA.map((f) => [f.key, f]));
