// UI の組み立てと状態管理。
// state.values に現在値、state.source にキーごとの出典('scene'|'default'|'edited')を持つ。

const STORAGE_KEY = 'sw-server-config-converter';

const state = {
	values: {},
	lists: {},
	source: {},
};

function resetState() {
	state.values = {};
	state.lists = {};
	state.source = {};
	for (const field of SCHEMA) {
		state.values[field.key] = field.def;
		state.source[field.key] = 'default';
	}
	for (const list of LISTS) {
		state.lists[list.key] = [];
		state.source[list.key] = 'default';
	}
}

/** 読み込んだファイルの値を state にマージする。 */
function applyExtract({ values, lists }, sourceLabel) {
	for (const [key, value] of Object.entries(values)) {
		if (!SCHEMA_BY_KEY[key]) continue;
		state.values[key] = value;
		state.source[key] = sourceLabel;
	}
	for (const [key, items] of Object.entries(lists)) {
		if (items.length === 0) continue;
		state.lists[key] = items;
		state.source[key] = sourceLabel;
	}
}

// --- 描画 ---

const form = document.getElementById('form');

function badge(key) {
	const src = state.source[key];
	const el = document.createElement('span');
	el.className = 'badge badge-' + src;
	el.dataset.badgeFor = key;
	el.textContent = { scene: 'scene 由来', config: '設定ファイル由来', default: 'デフォルト', edited: '編集済み' }[src];
	return el;
}

function refreshBadge(key) {
	const el = form.querySelector(`[data-badge-for="${key}"]`);
	if (!el) return;
	el.replaceWith(badge(key));
}

function renderField(field) {
	const row = document.createElement('div');
	row.className = 'field field-' + field.type;

	const label = document.createElement('label');
	label.htmlFor = 'f-' + field.key;

	const name = document.createElement('span');
	name.className = 'field-label';
	name.textContent = field.label;
	label.append(name);

	const code = document.createElement('code');
	code.className = 'field-key';
	code.textContent = field.key;
	label.append(code);

	let input;
	if (field.type === 'bool') {
		input = document.createElement('input');
		input.type = 'checkbox';
		input.checked = !!state.values[field.key];
		input.addEventListener('change', () => {
			state.values[field.key] = input.checked;
			state.source[field.key] = 'edited';
			refreshBadge(field.key);
			save();
		});
	} else if (field.type === 'select') {
		input = document.createElement('select');
		for (const opt of field.options) {
			const o = document.createElement('option');
			o.value = String(opt.value);
			o.textContent = opt.label;
			input.append(o);
		}
		// 選択肢に無い値が読み込まれても黙って捨てないよう、その値の選択肢を足す
		const current = String(state.values[field.key]);
		if (!field.options.some((o) => String(o.value) === current)) {
			const o = document.createElement('option');
			o.value = current;
			o.textContent = current + '（規定外の値）';
			input.append(o);
		}
		input.value = current;
		input.addEventListener('change', () => {
			state.values[field.key] = parseInt(input.value, 10) || 0;
			state.source[field.key] = 'edited';
			refreshBadge(field.key);
			save();
		});
	} else {
		input = document.createElement('input');
		input.type = field.type === 'int' ? 'number' : 'text';
		input.value = state.values[field.key] ?? '';
		input.addEventListener('input', () => {
			state.values[field.key] = field.type === 'int'
				? (parseInt(input.value, 10) || 0)
				: input.value;
			state.source[field.key] = 'edited';
			refreshBadge(field.key);
			save();
		});
	}
	input.id = 'f-' + field.key;
	input.dataset.field = field.key;

	// チェックボックスはラベルの前、それ以外は後ろに置く
	if (field.type === 'bool') row.append(input, label, badge(field.key));
	else row.append(label, input, badge(field.key));

	if (field.help) {
		const help = document.createElement('p');
		help.className = 'help';
		help.textContent = field.help;
		row.append(help);
	}
	return row;
}

function renderList(list) {
	const row = document.createElement('div');
	row.className = 'field field-list';

	const label = document.createElement('label');
	label.htmlFor = 'f-' + list.key;
	const name = document.createElement('span');
	name.className = 'field-label';
	name.textContent = list.label;
	label.append(name, badge(list.key));

	const input = document.createElement('textarea');
	input.id = 'f-' + list.key;
	input.rows = 4;
	input.spellcheck = false;
	input.value = (state.lists[list.key] || []).join('\n');
	input.addEventListener('input', () => {
		state.lists[list.key] = input.value.split('\n').map((s) => s.trim()).filter(Boolean);
		state.source[list.key] = 'edited';
		refreshBadge(list.key);
		save();
	});

	const help = document.createElement('p');
	help.className = 'help';
	help.textContent = list.help;

	row.append(label, input, help);
	return row;
}

function render() {
	form.textContent = '';

	for (const cat of CATEGORIES) {
		const fields = SCHEMA.filter((f) => f.cat === cat.id);
		if (fields.length === 0) continue;
		const box = document.createElement('details');
		box.open = true;
		const summary = document.createElement('summary');
		summary.textContent = cat.label;
		box.append(summary);
		const grid = document.createElement('div');
		grid.className = 'grid';
		for (const field of fields) grid.append(renderField(field));
		box.append(grid);
		form.append(box);
	}

	const listBox = document.createElement('details');
	listBox.open = true;
	const listSummary = document.createElement('summary');
	listSummary.textContent = 'プレイヤー権限・アドオン・MOD';
	listBox.append(listSummary);
	for (const list of LISTS) listBox.append(renderList(list));
	form.append(listBox);
}

// --- 永続化 ---

function save() {
	try {
		localStorage.setItem(STORAGE_KEY, JSON.stringify({
			values: state.values, lists: state.lists, source: state.source,
		}));
	} catch (e) {
		// 容量超過などは無視する。保存できなくても動作には支障がない。
	}
}

function load() {
	try {
		const raw = localStorage.getItem(STORAGE_KEY);
		if (!raw) return false;
		const saved = JSON.parse(raw);
		if (!saved || !saved.values) return false;
		Object.assign(state.values, saved.values);
		Object.assign(state.lists, saved.lists || {});
		Object.assign(state.source, saved.source || {});
		return true;
	} catch (e) {
		return false;
	}
}

// --- ステータス表示 ---

const statusEl = document.getElementById('status');

function setStatus(message, kind) {
	statusEl.hidden = false;
	statusEl.className = 'status status-' + kind;
	statusEl.textContent = message;
}

// --- ファイル読み込み ---

function countScene(values, lists) {
	return Object.keys(values).length + Object.values(lists).filter((a) => a.length > 0).length;
}

async function handleFile(file) {
	if (!file) return;
	try {
		const text = await file.text();
		const doc = parseXml(text);
		const rootName = doc.documentElement.nodeName;

		if (rootName === 'scene') {
			const result = extractFromScene(doc);
			applyExtract(result, 'scene');
			render();
			save();
			setStatus(
				`${file.name} を読み込みました。scene から ${countScene(result.values, result.lists)} 項目を取得しています。`,
				'ok',
			);
		} else if (rootName === 'server_data') {
			const result = extractFromConfig(doc);
			applyExtract(result, 'config');
			render();
			save();
			setStatus(`${file.name} を読み込みました。既存の設定を編集できます。`, 'ok');
		} else {
			throw new Error(`対応していない XML です（ルート要素: <${rootName}>）。scene.xml か server_config.xml を指定してください。`);
		}
	} catch (err) {
		setStatus(err.message, 'error');
	}
}

// --- ドラッグ＆ドロップ ---

const dropZone = document.getElementById('drop-zone');
const fileInput = document.getElementById('file-input');

document.getElementById('browse-btn').addEventListener('click', () => fileInput.click());
fileInput.addEventListener('change', () => {
	handleFile(fileInput.files[0]);
	fileInput.value = '';
});

for (const type of ['dragenter', 'dragover']) {
	dropZone.addEventListener(type, (e) => {
		e.preventDefault();
		dropZone.classList.add('is-over');
	});
}
for (const type of ['dragleave', 'drop']) {
	dropZone.addEventListener(type, (e) => {
		e.preventDefault();
		dropZone.classList.remove('is-over');
	});
}
dropZone.addEventListener('drop', (e) => handleFile(e.dataTransfer.files[0]));

// ページ全体へのドロップでブラウザがファイルを開いてしまうのを防ぐ
for (const type of ['dragover', 'drop']) {
	window.addEventListener(type, (e) => {
		if (!dropZone.contains(e.target)) e.preventDefault();
	});
}

// --- 出力 ---

document.getElementById('download-btn').addEventListener('click', () => {
	const xml = buildConfigXml(state.values, state.lists);
	const blob = new Blob([xml], { type: 'application/xml' });
	const url = URL.createObjectURL(blob);
	const a = document.createElement('a');
	a.href = url;
	a.download = 'server_config.xml';
	a.click();
	URL.revokeObjectURL(url);
	setStatus('server_config.xml をダウンロードしました。', 'ok');
});

const previewWrap = document.getElementById('preview-wrap');
document.getElementById('preview-btn').addEventListener('click', () => {
	document.getElementById('preview').textContent = buildConfigXml(state.values, state.lists);
	previewWrap.hidden = false;
	previewWrap.open = true;
	previewWrap.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
});

document.getElementById('reset-btn').addEventListener('click', () => {
	if (!confirm('入力内容をすべて破棄して初期値に戻します。よろしいですか？')) return;
	localStorage.removeItem(STORAGE_KEY);
	resetState();
	render();
	previewWrap.hidden = true;
	setStatus('初期値に戻しました。', 'ok');
});

// --- 起動 ---

resetState();
if (load()) setStatus('前回の入力内容を復元しました。', 'ok');
render();
