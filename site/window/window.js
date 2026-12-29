// The window of Vita Desktop on the start page: a copy in HTML with a simulated console. Nothing leaves the page.
// This file has the frame, the questions, the menu and the transfers. Each section has a file or a function of its own.

import { appear, button, fill, glyph, h } from './kit.js';
import { files } from './files.js';
import { apps, setup, transfers } from './sections.js';
import { screen } from './screen.js';
import * as vita from './vita.js';
import * as words from './words.js';

const TABS = [
    ['screen', 'Screen', 'screen', screen],
    ['files', 'Files', 'folder', files],
    ['apps', 'Apps', 'app', apps],
    ['transfers', 'Transfers', 'transfers', transfers],
    ['setup', 'Set-up', 'setup', setup]
];
const DOWNLOADS = '/home/demo/Downloads';

function start() {
    const list = vita.newApps();
    return {
        tab: 'files',
        linked: true,
        tree: vita.newTree(list),
        // What was copied to the computer, in a tree like that of the console.
        computer: vita.newFolder(),
        apps: list,
        app: null,
        appList: false,
        running: null,
        files: {
            path: 'ux0:picture/SCREENSHOT',
            back: ['ux0:picture'],
            forward: [],
            chosen: new Set(['2026-12-11-101500.png']),
            at: '2026-12-11-101500.png',
            filter: '',
            sort: { by: 'name', down: false },
            tiles: new Set(['Pictures']),
            preview: true,
            pins: []
        },
        transfers: [],
        folder: 'ux0:data/from_pc/',
        recording: null,
        dark: false,
        log: ['VitaCompanion 1.13 on /dev/ttyACM0, partitions ux0, ur0']
    };
}

let root;
const tabs = TABS.map(([id, name, icon]) =>
    h(
        'button',
        {
            type: 'button',
            role: 'tab',
            id: `tab-${id}`,
            'aria-controls': 'sheet',
            onclick: () => {
                open(id);
                // On a button the focus would keep the keys from the console.
                sections[id].focus?.();
            }
        },
        glyph(icon),
        h('span', {}, name),
        h('time', { hidden: true })
    )
);
const [between, flow] = [h('b', {}), h('i', {})];
const link = h(
    'div',
    { class: 'link', role: 'img' },
    h('span', {}, 'Computer'),
    between,
    h('span', {}, 'Vita'),
    h('div', { class: 'flow' }, flow)
);
const sheet = h('div', { class: 'leaf', id: 'sheet', role: 'tabpanel', tabindex: -1 });
const message = h('p', { role: 'status' });
const frame = h(
    'div',
    { class: 'frame' },
    h(
        'div',
        { class: 'rail' },
        h('div', { class: 'wire', 'aria-hidden': 'true' }, h('i', {})),
        h('div', { class: 'branch', 'aria-hidden': 'true' }),
        h('div', { role: 'tablist', 'aria-orientation': 'vertical', 'aria-label': 'Sections' }, tabs),
        link
    ),
    sheet,
    h('div', { class: 'foot' }, message, button('Details', details))
);

/** What every section works with. */
const app = {
    state: start(),
    say,
    ask,
    menu,
    open,
    changed,
    send,
    fetch,
    erase,
    install,
    pick,
    restart,
    retry: next
};
const sections = Object.fromEntries(TABS.map(([id, , , make]) => [id, make(app)]));

// Sections.

function open(id, focus) {
    const { state } = app;
    const same = state.tab === id && sheet.childElementCount;
    state.tab = id;
    TABS.forEach(([other], i) => {
        tabs[i].setAttribute('aria-selected', String(other === id));
        tabs[i].tabIndex = other === id ? 0 : -1;
        if (other === id) frame.style.setProperty('--open', i);
        if (other === id && focus) tabs[i].focus({ preventScroll: true });
    });
    if (same) return;
    sheet.setAttribute('aria-labelledby', `tab-${id}`);
    sheet.dataset.section = id;
    fill(sheet, sheet);
    sections[id].draw(sheet);
    for (const part of sheet.children) appear(part, 220);
}

function details() {
    open('setup');
    const log = sheet.querySelector('.log');
    log.parentElement.scrollTop = log.offsetTop;
    log.focus({ preventScroll: true });
}

/** Something is not what it was: show it. */
function changed() {
    showLink();
    sections[app.state.tab].update();
}

function showLink() {
    const { linked, transfers, recording } = app.state;
    const runs = transfers.find((transfer) => transfer.step === 'runs');
    const part = runs ? ` ${Math.floor(runs.part * 100)} %` : '';
    between.textContent = linked ? `USB${part}` : 'Not connected';
    link.setAttribute('aria-label', linked ? `The computer and the Vita, USB${part}` : 'No Vita');
    link.classList.toggle('open', !linked);
    link.classList.toggle('full', linked && !(runs?.part < 1));
    frame.classList.toggle('cut', !linked);
    flow.style.transform = `scaleY(${linked ? (runs?.part ?? 1) : 0})`;
    const time = tabs[0].querySelector('time');
    time.hidden = recording == null;
    time.textContent = `${Math.floor(recording / 60)}:${String(recording % 60).padStart(2, '0')}`;
}

function say(text) {
    app.state.log.push(text);
    message.textContent = text;
    message.title = text;
    appear(message);
}

// Questions. One shows at a time, and the rest of the window takes no part until it is answered.

let asking = Promise.resolve();
let answer;

/** Resolves to "yes", "skip" or "no". Without `yes` there is nothing to agree to. */
function ask(question) {
    const { state } = app;
    asking = asking.then(() => (state === app.state ? show(question) : 'no'));
    return asking;
}

function show({ title, text = [], extra, yes, skip, no = yes ? 'Cancel' : 'Close', kind = 'danger', ready }) {
    return new Promise((resolve) => {
        const held = root.contains(document.activeElement) ? document.activeElement : null;
        const agree = yes && button(yes, () => answer('yes'), { kind });
        const refuse = button(no, () => answer('no'));
        const box = h(
            'div',
            { class: 'asked-for', role: 'alertdialog', 'aria-modal': 'true', 'aria-labelledby': 'asked', tabindex: -1 },
            h(
                'div',
                { class: 'asked' },
                h('h4', { id: 'asked' }, title),
                text.map((line) => h('p', {}, line)),
                extra
            ),
            h(
                'div',
                { class: 'answers' },
                refuse,
                skip &&
                    h(
                        'button',
                        {
                            type: 'button',
                            class: 'key',
                            title: 'Leaves the files that exist and transfers all others.',
                            onclick: () => answer('skip')
                        },
                        'Skip'
                    ),
                agree
            )
        );
        const cover = h('div', { class: 'cover' }, box);
        cover.addEventListener('keydown', (event) => {
            event.stopPropagation();
            if (event.key === 'Escape') answer('no');
            if (event.key !== 'Tab') return;
            const stops = [...box.querySelectorAll('button:enabled, input')];
            const [first, last] = [stops[0], stops.at(-1)];
            const at = document.activeElement;
            if (event.shiftKey ? at === first || at === box : at === last) {
                event.preventDefault();
                (event.shiftKey ? last : first).focus();
            }
        });
        answer = (choice) => {
            answer = null;
            frame.inert = false;
            cover.classList.add('gone');
            // The next question can be there before this one has faded.
            cover.inert = true;
            box.removeAttribute('aria-labelledby');
            box.querySelector('h4').removeAttribute('id');
            setTimeout(() => cover.remove(), 150);
            // Where the keyboard was, or where a new control of the same name is.
            const same = held && sheet.querySelector(`[data-key="${CSS.escape(held.dataset.key ?? '')}"]:enabled`);
            if (held) (held.isConnected && !held.disabled ? held : (same ?? sheet)).focus({ preventScroll: true });
            resolve(choice);
        };
        frame.inert = true;
        root.append(cover);
        appear(cover, 150);
        if (held) refuse.focus({ preventScroll: true });
        ready?.(agree);
    });
}

/** In the place of the file dialog of the system: some files that do not exist. Resolves to those that were checked. */
async function pick(title, yes, offers, one) {
    const checks = offers.map(([name, entry, on], i) =>
        h(
            'label',
            {},
            h('input', { type: one ? 'radio' : 'checkbox', name: 'offer', value: i, checked: on }),
            h('span', {}, name),
            h('small', {}, words.bytes(vita.count([entry]).size))
        )
    );
    const list = h('div', { class: 'offers' }, checks);
    const chosen = () => offers.filter((_, i) => checks[i].firstChild.checked);
    const ready = (agree) => list.addEventListener('change', () => (agree.disabled = !chosen().length));
    const text = ['Invented files, in the place of the file dialog of the system.'];
    return (await ask({ title, text, extra: list, yes, kind: 'gold', ready })) === 'yes' ? chosen() : [];
}

// The menu.

let closeMenu = () => {};

/** Each line: name, what it does, its keys, why it cannot be used, its kind. `null` is a line between two parts. */
function menu(x, y, lines) {
    closeMenu();
    const held = document.activeElement;
    const box = h(
        'div',
        { class: 'menu', role: 'menu', 'aria-label': 'More' },
        lines.map((line) => {
            if (!line) return h('hr', {});
            const [name, act, keys, why, kind] = line;
            const run = () => {
                closeMenu();
                held.focus({ preventScroll: true });
                act();
            };
            const set = { type: 'button', role: 'menuitem', tabindex: -1, class: kind, title: why || null };
            return h(
                'button',
                { ...set, disabled: why != null, onclick: run },
                h('span', {}, name),
                h('small', {}, keys)
            );
        })
    );
    const away = (event) => box.contains(event.target) || closeMenu();
    closeMenu = () => {
        document.removeEventListener('pointerdown', away, true);
        box.remove();
        closeMenu = () => {};
    };
    box.addEventListener('keydown', (event) => {
        const items = [...box.querySelectorAll('button:enabled')];
        const at = items.indexOf(document.activeElement);
        const to = { ArrowDown: at + 1, ArrowUp: at - 1, Home: 0, End: -1 }[event.key];
        if (to != null) items.at(to % items.length).focus({ preventScroll: true });
        else if (event.key === 'Escape' || event.key === 'Tab') {
            closeMenu();
            held.focus({ preventScroll: true });
        } else return;
        event.preventDefault();
        event.stopPropagation();
    });
    document.addEventListener('pointerdown', away, true);
    root.append(box);
    box.style.left = `${Math.max(4, Math.min(x, root.clientWidth - box.offsetWidth - 4))}px`;
    box.style.top = `${Math.max(4, Math.min(y, root.clientHeight - box.offsetHeight - 4))}px`;
    appear(box, 120);
    box.querySelector('button:enabled')?.focus({ preventScroll: true });
}

// Transfers. One runs at a time, and the gold line of the window fills up with it.

let ids = 0;

/**
 * `files` has the name and the entry of each file. `there` finds what exists under a name where the files go, `here`
 * says whether that is the computer, and `finish` puts them there.
 */
function transfer(work) {
    app.state.transfers.push({ id: (ids += 1), step: 'waits', part: 0, skips: 0, ...work });
    next();
    changed();
}

function next() {
    const { transfers } = app.state;
    if (transfers.some(({ step }) => step === 'runs')) return;
    const work = transfers.find(({ step }) => step === 'waits');
    if (!work) return;
    const found = !work.agreed && work.there && clashes(work);
    if (found) {
        askAbout(work, found);
        next();
    } else run(work);
}

function clashes({ files, there }) {
    const old = files.filter(([name]) => there(name)).map(([name, now]) => ({ name, now, old: there(name) }));
    const tops = new Set(files.filter(([name]) => name.includes('/')).map(([name]) => name.split('/')[0]));
    const folders = [...tops].filter((name) => there(name)?.entries?.size);
    return old.length || folders.length ? { clashes: old, folders, others: files.length - old.length } : null;
}

async function askAbout(work, found) {
    const { state } = app;
    const { clashes, others } = found;
    Object.assign(work, { step: 'exists', found });
    const stamps = clashes
        .slice(0, 5)
        .flatMap((clash) => [
            (clashes.length > 1 || found.folders.length > 0) && h('p', {}, clash.name),
            words.sides(clash, work.here).map((side) => h('p', { class: 'dim' }, side))
        ]);
    const choice = await ask({
        title: words.replaceTitle(found),
        text: [words.exists(found, work.here), clashes.length ? words.UNTIMED : ''].filter(Boolean),
        extra: h('div', {}, stamps.flat().filter(Boolean)),
        yes: clashes.length ? 'Replace' : 'Add',
        kind: clashes.length ? 'danger' : 'gold',
        skip: clashes.length > 0 && others > 0
    });
    if (state !== app.state || work.step !== 'exists') return;
    if (choice === 'no') {
        work.step = 'cancelled';
        say(words.cancelled(work.names));
    } else {
        Object.assign(work, { step: 'waits', agreed: true });
        if (choice === 'skip') {
            const old = new Set(clashes.map(({ name }) => name));
            work.files = work.files.filter(([name]) => !old.has(name));
            work.skips = old.size;
        }
    }
    next();
    changed();
}

function run(work) {
    const { state } = app;
    const size = work.files.reduce((sum, [, entry]) => sum + entry.size, 0);
    // About the speed of a cable, but slow enough to see it and to cancel it.
    const time = work.quick ? 600 : Math.min(7000, Math.max(2400, size / 5000));
    Object.assign(work, { step: 'runs', part: 0, size });
    if (work.pauses) say(words.pausedBy(words.isDone(work.names, work.verb)));
    let last;
    const tick = (now) => {
        if (state !== app.state || work.step !== 'runs') return;
        work.part = Math.min(1, work.part + Math.min(100, now - (last ?? now)) / time);
        last = now;
        showLink();
        sections.transfers.progress(work);
        if (work.part < 1) return requestAnimationFrame(tick);
        work.step = 'done';
        work.finish(work.files);
        const names = work.skips ? work.files.map(([name]) => name) : work.names;
        work.said = words.sentences(
            words.did(names, `${work.verb}${work.to ?? ''}`),
            words.kept(work.skips),
            work.more
        );
        say(work.said);
        next();
        changed();
    };
    requestAnimationFrame(tick);
}

function send(folder, items) {
    const { tree } = app.state;
    transfer({
        icon: 'send',
        names: items.map(([name]) => name),
        verb: 'sent',
        pauses: true,
        cancelled: 'Cancelled. Files that were complete stay on the Vita.',
        files: items.flatMap(([name, entry]) => vita.filesIn(name, entry)),
        there: (name) => vita.find(tree, vita.join(folder, name)),
        // USB does not tell when a file was changed.
        finish: (files) =>
            files.forEach(([name, entry]) => vita.put(tree, vita.join(folder, name), { ...entry, date: null }))
    });
}

function fetch(folder, names) {
    const { tree, computer } = app.state;
    const all = names.flatMap((name) => vita.filesIn(name, vita.find(tree, vita.join(folder, name))));
    const files = all.filter(([name]) => !vita.isPrivate(vita.join(folder, name)));
    transfer({
        icon: 'fetch',
        names,
        verb: 'copied',
        to: ` to ${DOWNLOADS}`,
        pauses: true,
        cancelled: 'Cancelled. Files that were complete stay on this computer.',
        here: true,
        files,
        more: words.leftOut(all.length - files.length),
        there: (name) => vita.find(computer, `pc0:${name}`),
        finish: (files) =>
            files.forEach(([name, entry]) => vita.put(computer, `pc0:${name}`, { ...entry, date: '2026-12-27 01:53' }))
    });
}

function erase(folder, names) {
    const { tree } = app.state;
    transfer({
        icon: 'folder',
        names,
        verb: 'deleted',
        quick: true,
        cancelled: 'Cancelled. Nothing was deleted.',
        files: names.flatMap((name) => vita.filesIn(name, vita.find(tree, vita.join(folder, name)))),
        finish: () => {
            names.forEach((name) => vita.remove(tree, vita.join(folder, name)));
            if (folder === 'ux0:app') app.state.apps = app.state.apps.filter(({ id }) => !names.includes(id));
        }
    });
}

async function install(pack) {
    const { state } = app;
    const { id, name, version, file, size } = pack;
    if (pack.level) {
        const finding = h('p', {}, h('b', { class: 'fault' }, pack.level), ` ${pack.finding}`);
        const text = [
            'This package can brick the Vita, so this app does not install it.',
            'What the app found in the package:'
        ];
        return ask({ title: `${name} cannot be installed`, text, extra: finding });
    }
    const old = state.apps.find((it) => it.id === id);
    const choice = await ask({
        title: `Install ${name}?`,
        text: old ? [words.replaces(id, old.version, version)] : [],
        yes: old ? 'Replace' : 'Install',
        kind: 'gold'
    });
    if (choice !== 'yes' || state !== app.state) return;
    transfer({
        icon: 'package',
        names: [name],
        verb: 'installed',
        pauses: true,
        cancelled: 'Cancelled.',
        files: [[file, { size }]],
        finish: () => {
            if (state.running === id) state.running = null;
            state.apps = [...state.apps.filter((it) => it.id !== id), { id, name, version, number: 0 }];
            vita.put(state.tree, `ux0:app/${id}`, vita.find(vita.newTree(vita.newApps()), `ux0:app/${id}`));
        }
    });
}

/** The console goes away and comes back. */
async function restart() {
    const { state } = app;
    const text = ['The running application ends. What it did not save is lost.'];
    if ((await ask({ title: 'Restart the Vita?', text, yes: 'Restart' })) !== 'yes' || state !== app.state) return;
    for (const work of state.transfers) {
        if (['runs', 'waits'].includes(work.step)) Object.assign(work, { step: 'failed', said: words.BROKE });
    }
    Object.assign(state, { linked: false, running: null });
    say('The Vita restarts. This takes about a minute.');
    changed();
    setTimeout(() => {
        if (state !== app.state) return;
        state.linked = true;
        say(state.log[0]);
        changed();
    }, 6000);
}

// The keyboard on the rail.

frame.querySelector('[role=tablist]').addEventListener('keydown', (event) => {
    const at = TABS.findIndex(([id]) => id === app.state.tab);
    const to = { ArrowDown: at + 1, ArrowUp: at - 1, Home: 0, End: -1 }[event.key];
    if (to == null) return;
    event.preventDefault();
    open(TABS.at(to % TABS.length)[0], true);
});

// The first seconds. It ends by itself, and the first click, key or touch in the window ends it at once.

const pause = (time) => new Promise((resolve) => setTimeout(resolve, time));
let plays = !matchMedia('(prefers-reduced-motion: reduce)').matches;

function takeOver() {
    plays = false;
}

async function play() {
    const seen = () =>
        new Promise((resolve) => {
            const watch = new IntersectionObserver(
                ([entry]) => entry.isIntersecting && (watch.disconnect(), resolve()),
                { threshold: 0.6 }
            );
            watch.observe(root);
        });
    const view = sections.files;
    // A screen reader is not told what nobody asked for.
    message.setAttribute('role', 'none');
    for (const [time, step] of [
        [1600, () => view.choose('2026-12-12-111500.png')],
        [900, () => view.choose('2026-12-13-121500.png')],
        [1100, () => view.go('ux0:picture')],
        [900, () => view.choose('Holiday')],
        [700, () => view.go('ux0:picture/Holiday')],
        [1000, () => view.choose('Lighthouse.png')],
        [1200, () => fetch('ux0:picture/Holiday', ['Lighthouse.png'])],
        [900, () => open('transfers')],
        [2800, () => open('apps')],
        [1000, () => sections.apps.choose('DEMO00007')],
        [1500, () => open('files')]
    ]) {
        await pause(time);
        await seen();
        if (!plays) break;
        step();
    }
    message.setAttribute('role', 'status');
}

function reset() {
    answer?.('no');
    closeMenu();
    sections.screen.stop();
    app.state = start();
    message.textContent = '';
    sheet.replaceChildren();
    open('files');
    showLink();
}

/** Take the place of the still picture in `place`. */
export function mount(place) {
    root = place;
    const page = place.closest('main');
    for (const kind of ['pointerdown', 'keydown', 'touchstart', 'focusin']) {
        root.addEventListener(kind, takeOver, { capture: true, passive: true });
    }
    const again = page.querySelector('#reset');
    again.hidden = false;
    again.addEventListener('click', () => {
        takeOver();
        reset();
    });
    for (const go of page.querySelectorAll('[data-section]')) {
        go.hidden = false;
        go.addEventListener('click', () => {
            takeOver();
            answer?.('no');
            root.scrollIntoView({ block: 'center' });
            open(go.dataset.section, true);
            sections[go.dataset.section].focus?.();
        });
    }
    page.addEventListener('leave', () => {
        closeMenu();
        sections.screen.leave();
    });
    reset();
    root.append(frame);
    root.classList.add('live');
    play();
}
