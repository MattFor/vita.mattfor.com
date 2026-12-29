// The game at the end of the page: the trace comes into a board and goes from pad to pad.

import { h } from './window/kit.js';
import { light, pad } from './window/pad.js';

const KEYS = {
    ArrowUp: 'up',
    ArrowRight: 'right',
    ArrowDown: 'down',
    ArrowLeft: 'left',
    KeyW: 'up',
    KeyD: 'right',
    KeyS: 'down',
    KeyA: 'left'
};
const WAYS = { up: [0, -1], right: [1, 0], down: [0, 1], left: [-1, 0] };
const [CELL, CUT] = [24, 9];
const BEST = 'route-best';
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const narrow = matchMedia('(max-width: 860px)');

const middle = ([x, y]) => [(x + 0.5) * CELL, (y + 0.5) * CELL];
const between = (from, to, part) => from.map((at, i) => at + (to[i] - at) * part);
const same = (one, other) => one[0] === other[0] && one[1] === other[1];

/** The line through these points. A corner is cut at 45 degrees, as on a board. */
export function lay(points) {
    let line = `M${points[0]}`;
    for (let i = 1; i < points.length - 1; i += 1) {
        const [from, at, to] = [points[i - 1], points[i], points[i + 1]];
        const [before, after] = [
            Math.hypot(at[0] - from[0], at[1] - from[1]),
            Math.hypot(to[0] - at[0], to[1] - at[1])
        ];
        const turns = (at[0] - from[0]) * (to[1] - at[1]) !== (at[1] - from[1]) * (to[0] - at[0]);
        if (!turns) continue;
        const cut = Math.min(CUT, before, after);
        line += `L${between(at, from, cut / before)}L${between(at, to, cut / after)}`;
    }
    return `${line}L${points.at(-1)}`;
}

function readBest() {
    try {
        return Number(localStorage.getItem(BEST)) || 0;
    } catch {
        return 0;
    }
}

export function mount(section) {
    const board = h('div', {
        class: 'field',
        tabindex: -1,
        role: 'application',
        'aria-label': 'Board of the game. The arrow keys or W, A, S and D steer the trace. Escape stops.',
        onkeydown: keys,
        onblur: pause
    });
    const says = h('p', { role: 'status' });
    const start = h('button', { type: 'button', class: 'key-like next', onclick: go }, 'Start');
    const cover = h('div', { class: 'says' }, says, start);
    const score = h('span', {});
    const record = h('span', {});
    const cross = pad(
        [{ size: [94, 94], at: { up: [47, 47], right: [47, 47], down: [47, 47], left: [47, 47] } }],
        (way, down) => {
            light(cross, way, down);
            if (down) turn(way);
        }
    );
    let game;
    let best = readBest();
    let columns = 0;
    let rows = 0;
    let state = 'new';
    let last;

    function fresh() {
        const side = Math.floor(columns / 2);
        // The trace of the page comes from above, and on a small screen from the left.
        const trace = narrow.matches ? [-2, -1, 0, 1].map((x) => [x, 1]) : [-2, -1, 0, 1].map((y) => [side, y]);
        const way = narrow.matches ? 'right' : 'down';
        game = {
            trace,
            gone: null,
            way,
            next: [],
            long: 7,
            pads: [],
            goal: narrow.matches ? [side, 1] : [side, 5],
            time: 0
        };
    }

    function show(part = 1) {
        const { trace, gone, pads, goal } = game;
        const points = trace.map(middle);
        const head = between(points.at(-2), points.at(-1), part);
        points[points.length - 1] = head;
        if (gone) points.unshift(between(middle(gone), points[0], part));
        board.querySelector('.laid').setAttribute('d', lay(points));
        const put = (node, [x, y]) => node.setAttribute('transform', `translate(${x} ${y})`);
        put(board.querySelector('.front'), head);
        put(board.querySelector('.goal'), middle(goal));
        const rings = pads.map((at) => `<circle r="6.5" transform="translate(${middle(at)})"/>`).join('');
        if (board.querySelector('.pads').childElementCount !== pads.length)
            board.querySelector('.pads').innerHTML = rings;
        score.textContent = `Pads: ${pads.length}`;
        record.textContent = `Best: ${best}`;
    }

    function build() {
        const wide = board.clientWidth;
        // An odd number, so that one column is on the axis of the page.
        const now = Math.max(11, 2 * Math.floor(wide / CELL / 2) - 1);
        // On a small screen the buttons below the board must fit too.
        const tall = narrow.matches ? 11 : 17;
        if (!wide || (now === columns && tall === rows)) return;
        [columns, rows] = [now, tall];
        const [right, low] = [columns * CELL, rows * CELL];
        board.innerHTML = `<svg viewBox="0 0 ${right} ${low}" aria-hidden="true">
            <pattern id="holes" width="${CELL}" height="${CELL}" patternUnits="userSpaceOnUse">
                <circle cx="${CELL / 2}" cy="${CELL / 2}" r="1.2"/>
            </pattern>
            <rect width="${right}" height="${low}" fill="url(#holes)"/>
            <g class="pads"></g><circle class="goal" r="6.5"/><path class="laid"/><circle class="front" r="5"/>
        </svg>`;
        // On a small screen the trace comes in at the second row.
        const down = `${(wide / columns) * 1.5 - 10}px`;
        section.querySelector('.contact').style.top = narrow.matches ? down : '';
        state = 'new';
        says.textContent = '';
        start.textContent = 'Start';
        cover.hidden = false;
        fresh();
        show();
    }

    function newGoal() {
        const { trace, pads } = game;
        const [x, y] = trace.at(-1);
        const free = [];
        for (let column = 1; column < columns - 1; column += 1) {
            for (let row = 1; row < rows - 1; row += 1) {
                const at = [column, row];
                if (Math.abs(column - x) + Math.abs(row - y) < 4) continue;
                if (![...trace, ...pads].some((other) => same(at, other))) free.push(at);
            }
        }
        return free[Math.floor(Math.random() * free.length)];
    }

    /** One cell on. False when there is no way on. */
    function step() {
        const { trace, next, goal } = game;
        game.way = next.shift() ?? game.way;
        const at = trace.at(-1).map((place, i) => place + WAYS[game.way][i]);
        const [x, y] = at;
        // The end of the trace moves away in the same step.
        const stays = trace.length < game.long ? trace : trace.slice(1);
        if (x < 0 || y < 0 || x >= columns || y >= rows || stays.some((other) => same(at, other))) return false;
        game.gone = stays === trace ? null : trace[0];
        game.trace = [...stays, at];
        if (same(at, goal)) {
            game.pads.push(goal);
            game.long += 4;
            game.goal = newGoal();
        }
        return Boolean(game.goal);
    }

    function run(now) {
        if (state !== 'runs') return;
        // After a stall the trace does not jump.
        game.time += Math.min(50, now - last);
        last = now;
        const pace = Math.max(75, 165 - 5 * game.pads.length);
        if (game.time >= pace) {
            game.time -= pace;
            if (!step()) return end();
        }
        show(calm.matches ? 1 : Math.min(1, game.time / pace));
        requestAnimationFrame(run);
    }

    function become(what, text, name) {
        state = what;
        board.classList.toggle('plays', what === 'runs');
        board.classList.toggle('over', what === 'over');
        cover.hidden = what === 'runs';
        says.textContent = text;
        start.textContent = name;
    }

    function go() {
        if (state === 'over') fresh();
        become('runs', '', '');
        board.focus({ preventScroll: true });
        section.querySelector('.wide').scrollIntoView({ block: 'nearest' });
        last = performance.now();
        requestAnimationFrame(run);
    }

    function pause() {
        if (state === 'runs') become('waits', 'Paused', 'Go on');
    }

    function end() {
        const many = game.pads.length;
        const more = many > best;
        if (more) {
            best = many;
            try {
                localStorage.setItem(BEST, best);
            } catch {
                // Without a store the best number lasts as long as the page.
            }
        }
        show();
        become('over', `${many} ${many === 1 ? 'pad' : 'pads'}${more ? ', the best so far' : ''}`, 'Start again');
        if (board.contains(document.activeElement)) start.focus({ preventScroll: true });
    }

    function turn(way) {
        const from = game.next.at(-1) ?? game.way;
        const across = WAYS[from][0] === 0 ? WAYS[way][0] !== 0 : WAYS[way][1] !== 0;
        if (state === 'runs' && across && game.next.length < 2) game.next.push(way);
    }

    function keys(event) {
        if (state !== 'runs' || event.ctrlKey || event.metaKey || event.altKey) return;
        if (event.key === 'Escape') return board.blur();
        const way = KEYS[event.code];
        if (!way) return;
        event.preventDefault();
        turn(way);
    }

    // A swipe turns the trace as soon as it is long enough, and a longer one can turn it again.
    let from = null;
    board.addEventListener(
        'pointerdown',
        ({ clientX, clientY }) => (from = state === 'runs' ? [clientX, clientY] : null)
    );
    board.addEventListener('pointermove', ({ clientX, clientY, pointerType }) => {
        if (!from || pointerType === 'mouse') return;
        const [x, y] = [clientX - from[0], clientY - from[1]];
        if (Math.max(Math.abs(x), Math.abs(y)) < 22) return;
        turn(Math.abs(x) > Math.abs(y) ? (x < 0 ? 'left' : 'right') : y < 0 ? 'up' : 'down');
        from = [clientX, clientY];
    });

    new IntersectionObserver(([entry]) => entry.isIntersecting || pause(), { threshold: 0.5 }).observe(board);
    new ResizeObserver(build).observe(board);
    document.addEventListener('visibilitychange', pause);
    section.closest('main').addEventListener('leave', pause);
    const help = h('span', { class: 'say' }, 'Arrow keys, W A S D or a swipe. Escape stops.');
    section.querySelector('.sheet').append(board, cover, h('p', { class: 'score' }, score, help, record));
    section.querySelector('.wide').append(cross);
    section.hidden = false;
}
