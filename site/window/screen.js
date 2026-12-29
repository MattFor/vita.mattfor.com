// The section Screen: a game that the page draws, which obeys the keys of the app. As in src/app/screen.rs and
// src/input.rs.

import { appear, button, empty, fill, h, header } from './kit.js';
import { light, pad } from './pad.js';
import { drawGame, drawHome, HIGH, WIDE } from './pictures.js';
import * as words from './words.js';

// Each key by its place on a US keyboard. A stick has four directions.
const KEYS = {
    ArrowUp: 'up',
    ArrowLeft: 'left',
    ArrowDown: 'down',
    ArrowRight: 'right',
    KeyW: 'up',
    KeyA: 'left',
    KeyS: 'down',
    KeyD: 'right',
    KeyZ: 'square',
    KeyX: 'cross',
    Space: 'cross',
    KeyC: 'circle',
    KeyV: 'triangle',
    KeyQ: 'l',
    KeyE: 'r',
    Enter: 'start',
    Backspace: 'select',
    KeyP: 'ps',
    KeyT: 'stickl up',
    KeyF: 'stickl left',
    KeyG: 'stickl down',
    KeyH: 'stickl right',
    KeyI: 'stickr up',
    KeyJ: 'stickr left',
    KeyK: 'stickr down',
    KeyL: 'stickr right'
};
// The page needs these too. Escape gives them back to it.
const SHARED = ['ArrowUp', 'ArrowLeft', 'ArrowDown', 'ArrowRight', 'Space', 'Enter', 'Backspace'];
// Where a key has work of its own to do.
const BUSY =
    'a, button, input, select, textarea, summary, [contenteditable], [role=application], [role=listbox], [role=log]';
// What the lamp does. The left stick is like the directional buttons, the right one looks around.
const LIKE = { 'stickr left': 'l', 'stickr right': 'r' };
const HELP = [
    ['← →', 'A, D or arrows', 'walks'],
    ['↑ ↓', 'W, S or arrows', 'more light, ducks'],
    ['✕', 'X or space', 'jumps'],
    ['○', 'C', 'turns the light down'],
    ['□', 'Z', 'light off and on'],
    ['△', 'V', 'another hour'],
    ['L R', 'Q, E', 'looks back and ahead'],
    ['Start', 'Enter', 'pause'],
    ['Select', 'Backspace', 'this list'],
    ['PS', 'P', 'home screen']
];

// The console, and the same buttons under the picture where there is less room.
const mirror = (wide, half) => `${half}<g transform="matrix(-1 0 0 1 ${wide} 0)">${half}</g>`;
const hole = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}"/>`;
const HOLES = [21, 33, 45.5].map((x) => hole(x, 219.5, 3.5) + hole(x + 3, 233, 3.5)).join('');
const WIDEST = {
    size: [796, 366],
    art:
        '<path class="body" d="M398 5.5L156 5.5C146 5.5 140.5 10.5 135.5 17C128 27 118.5 36.5 101.5 38L62 40C57 40.5 54 42 51 45C20.5 76 3 127 3 177C3 232 22 282 50 313C52.5 315.5 55.5 316.5 59.5 316.5L98 318.5C119 320 129 333 136.5 346C141.5 355 147 361 157 361L639 361C649 361 654.5 355 659.5 346C667 333 677 320 698 318.5L736.5 316.5C740.5 316.5 743.5 315.5 746 313C774 282 793 232 793 177C793 127 775.5 76 745 45C742 42 739 40.5 734 40L694.5 38C677.5 36.5 668 27 660.5 17C655.5 10.5 650 5.5 640 5.5L398 5.5Z"/>' +
        mirror(
            796,
            // The dish that the buttons and the stick share, the opening for a strap, and the speaker.
            `<path class="dish" d="M118.5 158.5C110 166 106 170 106 177C106 184 113 185.5 120 189.5A38 38 0 1 1 68.5 195.5C73 190.5 72.5 186.5 71 183.5C69 179 65 177.5 60 176.5A54 54 0 1 1 118.5 158.5Z"/>
            <path d="M51 314.5C76 341 109 358 150 360.5M62 321L97 322C115.5 323 125 335 131 346L134.5 353C135 355 134 355.5 132 355C107 351 81 338 62 321Z"/>
            <g class="holes">${HOLES}</g>`
        ) +
        `<g class="holes">${hole(674, 75.5, 9)}${hole(674, 75.5, 4)}</g><path class="glass-edge" d="M158 32H638V304H158Z"/>`,
    at: {
        l: [105.5, 27],
        r: [690.5, 27],
        up: [76.5, 125],
        right: [76.5, 125],
        down: [76.5, 125],
        left: [76.5, 125],
        triangle: [719.5, 125],
        circle: [719.5, 125],
        cross: [719.5, 125],
        square: [719.5, 125],
        stickl: [97, 220],
        stickr: [699, 220],
        select: [683.5, 290.5],
        start: [726.5, 290.5],
        ps: [88.5, 290]
    },
    lines: {
        l: 'M121 33L135 47H158',
        r: 'M675 33L661 47H638',
        up: 'M93 89.5H158',
        right: 'M121.5 125H158',
        down: 'M93 160.5H158',
        left: 'M41 108.5V76L57.5 59.5H158',
        triangle: 'M704.5 89.5H638',
        square: 'M669 125H638',
        cross: 'M704.5 160.5H638',
        circle: 'M755 110V76L738.5 59.5H638',
        stickl: 'M129 220H158',
        stickr: 'M667 220H638',
        ps: 'M114.5 290H158',
        select: 'M667 290.5H638',
        start: 'M726.5 281V276L717 266.5H638'
    }
};
const [DPAD, SIGNS] = ['M126 262H143V165', 'M174 262H157V165'];
const NARROW = {
    size: [300, 384],
    scale: 1.25,
    art:
        mirror(300, '<circle class="dish" cx="70" cy="262" r="67"/>') +
        '<path class="glass-edge" d="M4 0H296V165H4Z"/>',
    at: {
        l: [54, 187],
        r: [246, 187],
        up: [70, 262],
        right: [70, 262],
        down: [70, 262],
        left: [70, 262],
        triangle: [230, 262],
        circle: [230, 262],
        cross: [230, 262],
        square: [230, 262],
        select: [60, 360],
        start: [240, 360],
        ps: [150, 360]
    },
    lines: {
        l: 'M80 172V165',
        r: 'M220 172V165',
        up: DPAD,
        right: DPAD,
        down: DPAD,
        left: DPAD,
        triangle: SIGNS,
        circle: SIGNS,
        cross: SIGNS,
        square: SIGNS,
        ps: 'M150 342.5V165'
    }
};
// How long a jump takes, and how high it goes.
const [JUMP, TOP] = [730, 30];

export function screen(app) {
    const at = {};
    const held = new Set();
    const on = (what) =>
        [...held].some((name) => (LIKE[name] ?? name.replace('stickl ', '').replace('stickr ', '')) === what);
    const game = { x: 60, way: 0, jump: null, walked: 0, burns: true, glow: 0, hour: 0, home: false, paused: false };
    let last = null;
    let clock;
    // The console takes its keys as soon as most of it is in view.
    let [seen, shares] = [false, true];
    const watch = new IntersectionObserver(
        ([entry]) => {
            const now = entry.intersectionRatio >= 0.6;
            if (now && !seen) shares = true;
            seen = now;
            if (!seen) release();
            showKeys();
        },
        { threshold: 0.6 }
    );

    const paused = () => app.state.transfers.some(({ step, pauses }) => step === 'runs' && pauses);

    function paint() {
        const { jump, walked, home } = game;
        if (!at.canvas) return;
        if (home) return drawHome(at.canvas, app.state.apps);
        const part = jump == null ? 0 : jump / JUMP;
        drawGame(at.canvas, {
            ...game,
            x: Math.round(game.x),
            way: Math.round(game.way),
            up: Math.round(4 * TOP * part * (1 - part)),
            low: on('down') && jump == null,
            glow: game.glow + (on('up') ? 6 : 0),
            step: Math.floor(walked / 6) % 2
        });
    }

    /** One picture. It runs only while something moves. */
    function go(now) {
        const time = Math.min(50, now - (last ?? now));
        last = now;
        const [left, right] = [on('left'), on('right')];
        const walk = ((right - left) * time) / 16;
        const look = ((on('r') - on('l')) * time) / 8;
        if (!game.paused && !game.home) {
            // In the middle of the picture the hills go by, at its ends the lamp stands still.
            const x = game.x + walk;
            if (x > 60 && x < 150) game.x = x;
            else game.way += walk;
            game.way += look;
            game.walked += Math.abs(walk);
            if (game.jump != null) game.jump = game.jump + time < JUMP ? game.jump + time : null;
        }
        paint();
        const moves = !game.home && !game.paused && (walk || look || game.jump != null || time === 0);
        if (moves && at.canvas?.isConnected) requestAnimationFrame(go);
        else last = null;
    }

    function start() {
        if (last != null) return;
        last = performance.now();
        requestAnimationFrame(go);
    }

    function press(name, down) {
        if (down && (held.has(name) || paused() || !app.state.linked)) return;
        if (down) held.add(name);
        else held.delete(name);
        const [button, way] = name.split(' ');
        light(at.pad, button, down || (way && [...held].some((other) => other.startsWith(button))));
        if (way) lean(button);
        if (down) {
            if (name === 'cross' && !game.paused && !game.home) game.jump ??= 0;
            if (name === 'square') game.burns = !game.burns;
            if (name === 'circle') game.glow = game.glow ? 0 : -2;
            if (name === 'triangle') game.hour = (game.hour + 1) % 5;
            if (name === 'ps') game.home = !game.home;
            if (name === 'start') game.paused = !game.paused && !game.home;
            if (name === 'select') at.help.hidden = !at.help.hidden;
        }
        at.pauses.hidden = !game.paused || game.home;
        start();
    }

    /** The knob of a stick goes where the keys push it. */
    function lean(name) {
        const to = (way) => 7 * held.has(`${name} ${way}`);
        for (const knob of at.pad.querySelectorAll(`[data-of=${name}] .knob`)) {
            knob.style.transform = `translate(${to('right') - to('left')}px, ${to('down') - to('up')}px)`;
        }
    }

    /** A press by the pointer. On a stick it counts at which side of the middle it is. */
    function push(name, down, event) {
        if (down) focus();
        if (!name.startsWith('stick')) return press(name, down);
        const box = at.pad.querySelector(`[data-button=${name}]`).getBoundingClientRect();
        const x = down && event.clientX - box.left - box.width / 2;
        const y = down && event.clientY - box.top - box.height / 2;
        const way = Math.abs(x) > Math.abs(y) ? (x < 0 ? 'left' : 'right') : y < 0 ? 'up' : 'down';
        const now = down && `${name} ${way}`;
        for (const other of [...held]) if (other.startsWith(name) && other !== now) press(other, false);
        if (now) press(now, true);
    }

    function release() {
        for (const name of [...held]) press(name, false);
    }

    /** Whether a key that nothing else on the page needs goes to the console. */
    function hears() {
        if (!at.pad?.isConnected || !app.state.linked || at.pad.closest('[inert]')) return false;
        const node = document.activeElement;
        if (document.fullscreenElement) return document.fullscreenElement === at.canvas;
        return seen && !document.querySelector('dialog[open]') && (at.pad.contains(node) || !node?.closest(BUSY));
    }

    function showKeys() {
        at.pad?.classList.toggle('hears', shares && hears());
    }

    function keys(event) {
        const name = KEYS[event.code];
        const down = event.type === 'keydown';
        // The end of a press counts wherever the focus is by now.
        if (!down && held.has(name)) press(name, false);
        if (!down || event.ctrlKey || event.metaKey || event.altKey || !hears()) return;
        if (event.key === 'Escape' && !document.fullscreenElement) {
            shares = false;
            at.canvas.blur();
            release();
            return showKeys();
        }
        const focused = document.activeElement === at.canvas;
        if (name && (shares || !SHARED.includes(event.code))) press(name, true);
        else if (event.key === 'F2' && focused) photo();
        else if (event.key === 'F3' && focused) record();
        else return;
        event.preventDefault();
    }

    document.addEventListener('keydown', keys);
    document.addEventListener('keyup', keys);
    document.addEventListener('focusin', showKeys);
    document.addEventListener('focusout', () => setTimeout(showKeys));
    window.addEventListener('blur', release);

    function photo() {
        app.say('Saved /home/demo/Pictures/Vita/2026-12-27 01-53-00.png.');
        appear(at.canvas, 300);
    }

    function record() {
        const { state } = app;
        if (state.recording != null) {
            stop();
            app.say('Saved /home/demo/Pictures/Vita/2026-12-27 01-53-00.mp4.');
        } else {
            state.recording = 0;
            clock = setInterval(() => {
                state.recording += 1;
                app.changed();
            }, 1000);
        }
        app.changed();
    }

    function stop() {
        clearInterval(clock);
        app.state.recording = null;
        Object.assign(game, { x: 60, way: 0, jump: null, burns: true, glow: 0, hour: 0, home: false, paused: false });
    }

    async function full() {
        try {
            await at.canvas.requestFullscreen();
            at.canvas.focus({ preventScroll: true });
        } catch {
            app.say('This browser has no full screen for the picture.');
        }
    }

    function bar() {
        const records = app.state.recording != null;
        const why = app.state.linked ? null : '';
        fill(
            at.bar,
            at.canvas,
            button('Photo', photo, { keys: 'F2', why }),
            button(records ? 'Stop recording' : 'Record', record, {
                keys: 'F3',
                kind: records ? 'danger' : null,
                key: 'record',
                why
            }),
            button('Full screen', full, { why }),
            h('span', { class: 'dim' }, '960x544')
        );
    }

    function draw(sheet) {
        const name = { role: 'application', 'aria-label': words.PICTURE, tabindex: 0 };
        at.sheet = sheet;
        at.bar = h('div', { class: 'bar' });
        at.canvas = h('canvas', {
            width: WIDE,
            height: HIGH,
            ...name,
            onfocus: take,
            // A click takes the keys again when the picture has the focus already.
            onpointerdown: take,
            onblur: release
        });
        at.pauses = h('p', { class: 'pauses', hidden: true }, 'Paused');
        const lines = HELP.map(([sign, key, does]) => h('li', {}, h('b', {}, sign), h('span', {}, key), does));
        at.help = h('ul', { class: 'help', hidden: true }, lines);
        at.pad = pad([WIDEST, NARROW], push);
        at.pad.setAttribute('role', 'group');
        at.pad.setAttribute('aria-label', 'Buttons of the Vita');
        at.pad.append(h('div', { class: 'glass' }, at.canvas, at.pauses));
        const dark = h('input', {
            type: 'checkbox',
            checked: app.state.dark,
            onchange: ({ target }) => {
                app.state.dark = target.checked;
                app.say(`The Vita's own screen is ${target.checked ? 'off' : 'on'}.`);
            }
        });
        const panel = h('label', { title: "Turns off the light of the Vita's own screen. The game runs on." }, dark);
        panel.append('Vita panel off');
        const rule = h('p', { class: 'dim' }, 'W A S D and the space bar work here. Escape gives the space bar back.');
        const picture = h('div', { class: 'picture' }, at.pad, at.help);
        const away = empty('screen', 'The picture stopped. Waiting for the Vita.', 'The app continues by itself.');
        sheet.append(header('Screen', at.bar), picture, h('div', { class: 'tools' }, panel, rule), away);
        watch.disconnect();
        [seen, shares] = [false, true];
        watch.observe(at.pad);
        at.pauses.hidden = !game.paused || game.home;
        paint();
        update();
        appear(at.canvas);
    }

    function update() {
        at.sheet.classList.toggle('away', !app.state.linked);
        if (!app.state.linked || paused()) release();
        bar();
        showKeys();
    }

    function take() {
        shares = true;
        showKeys();
    }

    /** The page goes away. */
    function leave() {
        if (at.pad) release();
        if (app.state.recording != null) record();
    }

    function focus() {
        at.canvas.focus({ preventScroll: true });
        take();
    }

    return { draw, update, stop, leave, focus };
}
