// The section Files: the places, the open folder, the path to it and the preview. As in src/app/files.rs.

import { appear, button, empty, fill, renew, glyph, h, header } from './kit.js';
import { hills, icon } from './pictures.js';
import * as vita from './vita.js';
import * as words from './words.js';

const collator = new Intl.Collator('en', { numeric: true, sensitivity: 'base' });
const OPENS = ['Picture', 'Sound', 'Film', 'Text'];
const quiet = { preventScroll: true };

/** What the computer of the page can send into a folder: new versions of what is there, and some new files. */
function offersFor(folder, there) {
    const date = '2026-12-27 01:53';
    const old = there
        .filter(({ entry, lock }) => !entry.entries && !lock)
        .slice(0, 2)
        .map(({ name, entry }) => [name, { ...entry, size: entry.size + 210, date }]);
    const places = {
        'ux0:picture': [
            ['Harbour at dawn.png', { size: 1_400, scene: 12, date }],
            ['Night ferry.png', { size: 1_400, scene: 13, date }]
        ],
        'ux0:music': [['Night ferry.mp3', { size: 3_400_000, date }]],
        'ux0:video': [['The mill in winter.mp4', { size: 34_000_000, date }]]
    };
    const other = [
        ['level 41.bin', { size: 24_000_000, date }],
        ['tide tables.txt', vita.textFile('High water\n\n06:12\n18:40\n', date)]
    ];
    const place = Object.keys(places).find((place) => vita.isWithin(folder, place));
    const fresh = (places[place] ?? other).filter(([name]) => !there.some((item) => item.name === name));
    // One that exists and one that is new, so that the question has all of its answers.
    return [...old, ...fresh].map(([name, entry], i) => [name, entry, i === 0 || i === old.length]);
}

export function files(app) {
    // The regions of the section.
    const at = {};
    const view = () => app.state.files;
    const placeOf = (path) =>
        vita.PLACES.filter(([, place]) => vita.isWithin(path, place)).sort((a, b) => b[1].length - a[1].length)[0];
    const asTiles = () => view().tiles.has(placeOf(view().path)[0]);

    /** The entries of the open folder in their order. With `all`, the filter does not count. */
    function items(all) {
        const { path, filter, sort } = view();
        const list = [...vita.find(app.state.tree, path).entries].map(([name, entry]) => {
            const [kind, picture] = vita.kindOf(path, name, entry);
            const known = ['Application', 'Save'].includes(kind) && app.state.apps.find(({ id }) => id === name);
            return { name, entry, kind, picture, known, title: known?.name, lock: vita.lockOf(vita.join(path, name)) };
        });
        const by = {
            name: () => 0,
            size: (a, b) => (a.entry.size ?? 0) - (b.entry.size ?? 0),
            kind: (a, b) => collator.compare(a.kind, b.kind)
        }[sort.by];
        const folders = (a, b) => Boolean(b.entry.entries) - Boolean(a.entry.entries);
        const order = (a, b) => (by(a, b) || collator.compare(a.name, b.name)) * (sort.down ? -1 : 1);
        list.sort((a, b) => folders(a, b) || order(a, b));
        const has = ({ name, title }) => `${name} ${title ?? ''}`.toLowerCase().includes(filter.toLowerCase());
        return all ? list : list.filter(has);
    }

    const chosen = () => items().filter(({ name }) => view().chosen.has(name));
    const single = () => (view().chosen.size === 1 ? chosen()[0] : null);
    const pathOf = ({ name }) => vita.join(view().path, name);
    const isPrivate = (item) => vita.isPrivate(pathOf(item));
    const sizeOf = (list) => vita.count(list.map(({ entry }) => entry));

    /** Why something cannot be done: null when it can, and an empty text without a reason to tell. */
    function why(what) {
        const [one, some] = [single(), chosen()];
        const lock = some.find((item) => item.lock)?.lock ?? null;
        if (what === 'new') return vita.isClosed(view().path) ? words.closed(view().path) : null;
        if (what === 'copy' || what === 'delete' ? !some.length : !one) return '';
        if (what === 'delete' || what === 'rename') return lock;
        if (some.some(isPrivate)) return words.PRIVATE;
        return what === 'copy' || one.entry.entries || OPENS.includes(one.kind) ? null : words.NOT_OPENED;
    }

    // What can be done.

    /** Open a folder. `from` is "back" or "forward" on the way through the folders that were open. */
    function go(path, from) {
        const it = view();
        if (path === it.path || !vita.find(app.state.tree, path)?.entries) return;
        (from === 'back' ? it.forward : it.back).push(it.path);
        if (!from) it.forward = [];
        // The folder that it came from is chosen in the one above.
        const last = vita.parentOf(it.path) === path ? vita.baseOf(it.path) : null;
        Object.assign(it, { path, filter: '', chosen: new Set(last ? [last] : []), at: last, rename: null });
        if (app.state.tab !== 'files' || !app.state.linked) return;
        at.list.replaceChildren();
        update();
        appear(at.list);
    }

    const back = () => view().back.length && go(view().back.pop(), 'back');
    const forward = () => view().forward.length && go(view().forward.pop(), 'forward');
    const up = () => go(vita.parentOf(view().path) ?? view().path);

    function choose(name, { toggle, range } = {}) {
        const it = view();
        if (range && it.at) {
            it.from ??= it.at;
            const list = items().map((item) => item.name);
            const [a, b] = [list.indexOf(it.from), list.indexOf(name)].sort((x, y) => x - y);
            it.chosen = new Set(list.slice(Math.max(0, a), b + 1));
        } else {
            it.from = null;
            if (!toggle) it.chosen = new Set(name == null ? [] : [name]);
            else if (!it.chosen.delete(name)) it.chosen.add(name);
        }
        it.at = name;
        if (app.state.tab === 'files') mark();
    }

    function openOne() {
        const item = single();
        if (!item) return;
        const { entry, name, kind } = item;
        if (entry.entries) return go(pathOf(item));
        if (kind === 'Package') return app.install(vita.PACKAGES[entry.vpk]);
        if (why('open') != null) return app.say(why('open'));
        app.say(words.opened(name));
        const picture = entry.scene != null && h('img', { src: hills(entry.scene), width: 240, height: 136, alt: '' });
        const text = entry.text != null && h('pre', {}, entry.text);
        if (picture || text) app.ask({ title: name, text: [words.opened(name)], extra: picture || text });
    }

    async function erase() {
        const [some, { path }] = [chosen(), view()];
        const names = some.map(({ name }) => name);
        const text = [words.fromFolder(names, path), words.goes(sizeOf(some)), words.UNTIMED];
        if (path === 'ux0:app') text.push(words.ICON_STAYS);
        if ((await app.ask({ title: words.deleteTitle(names), text, yes: 'Delete' })) === 'yes') app.erase(path, names);
    }

    function rename(name) {
        view().rename = name;
        update();
        const field = at.list.querySelector('input');
        field.focus(quiet);
        const folder = vita.find(app.state.tree, vita.join(view().path, name)).entries;
        field.setSelectionRange(0, folder ? name.length : name.replace(/\.[^.]*$/, '').length);
    }

    function finishRename(to) {
        const it = view();
        const from = it.rename;
        const { entries } = vita.find(app.state.tree, it.path);
        const bad = vita.badName(to);
        if (bad) return app.say(words.badName(bad));
        const other = [...entries.keys()].find((name) => name.toLowerCase() === to.toLowerCase());
        if (other && other !== from) return app.say(words.taken(to));
        it.rename = null;
        if (to !== from) {
            // The row has its new name first, so that it does not fade in as a new one.
            at.list.querySelector('input').closest('[role=option]').dataset.name = to;
            entries.set(to, entries.get(from));
            entries.delete(from);
            Object.assign(it, { chosen: new Set([to]), at: to });
            app.say(`${from} is now ${to}.`);
        }
        at.list.focus(quiet);
        update();
    }

    function newFolder() {
        const it = view();
        const { entries } = vita.find(app.state.tree, it.path);
        let name = 'New folder';
        for (let i = 2; entries.has(name); i += 1) name = `New folder ${i}`;
        entries.set(name, vita.newFolder());
        Object.assign(it, { filter: '', chosen: new Set([name]), at: name });
        app.say(`The folder ${name} was created.`);
        rename(name);
    }

    async function send() {
        const { path } = view();
        const picked = await app.pick('Send files', 'Send', offersFor(path, items(true)));
        if (picked.length) app.send(path, picked);
    }

    async function sendFolder() {
        const { path } = view();
        const picked = await app.pick('Send a folder', 'Send', [['marbles', vita.newMarbles(), true]]);
        if (picked.length) app.send(path, picked);
    }

    async function copyPath() {
        const paths = chosen().map(pathOf);
        try {
            await navigator.clipboard.writeText((paths.length ? paths : [view().path]).join('\n'));
            app.say('Copied.');
        } catch {
            // The browser does not allow it, so nothing says that it was copied.
        }
    }

    const copy = () =>
        app.fetch(
            view().path,
            chosen().map(({ name }) => name)
        );

    function chooseAll() {
        view().chosen = new Set(items().map(({ name }) => name));
        mark();
    }

    function countFiles() {
        const some = chosen();
        status(`${words.names(some.map(({ name }) => name))}: ${words.tally(sizeOf(some))}`);
    }

    function pinLine(path) {
        const { pins } = view();
        const act = () => {
            if (pins.includes(path)) pins.splice(pins.indexOf(path), 1);
            else pins.push(path);
            places();
        };
        return [pins.includes(path) ? 'Unpin' : 'Pin to the places', act];
    }

    function more(x, y) {
        const [one, some, { path }] = [single(), chosen(), view()];
        if (!some.length) {
            return app.menu(x, y, [
                ['New folder', newFolder, '', why('new')],
                ['Send files…', send, '', why('new')],
                ['Send folder…', sendFolder, '', why('new')],
                null,
                ['Choose all', chooseAll, 'Ctrl+A', items().length ? null : ''],
                ['Copy the path', copyPath],
                pinLine(path)
            ]);
        }
        app.menu(x, y, [
            one?.kind === 'Package' ? ['Install…', openOne] : ['Open', openOne, 'Enter', why('open')],
            ['Copy to computer…', copy, '', why('copy')],
            null,
            ['Rename', () => rename(one.name), 'F2', why('rename')],
            ['Delete…', erase, 'Del', why('delete'), 'danger'],
            null,
            ['Copy the path', copyPath, 'Ctrl+C'],
            ...(some.some(({ entry }) => entry.entries) ? [['Count the files', countFiles]] : []),
            ...(one?.entry.entries ? [pinLine(pathOf(one))] : [])
        ]);
    }

    // What it looks like.

    function bar() {
        const it = view();
        const tool = (name, icon, act, chosen) => button(name, act, { icon, tool: true, chosen });
        const showAs = (act) => () => {
            it.tiles[act](placeOf(it.path)[0]);
            update();
        };
        const showPreview = () => {
            it.preview = !it.preview;
            mark();
        };
        const openMenu = (event) => {
            const [box, here] = [event.currentTarget, at.bar.closest('.win')].map((node) =>
                node.getBoundingClientRect()
            );
            more(box.left - here.left, box.bottom - here.top);
        };
        fill(
            at.bar,
            at.list,
            button('Copy to computer…', copy, { icon: 'fetch', why: why('copy') }),
            button('Send files…', send, { icon: 'send', why: why('new') }),
            button('New folder', newFolder, { kind: 'roomy', why: why('new') }),
            button('Delete…', erase, { kind: 'danger roomy', why: why('delete') }),
            button('More', openMenu),
            h('span', { class: 'gap' }),
            tool('List', 'list', showAs('delete'), !asTiles()),
            tool('Tiles', 'tiles', showAs('add'), asTiles()),
            tool('Preview', 'picture', showPreview, it.preview)
        );
    }

    function way() {
        const { path, back: before, forward: after } = view();
        const tool = (name, icon, act, may) => button(name, act, { icon, tool: true, why: may ? null : '' });
        const parts = vita.partsOf(path);
        const segments = parts.map((name, i) => {
            const to = parts[0] + parts.slice(1, i + 1).join('/');
            const here = i === parts.length - 1 && 'location';
            return h('button', { type: 'button', 'aria-current': here, 'data-key': to, onclick: () => go(to) }, name);
        });
        const rest = { type: 'button', class: 'rest', 'aria-label': 'Path of the folder', onclick: typePath };
        fill(
            at.way,
            at.list,
            tool('Back', 'back', back, before.length),
            tool('Forward', 'forward', forward, after.length),
            tool('One folder up', 'up', up, parts.length > 1),
            tool('Refresh', 'reload', () => appear(at.list), true),
            tool('Filter', 'search', search, true),
            h('div', { class: 'path' }, segments, h('button', rest))
        );
        const [find, bar] = [...at.way.children].slice(-2);
        find.classList.add('search');
        // The end of a long path is the part that matters.
        requestAnimationFrame(() => (bar.scrollLeft = bar.scrollWidth));
    }

    /** A narrow window has room for the path or for the filter. */
    function search() {
        const on = at.way.parentElement.classList.toggle('searches');
        if (on) at.filter.focus(quiet);
        else filter('');
    }

    function typePath() {
        const field = h('input', { 'aria-label': 'Path of the folder', value: view().path, spellcheck: 'false' });
        at.way.querySelector('.path').replaceChildren(field);
        field.focus(quiet);
        field.select();
        field.addEventListener('blur', way);
        field.addEventListener('keydown', (event) => {
            if (!['Enter', 'Escape'].includes(event.key)) return;
            const to = field.value.trim().replace(/\/+$/, '');
            const there = /^u[xr]0:/.test(to) && vita.find(app.state.tree, to)?.entries;
            if (event.key === 'Enter' && !there) return app.say(`The Vita has no folder ${to}.`);
            at.list.focus(quiet);
            if (event.key === 'Enter') go(to);
        });
    }

    function places() {
        const { path, pins } = view();
        const pinned = pins.map((pin) => [vita.baseOf(pin), pin, 'pin']);
        const all = [...vita.PLACES.slice(0, 7), ...pinned, ...vita.PLACES.slice(7)];
        // The one that is nearest to the open folder.
        const near = all.filter(([, to]) => vita.isWithin(path, to)).sort((a, b) => b[1].length - a[1].length)[0];
        const rows = all.map((place) => {
            const [name, to, icon] = place;
            const set = {
                type: 'button',
                class: icon === 'drive' && icon,
                title: to,
                'data-key': to,
                onclick: () => go(to)
            };
            return h('button', { ...set, 'aria-current': place === near && 'true' }, glyph(icon), h('span', {}, name));
        });
        fill(at.places, at.list, rows);
    }

    function thumb({ entry, known, picture }) {
        const number = entry.icon ?? known?.number;
        if (entry.scene == null && number == null) return glyph(picture);
        return h('img', { src: entry.scene == null ? icon(number) : hills(entry.scene), alt: '', draggable: 'false' });
    }

    function nameField(name) {
        const stop = () => {
            view().rename = null;
            update();
        };
        return h('input', {
            value: name,
            'aria-label': 'New name',
            spellcheck: 'false',
            onkeydown: (event) => {
                event.stopPropagation();
                if (event.key === 'Enter') finishRename(event.target.value);
                if (event.key !== 'Escape') return;
                at.list.focus(quiet);
            },
            // Enter ends it before this. A new list takes the field away too, and then it is another one.
            onblur: (event) => view().rename === name && event.target.isConnected && stop()
        });
    }

    function row(item) {
        const { name, entry, kind, title, lock } = item;
        const size = entry.entries ? '' : words.bytes(entry.size);
        const label = [name, title, kind, size, lock && 'Protected'].filter(Boolean).join(', ');
        return h(
            'div',
            { role: 'option', id: `entry-${name}`, 'data-name': name, 'aria-label': label },
            h('span', { class: 'thumb' }, thumb(item)),
            view().rename === name ? nameField(name) : h('span', { class: 'name' }, name),
            title && h('span', { class: 'title' }, title),
            lock && h('span', { class: 'lock', title: lock }, glyph('lock')),
            h('span', { class: 'size' }, size),
            h('span', { class: 'kind' }, kind)
        );
    }

    function list() {
        const it = view();
        const shown = items();
        const sized = shown.some(({ entry }) => !entry.entries);
        it.chosen = new Set(shown.map(({ name }) => name).filter((name) => it.chosen.has(name)));
        at.list.className = `list ${asTiles() ? 'tiles' : 'rows'} ${sized ? 'sized' : ''}`;
        at.list.setAttribute('aria-label', `Files in ${it.path}`);
        at.list.replaceChildren(...shown.map(row));
        const unfilter = button('Clear the filter', () => filter(''), { kind: 'gold' });
        const sends = button('Send files…', send, { kind: 'gold', why: why('new') });
        const none = it.filter
            ? empty('folder', `No name has ${it.filter} in it.`, '', unfilter)
            : empty('folder', 'The folder is empty.', '', sends);
        at.none.replaceChildren(...(shown.length ? [] : [none]));
        const { by, down } = it.sort;
        const head = (key, name) => {
            const sorted = by === key && (down ? 'down' : 'up');
            const order = sorted ? `, sorted from the ${down ? 'last to the first' : 'first to the last'}` : '';
            const act = () => {
                it.sort = { by: key, down: by === key && !down };
                update();
            };
            const set = { type: 'button', class: key, 'data-key': key, 'data-sorted': sorted, onclick: act };
            return h('button', { ...set, 'aria-label': `Sort by ${name}${order}` }, name);
        };
        at.heads.hidden = asTiles();
        at.heads.classList.toggle('sized', sized);
        fill(at.heads, at.list, head('name', 'Name'), head('size', 'Size'), head('kind', 'Kind'));
    }

    /** Show what is chosen, without a new list. */
    function mark() {
        const it = view();
        for (const node of at.list.children) {
            node.setAttribute('aria-selected', String(it.chosen.has(node.dataset.name)));
            node.classList.toggle('at', it.at === node.dataset.name);
        }
        const node = at.list.querySelector('.at');
        if (node) {
            at.list.setAttribute('aria-activedescendant', node.id);
            // Only the list scrolls, never the page.
            const [top, bottom] = [node.offsetTop, node.offsetTop + node.offsetHeight];
            at.list.scrollTop = Math.min(top, Math.max(at.list.scrollTop, bottom - at.list.clientHeight));
        } else at.list.removeAttribute('aria-activedescendant');
        bar();
        preview();
        status();
    }

    function preview() {
        const it = view();
        at.body.classList.toggle('previews', it.preview);
        const [one, some] = [single(), chosen()];
        const fact = (name, value) => h('p', {}, h('span', { class: 'dim' }, name), ` ${value}`);
        const about = one ? `${it.path} ${one.name}` : '';
        let parts = [glyph('folder'), h('strong', {}, vita.baseOf(it.path)), fact('Kind', 'Folder')];
        if (some.length) {
            const size = words.bytes(sizeOf(some).size);
            parts = [h('strong', {}, `${words.number(some.length)} chosen`), fact('Size', size)];
        }
        if (one) {
            const { entry, name, kind, title } = one;
            parts = [
                thumb(one),
                h('strong', {}, title ?? name),
                title && h('p', {}, name),
                fact('Kind', kind),
                !entry.entries && fact('Size', words.bytes(entry.size)),
                entry.scene != null && fact('Pixels', '240 x 136'),
                kind === 'Package' && button('Install…', openOne, { kind: 'gold' }),
                why('open') == null && button('Open', openOne),
                entry.entries && button('Count the files', countFiles),
                entry.text && h('pre', {}, entry.text)
            ];
        }
        fill(at.preview, at.list, parts);
        if (at.preview.dataset.about !== about) appear(at.preview);
        at.preview.dataset.about = about;
    }

    function status(more) {
        const it = view();
        const [shown, there, some] = [items().length, items(true).length, chosen()];
        const size = some.reduce((sum, { entry }) => sum + (entry.size ?? 0), 0);
        const parts = [
            (it.filter ? `${words.number(shown)} of ` : '') + words.entries(there),
            some.length && words.chosen(some.length, size),
            why('new'),
            more
        ];
        at.status.textContent = parts.filter(Boolean).join('  ·  ');
    }

    function filter(text) {
        view().filter = text;
        update();
    }

    function update() {
        const it = view();
        at.sheet.classList.toggle('away', !app.state.linked);
        // The open folder can be gone.
        while (!vita.find(app.state.tree, it.path)) it.path = vita.parentOf(it.path);
        if (at.filter.value !== it.filter) at.filter.value = it.filter;
        const { scrollTop } = at.list;
        renew(at.list, list);
        at.list.scrollTop = scrollTop;
        way();
        places();
        mark();
    }

    // The keyboard and the pointer.

    function keys(event) {
        if (event.target !== at.list) return;
        const { key } = event;
        const it = view();
        const names = items().map(({ name }) => name);
        const here = names.indexOf(it.at);
        const columns = asTiles() ? getComputedStyle(at.list).gridTemplateColumns.split(' ').length : 1;
        const high = at.list.firstElementChild?.offsetHeight ?? 1;
        const page = Math.max(1, Math.floor(at.list.clientHeight / high) - 1) * columns;
        const steps = { ArrowDown: columns, ArrowUp: -columns, PageDown: page, PageUp: -page, Home: -1e9, End: 1e9 };
        if (columns > 1) Object.assign(steps, { ArrowRight: 1, ArrowLeft: -1 });
        const acts = {
            Enter: openOne,
            F2: () => why('rename') == null && rename(single().name),
            Delete: () => why('delete') == null && erase(),
            Backspace: () => (it.filter ? filter(it.filter.slice(0, -1)) : up()),
            ' ': () => it.at && choose(it.at, { toggle: true }),
            Escape: () => (it.chosen.size ? choose(null) : it.filter ? filter('') : at.list.blur())
        };
        const command = event.ctrlKey || event.metaKey;
        if (command || event.altKey) {
            const act = command ? { a: chooseAll, c: copyPath }[key] : { ArrowUp: up }[key];
            if (!act) return;
            act();
        } else if (steps[key]) {
            const to = here + steps[key];
            // An arrow does not go past an end.
            const next = key.startsWith('Arrow') && !names[to] ? here : Math.max(0, Math.min(names.length - 1, to));
            if (names.length) choose(names[here < 0 ? 0 : next], { range: event.shiftKey });
        } else if (acts[key]) acts[key]();
        else if (/^[\p{L}\p{N}]$/u.test(key)) filter(it.filter + key);
        else return;
        event.preventDefault();
    }

    let finger = false;
    const nameAt = (event) => event.target.closest('[role=option]')?.dataset.name ?? null;

    function clicked(event) {
        const name = nameAt(event);
        if (event.target.tagName === 'INPUT') return;
        // A finger has no double click: a touch on what is chosen opens it.
        finger = event.pointerType === 'touch';
        if (finger && name && single()?.name === name) return openOne();
        choose(name, { toggle: event.ctrlKey || event.metaKey, range: event.shiftKey });
    }

    function asksMenu(event) {
        event.preventDefault();
        const box = at.bar.closest('.win').getBoundingClientRect();
        // The key for the menu has no place of its own.
        const byKey = event.pointerType !== 'touch' && event.button !== 2;
        const name = nameAt(event);
        if (!byKey && !view().chosen.has(name)) choose(name);
        const place = byKey && at.list.querySelector('.at')?.getBoundingClientRect();
        const [x, y] = place ? [place.left + 40, place.bottom] : [event.clientX, event.clientY];
        at.list.focus(quiet);
        more(x - box.left, y - box.top);
    }

    function draw(sheet) {
        const leave = (event) => ['Enter', 'Escape'].includes(event.key) && at.list.focus(quiet);
        const field = { type: 'text', placeholder: 'Filter', 'aria-label': 'Filter', spellcheck: 'false' };
        const list = { class: 'list', role: 'listbox', tabindex: 0, 'aria-multiselectable': 'true' };
        const opens = (event) => !finger && nameAt(event) && openOne();
        Object.assign(at, {
            sheet,
            bar: h('div', { class: 'bar' }),
            way: h('div', { class: 'steps' }),
            filter: h('input', { ...field, oninput: (event) => filter(event.target.value), onkeydown: leave }),
            places: h('div', { class: 'places', role: 'group', 'aria-label': 'Places' }),
            heads: h('div', { class: 'heads' }),
            list: h('div', { ...list, onkeydown: keys, onclick: clicked, ondblclick: opens, oncontextmenu: asksMenu }),
            none: h('div', { class: 'none' }),
            preview: h('div', { class: 'preview', role: 'group', 'aria-label': 'Preview' }),
            status: h('p', { class: 'status' })
        });
        const entries = h('div', { class: 'entries' }, at.heads, at.list, at.none);
        at.body = h('div', { class: 'body' }, at.places, entries, at.preview);
        const away = empty('folder', 'The Vita is not connected.', 'The files appear when the Vita is connected.');
        sheet.append(header('Files', at.bar), h('div', { class: 'way' }, at.way, at.filter), at.body, at.status, away);
        update();
    }

    return { draw, update, go, choose };
}
