// The sections Apps, Transfers and Set-up. As in src/app/apps.rs, src/app/transfers.rs and src/app/setup.rs.

import { appear, button, empty, fill, renew, glyph, h, header } from './kit.js';
import { icon } from './pictures.js';
import { PACKAGES, isClosed, newMarbles } from './vita.js';
import * as words from './words.js';

const quiet = { preventScroll: true };
const VITASHELL = 'VITASHELL';

async function installOne(app) {
    const offers = Object.values(PACKAGES).map((pack, i) => [pack.file, { size: pack.size }, i === 0]);
    const [picked] = await app.pick('Install a package', 'Open', offers, true);
    if (picked) app.install(Object.values(PACKAGES).find(({ file }) => file === picked[0]));
}

export function apps(app) {
    const at = {};
    const chosen = () => app.state.apps.find(({ id }) => id === app.state.app);

    function choose(id) {
        app.state.app = id;
        if (app.state.tab === 'apps') mark();
    }

    function launch() {
        const { id } = chosen();
        app.state.running = id;
        app.say(`${id} was started.`);
    }

    function quit() {
        const { id } = chosen();
        if (app.state.running === id) app.state.running = null;
        app.say(`${id} was ended.`);
    }

    async function remove() {
        const { state } = app;
        const { id, name } = chosen();
        const text = `${id} is ended and deleted from the Vita. This cannot be undone. Back up its saves first.`;
        const choice = await app.ask({ title: `Remove ${name}?`, text: [text], yes: 'Remove' });
        if (choice !== 'yes' || state !== app.state) return;
        state.apps = state.apps.filter((it) => it.id !== id);
        state.tree.entries.get('ux0:').entries.get('app').entries.delete(id);
        if (state.running === id) state.running = null;
        state.app = null;
        app.say(`${id} was removed.`);
        app.changed();
    }

    function bar() {
        const one = chosen();
        const none = one && app.state.linked ? null : '';
        const stays = one?.id === VITASHELL ? words.VITASHELL_STAYS : none;
        const { appList } = app.state;
        const show = (list) => () => {
            app.state.appList = list;
            update();
        };
        fill(
            at.bar,
            at.list,
            button('Launch', launch, { why: none }),
            button('Quit', quit, { why: none }),
            button('Remove…', remove, { kind: 'danger', why: stays }),
            h('span', { class: 'gap' }),
            button('Install package…', () => installOne(app), { why: app.state.linked ? null : '' }),
            button('Refresh', () => appear(at.list), { icon: 'reload', tool: true, why: app.state.linked ? null : '' }),
            h('span', { class: 'gap' }),
            button('Tiles', show(false), { icon: 'tiles', tool: true, chosen: !appList }),
            button('List', show(true), { icon: 'list', tool: true, chosen: appList })
        );
    }

    function mark() {
        for (const node of at.list.children) {
            node.setAttribute('aria-selected', String(node.dataset.name === app.state.app));
        }
        const node = at.list.querySelector('[aria-selected=true]');
        if (node) {
            at.list.setAttribute('aria-activedescendant', node.id);
            const [top, bottom] = [node.offsetTop, node.offsetTop + node.offsetHeight];
            at.list.scrollTop = Math.min(top, Math.max(at.list.scrollTop, bottom - at.list.clientHeight));
        } else at.list.removeAttribute('aria-activedescendant');
        bar();
    }

    function list() {
        const sorted = app.state.apps.toSorted((a, b) => a.name.toLowerCase().localeCompare(b.name.toLowerCase()));
        const rows = sorted.map(({ id, name, version, number }) =>
            h(
                'div',
                {
                    role: 'option',
                    id: `app-${id}`,
                    'data-name': id,
                    'aria-label': `${name}, ${id}, version ${version}`
                },
                h('span', { class: 'thumb' }, h('img', { src: icon(number), alt: '', draggable: 'false' })),
                h('span', { class: 'name' }, name),
                h('span', { class: 'id' }, id),
                h('span', { class: 'version' }, version)
            )
        );
        at.list.className = `list ${app.state.appList ? 'rows apps' : 'tiles apps'}`;
        at.list.replaceChildren(...rows);
    }

    function keys(event) {
        const names = [...at.list.children].map((node) => node.dataset.name);
        const here = names.indexOf(app.state.app);
        const columns = app.state.appList ? 1 : getComputedStyle(at.list).gridTemplateColumns.split(' ').length;
        const to = {
            ArrowDown: here + columns,
            ArrowUp: here - columns,
            ArrowRight: here + (columns > 1),
            ArrowLeft: here - (columns > 1),
            Home: 0,
            End: names.length - 1
        }[event.key];
        if (event.ctrlKey || event.metaKey || event.altKey) return;
        if (to != null) choose(here < 0 ? names[0] : (names[to] ?? names[here]));
        else if (event.key === 'Enter' && chosen()) launch();
        else if (event.key === 'Escape') at.list.blur();
        else return;
        event.preventDefault();
    }

    function draw(sheet) {
        const nameAt = (event) => event.target.closest('[role=option]')?.dataset.name ?? null;
        const set = { role: 'listbox', tabindex: 0, 'aria-label': 'Apps', onkeydown: keys };
        at.sheet = sheet;
        at.bar = h('div', { class: 'bar' });
        at.list = h('div', {
            ...set,
            onclick: (event) => choose(nameAt(event)),
            ondblclick: (event) => nameAt(event) && launch()
        });
        const away = empty('app', 'The Vita is not connected.', 'The list appears when the Vita is connected.');
        sheet.append(header('Apps', at.bar), at.list, away);
        update();
    }

    function update() {
        at.sheet.classList.toggle('away', !app.state.linked);
        renew(at.list, list);
        mark();
    }

    return { draw, update, choose };
}

export function transfers(app) {
    const at = {};
    const over = ({ step }) => ['done', 'cancelled', 'failed'].includes(step);
    const folder = () => app.state.folder.trim().replace(/\/+$/, '');
    const bad = () => !/^u[xr]0:/.test(folder()) || isClosed(folder());

    async function send(title, offers) {
        const picked = await app.pick(title, 'Send', offers);
        if (picked.length) app.send(folder(), picked);
    }

    const sendFiles = () => {
        const date = '2026-12-27 01:53';
        send('Send files', [
            ['level 41.bin', { size: 24_000_000, date }, true],
            ['settings.ini', { size: 17, date }, true]
        ]);
    };

    function bar() {
        const why = bad() || !app.state.linked ? '' : null;
        fill(
            at.bar,
            at.sheet,
            button('Send files…', sendFiles, { why }),
            button('Send folder…', () => send('Send a folder', [['marbles', newMarbles(), true]]), { why }),
            button('Install package…', () => installOne(app), { why: app.state.linked ? null : '' })
        );
        at.field.toggleAttribute('aria-invalid', bad());
        at.wrong.textContent = bad() ? `This folder cannot be used: ${words.closed(folder() || 'it')}` : '';
        at.clear.disabled = !app.state.transfers.some(over);
    }

    function cancel(work) {
        const ran = work.step === 'runs';
        work.step = 'cancelled';
        app.say(words.cancelled(work.names));
        if (ran) app.retry();
        app.changed();
    }

    function again(work) {
        Object.assign(work, { step: 'waits', part: 0, agreed: false });
        app.retry();
        app.changed();
    }

    /** What a row says about its transfer. */
    function about(work) {
        const { step, found } = work;
        if (step === 'waits') return h('p', { class: 'dim' }, 'Waits');
        if (step === 'exists') return h('p', {}, words.exists(found, work.here));
        if (step === 'done') return h('p', { class: 'dim' }, work.skips || work.more ? work.said : 'Done.');
        if (step === 'cancelled') return h('p', { class: 'dim' }, work.cancelled);
        if (step === 'failed') return h('p', { class: 'fault' }, work.said);
        const line = h(
            'div',
            { class: 'flow', role: 'progressbar', 'aria-label': words.names(work.names) },
            h('i', {})
        );
        return h('div', {}, line, h('p', { class: 'dim' }));
    }

    function rows() {
        const { transfers } = app.state;
        const all = transfers.toReversed().map((work) => {
            const { id, step } = work;
            const end =
                ['runs', 'waits'].includes(step) && button('Cancel', () => cancel(work), { key: `cancel ${id}` });
            const retry =
                ['cancelled', 'failed'].includes(step) &&
                button('Try again', () => again(work), { key: `cancel ${id}`, why: app.state.linked ? null : '' });
            const text = h('div', { class: 'about' }, h('strong', {}, words.names(work.names)), about(work));
            return h('li', { 'data-name': id }, glyph(work.icon), text, end || retry);
        });
        const how = 'Send files… and Copy to computer… show their progress here.';
        fill(
            at.rows,
            at.sheet,
            all.length ? all : h('li', { class: 'none' }, empty('transfers', 'No files are on their way.', how))
        );
        transfers.filter(({ step }) => step === 'runs').forEach(progress);
    }

    /** Only the line and the text of a row that shows. */
    function progress(work) {
        const row = app.state.tab === 'transfers' && at.rows.querySelector(`[data-name="${work.id}"] .flow`);
        if (!row) return;
        const done = Math.round(work.part * work.size);
        let sum = 0;
        const [name] = work.files.find(([, { size }]) => (sum += size) >= done) ?? work.files.at(-1);
        row.classList.toggle('full', work.part >= 1);
        row.setAttribute('aria-valuenow', Math.floor(work.part * 100));
        row.firstChild.style.transform = `scaleX(${work.part})`;
        const count = work.files.length;
        row.nextSibling.textContent = work.quick
            ? `${Math.ceil(work.part * count)} of ${count}: ${name}`
            : `${words.bytes(done)} of ${words.bytes(work.size)}: ${name}`;
    }

    function draw(sheet) {
        at.sheet = sheet;
        at.bar = h('div', { class: 'bar' });
        at.field = h('input', {
            value: app.state.folder,
            spellcheck: 'false',
            oninput: (event) => {
                app.state.folder = event.target.value;
                bar();
            }
        });
        at.wrong = h('p', { class: 'fault' });
        at.clear = button('Clear finished', () => {
            app.state.transfers = app.state.transfers.filter((work) => !over(work));
            at.sheet.focus(quiet);
            update();
        });
        at.rows = h('ul', { class: 'transfers' });
        const target = h('label', {}, h('span', {}, 'Folder on the Vita'), at.field);
        const body = h('div', { class: 'text' }, h('div', { class: 'target' }, target, at.clear), at.wrong, at.rows);
        sheet.append(header('Transfers', at.bar), body);
        update();
    }

    function update() {
        renew(at.rows, rows);
        bar();
    }

    return { draw, update, progress };
}

const CHECKS = [
    'Vita on USB',
    'USB mode of VitaCompanion',
    'Picture',
    'Connection to VitaCompanion',
    'Video plugin',
    'Version of VitaCompanion',
    'Sound',
    'ffmpeg, for recordings'
];
const CONFIG = `*KERNEL
ur0:tai/vitacompanion_kernel.skprx
ur0:tai/vitastream.skprx

*main
ur0:tai/vitacompanion.suprx`;

export function setup(app) {
    const at = {};

    function checks() {
        const { linked } = app.state;
        const rows = CHECKS.map((name, i) => {
            // Without a console only the last check, which is about the computer, can be good.
            const good = linked || i === CHECKS.length - 1;
            const bad = !good && i === 0;
            const fix =
                'No PS Vita found. Connect the Vita with a USB data cable and turn it on. If it is on and awake, try another cable: some cables only charge.';
            return h(
                'li',
                { class: good ? 'good' : bad ? 'bad' : null },
                h('span', {}, name),
                h('span', {}, good ? 'OK' : bad ? 'To do' : 'Not checked'),
                bad && h('p', {}, fix)
            );
        });
        at.checks.replaceChildren(...rows);
        // The line goes down through the checks.
        rows.forEach((row, i) => appear(row, 200, 60 * i));
        at.console.textContent = linked ? app.state.log[0] : 'VitaCompanion does not answer yet.';
        at.restart.disabled = at.unlock.disabled = !linked;
    }

    async function copy() {
        try {
            await navigator.clipboard.writeText(CONFIG);
            app.say('Copied.');
        } catch {
            getSelection().selectAllChildren(at.config);
        }
    }

    function draw(sheet) {
        at.checks = h('ul', { class: 'checks' });
        at.console = h('p', {});
        at.unlock = button('Unlock', () => app.say('The Vita was asked to unlock.'));
        at.unlock.title = 'Presses PS and turns the page of the lock screen.';
        at.restart = button('Restart…', () => app.restart(), { kind: 'danger' });
        at.config = h('pre', {}, CONFIG);
        at.log = h('pre', { class: 'log', tabindex: -1 });
        const heading = (name) => h('h4', {}, name);
        const text = [
            'The Vita needs HENkaku or h-encore, and two plugins: VitaCompanion 1.13 for buttons and files, vitastream 2.5 for picture and sound.',
            'With VitaShell, copy vitacompanion.suprx, vitacompanion_kernel.skprx and vitastream.skprx to ur0:tai/.',
            'In ur0:tai/config.txt, add the two .skprx files under *KERNEL and vitacompanion.suprx under *main, as below.',
            'Create an empty file ur0:tai/vitacompanion_usb.txt, so that VitaCompanion uses the cable. Restart the Vita.'
        ];
        const body = h(
            'div',
            { class: 'text' },
            heading('Checks'),
            at.checks,
            heading('The Vita'),
            at.console,
            h('div', { class: 'bar' }, at.unlock, at.restart),
            heading('Plugins'),
            text.map((line) => h('p', {}, line)),
            at.config,
            h('div', { class: 'bar' }, button('Copy', copy)),
            heading('Log'),
            at.log
        );
        sheet.append(header('Set-up'), body);
        at.linked = null;
        update();
    }

    function update() {
        at.log.textContent = app.state.log.join('\n');
        if (at.linked === app.state.linked) return;
        at.linked = app.state.linked;
        checks();
    }

    return { draw, update };
}
