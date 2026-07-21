// XML の読み書き。DOM には触らない純粋関数だけを置く。

/**
 * Stormworks は <transform 30="-12000" 31="-1.125"/> のように数字で始まる属性名を書き出すが、
 * これは XML 仕様では不正で DOMParser が解析を拒否する。
 * そこで属性名の位置にあるものだけを `_30` の形にリネームして通す。
 *
 * 単純な正規表現だと属性値やテキスト中の "30=" まで巻き込むため、
 * タグの内側／引用符の内側を追跡しながら走査する。
 * scene.xml は読み取り専用（server_config は別途組み立てる）なので、この改名は出力に影響しない。
 */
function sanitizeAttributeNames(text) {
	const out = [];
	let i = 0;
	const len = text.length;

	while (i < len) {
		const lt = text.indexOf('<', i);
		if (lt === -1) { out.push(text.slice(i)); break; }

		out.push(text.slice(i, lt));
		i = lt;

		// コメント / CDATA / DOCTYPE / 宣言はそのまま通す
		if (text.startsWith('<!--', i)) {
			const end = text.indexOf('-->', i);
			const stop = end === -1 ? len : end + 3;
			out.push(text.slice(i, stop));
			i = stop;
			continue;
		}
		if (text.startsWith('<![CDATA[', i)) {
			const end = text.indexOf(']]>', i);
			const stop = end === -1 ? len : end + 3;
			out.push(text.slice(i, stop));
			i = stop;
			continue;
		}
		if (text.startsWith('<!', i) || text.startsWith('<?', i)) {
			const end = text.indexOf('>', i);
			const stop = end === -1 ? len : end + 1;
			out.push(text.slice(i, stop));
			i = stop;
			continue;
		}

		// 通常のタグ。'<' と要素名（閉じタグの '/' を含む）を書き出す
		out.push('<');
		i++;
		while (i < len && !/[\s>\/]/.test(text[i])) { out.push(text[i]); i++; }

		// 属性の並びを処理する
		while (i < len && text[i] !== '>') {
			if (/\s/.test(text[i])) { out.push(text[i]); i++; continue; }
			if (text[i] === '/') { out.push('/'); i++; continue; }

			// ここが属性名の開始位置
			let name = '';
			while (i < len && !/[\s=>\/]/.test(text[i])) { name += text[i]; i++; }
			out.push(/^\d/.test(name) ? '_' + name : name);

			// '=' と引用符付きの値を、中身に触れずにそのまま写す
			while (i < len && /\s/.test(text[i])) { out.push(text[i]); i++; }
			if (text[i] === '=') {
				out.push('=');
				i++;
				while (i < len && /\s/.test(text[i])) { out.push(text[i]); i++; }
				const quote = text[i];
				if (quote === '"' || quote === "'") {
					const end = text.indexOf(quote, i + 1);
					const stop = end === -1 ? len : end + 1;
					out.push(text.slice(i, stop));
					i = stop;
				}
			}
		}

		if (i < len) { out.push('>'); i++; }
	}

	return out.join('');
}

function parseXml(text) {
	const doc = new DOMParser().parseFromString(sanitizeAttributeNames(text), 'application/xml');
	const err = doc.querySelector('parsererror');
	if (err) throw new Error('XML の解析に失敗しました: ' + err.textContent.trim().split('\n')[0]);
	return doc;
}

function boolAttr(el, name) {
	if (!el || !el.hasAttribute(name)) return undefined;
	return el.getAttribute(name) === 'true';
}

function rawAttr(el, name) {
	if (!el || !el.hasAttribute(name)) return undefined;
	return el.getAttribute(name);
}

/**
 * scene.xml から server_config に移せる値を抜き出す。
 * 戻り値の values に入っているキーが「scene 由来」= 出典バッジの根拠になる。
 *
 * Stormworks は既定値のままの設定を scene.xml に書き出さない。
 * bool 設定については「属性が無い＝既定値」と確定できるので、
 * 省略されていても SCENE_BOOLS の def を採用し、scene 由来として扱う。
 * 一方 base_island / day_length のような bool 以外は既定値を復元できないため、
 * 属性が無い場合は値を入れない（＝フォームの既定値のまま残す）。
 */
function extractFromScene(doc) {
	const scene = doc.documentElement;
	if (!scene || scene.nodeName !== 'scene') {
		throw new Error('これは scene.xml ではないようです（ルート要素が <scene> ではありません）。');
	}

	const values = {};
	const lists = {};
	const gameData = scene.querySelector(':scope > game_data');
	const els = {
		game_mode: gameData && gameData.querySelector(':scope > game_mode_settings'),
		difficulty: gameData && gameData.querySelector(':scope > difficulty_settings'),
	};
	const tiles = scene.querySelector(':scope > tiles');

	for (const entry of SCENE_BOOLS) {
		const v = boolAttr(els[entry.el], entry.scene);
		values[entry.config] = v === undefined ? entry.def : v;
	}

	for (const entry of SCENE_SCALARS) {
		const raw = rawAttr(els[entry.el], entry.scene);
		if (raw === undefined) continue;
		const v = entry.type === 'int' ? (parseInt(raw, 10) || 0) : raw;
		for (const key of entry.configs) values[key] = v;
	}

	const seed = rawAttr(tiles, 'seed');
	if (seed !== undefined) values.seed = seed;

	const currency = rawAttr(gameData, 'currency');
	if (currency !== undefined) values.starting_currency = parseInt(currency, 10) || 0;

	// dlc はビットマスク
	const dlc = rawAttr(scene, 'dlc');
	if (dlc !== undefined) {
		const bits = parseInt(dlc, 10) || 0;
		for (const [key, bit] of Object.entries(DLC_BITS)) values[key] = (bits & bit) !== 0;
	}

	lists.playlists = [...doc.querySelectorAll('active_playlists > playlist_name')]
		.map((el) => el.getAttribute('value')).filter(Boolean);
	lists.mods = [...doc.querySelectorAll('active_mods > mod_path')]
		.map((el) => el.getAttribute('value')).filter(Boolean);

	return { values, lists };
}

/** 既存の server_config.xml を読み込む。こちらは属性がそのまま1対1で対応する。 */
function extractFromConfig(doc) {
	const root = doc.documentElement;
	if (!root || root.nodeName !== 'server_data') {
		throw new Error('これは server_config.xml ではないようです（ルート要素が <server_data> ではありません）。');
	}

	const values = {};
	for (const field of SCHEMA) {
		const raw = rawAttr(root, field.key);
		if (raw === undefined) continue;
		if (field.type === 'bool') values[field.key] = raw === 'true';
		else if (field.type === 'int' || field.type === 'select') values[field.key] = parseInt(raw, 10) || 0;
		else values[field.key] = raw;
	}

	const lists = {};
	for (const list of LISTS) {
		const container = root.querySelector(':scope > ' + list.tag);
		if (!container) continue;
		const attr = list.kind === 'id' ? 'value' : 'path';
		const sel = list.kind === 'id' ? 'id' : 'path';
		lists[list.key] = [...container.querySelectorAll(':scope > ' + sel)]
			.map((el) => el.getAttribute(attr)).filter(Boolean);
	}

	return { values, lists };
}

function escapeXml(str) {
	return String(str)
		.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
		.replace(/"/g, '&quot;').replace(/'/g, '&apos;');
}

/** values + lists から server_config.xml のテキストを組み立てる。 */
function buildConfigXml(values, lists) {
	const attrs = SCHEMA.map((field) => {
		// 値が無いキーは空文字ではなく既定値を書き出す。
		// （読み込んだ server_config に無かった新しい属性などが該当する）
		const v = values[field.key] ?? field.def;
		const out = field.type === 'bool' ? (v ? 'true' : 'false') : String(v);
		return `${field.key}="${escapeXml(out)}"`;
	}).join(' ');

	const lines = ['<?xml version="1.0" encoding="UTF-8"?>', `<server_data ${attrs}>`];

	for (const list of LISTS) {
		const items = (lists[list.key] || []).filter((s) => s.trim() !== '');
		if (items.length === 0) {
			lines.push(`\t<${list.tag}/>`);
			continue;
		}
		lines.push(`\t<${list.tag}>`);
		for (const item of items) {
			lines.push(list.kind === 'id'
				? `\t\t<id value="${escapeXml(item.trim())}"/>`
				: `\t\t<path path="${escapeXml(item.trim())}"/>`);
		}
		lines.push(`\t</${list.tag}>`);
	}

	lines.push('</server_data>', '');
	return lines.join('\n');
}
