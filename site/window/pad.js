// The buttons of the console as line art: shapes, signs and keys, and a trace from each button to the picture.
// The shapes and their places are measured on a console of the first model: one unit is a pixel of its screen in half
// size. A view has its size, more art, the middle of each button, its trace, and how much larger the buttons are.

import { h } from './kit.js';

const oval = (x, y = x) => `M${-x} 0a${x} ${y} 0 1 0 ${2 * x} 0a${x} ${y} 0 1 0 ${-2 * x} 0`;
const arm = (name, key, turn, x, y) => ({
    name,
    key: [key, 23 * x, 23 * y],
    shape: 'M-16.5-39Q-16.5-45-10.5-45H10.5Q16.5-45 16.5-39V-21L3.5-8Q0-4.5-3.5-8L-16.5-21Z',
    sign: 'M0-40L4-34H-4Z',
    turn,
    box: [27 * x - 18, 27 * y - 18, 36, 36]
});
// The key is at the inner side of its button.
const face = (name, key, sign, x, y) => ({
    name,
    key: [key, 12 * x, 12 * y],
    middle: [35.5 * x, 35.5 * y],
    shape: oval(15),
    sign,
    box: [35.5 * x - 18, 35.5 * y - 18, 36, 36]
});
const stick = (name, keys) => ({
    name,
    shape: oval(32),
    knob: oval(23.5),
    letters: [...keys].map((key, i) => [key, [0, -14, 0, 14][i], [-14, 0, 14, 0][i]]),
    box: [-32, -32, 64, 64]
});
const small = (name, key) => ({
    name,
    text: [name, 0, 0],
    key: [key, 0, 17],
    shape: oval(16.5, 9.5),
    box: [-20, -12, 40, 36]
});
const shoulder = (name, key, side) => ({
    name,
    text: [name, -8 * side, 2],
    key: [key, 11 * side, -2],
    shape: 'M-35.5 12.5C-17.5-2 7.5-13 35-14.5L30-10C22.5 0 13 9.5-4 11Z',
    flip: side < 0,
    box: [-37, -20, 74, 36]
});

export const PARTS = {
    l: shoulder('L', 'Q', 1),
    r: shoulder('R', 'E', -1),
    up: arm('Up', 'W', 0, 0, -1),
    right: arm('Right', 'D', 90, 1, 0),
    down: arm('Down', 'S', 180, 0, 1),
    left: arm('Left', 'A', 270, -1, 0),
    triangle: face('Triangle', 'V', 'M0-7L7 5H-7Z', 0, -1),
    circle: face('Circle', 'C', oval(6.5), 1, 0),
    cross: face('Cross', 'X', 'M-5.5-5.5L5.5 5.5M5.5-5.5L-5.5 5.5', 0, 1),
    square: face('Square', 'Z', 'M-5.5-5.5H5.5V5.5H-5.5Z', -1, 0),
    stickl: stick('Left stick', 'TFGH'),
    stickr: stick('Right stick', 'IJKL'),
    select: small('Select', 'Backspace'),
    start: small('Start', 'Enter'),
    ps: { name: 'PS', text: ['PS', -5, 0], key: ['P', 13, 0], shape: oval(26, 14), box: [-26, -14, 52, 28] }
};

const text = (kind, [words, x, y]) => `<text class="${kind}" x="${x}" y="${y}">${words}</text>`;

function draw({ size: [wide, high], art = '', at, lines = {}, scale = 1 }) {
    const drawn = new Set();
    const parts = Object.entries(at).map(([id, [x, y]]) => {
        const { shape, sign, knob, letters = [], middle = [0, 0], turn = 0, flip, ...part } = PARTS[id];
        const turned = `translate(${middle}) ${flip ? 'scale(-1 1)' : `rotate(${turn})`}`;
        const line = lines[id];
        // Some buttons share a trace.
        const below = line && !drawn.has(line) ? `<path class="line" d="${line}"/>` : '';
        drawn.add(line);
        return `${below}<g data-of="${id}">
            ${line ? `<path class="lit" pathLength="1" d="${line}"/>` : ''}
            <g transform="translate(${x} ${y}) scale(${scale})">
                <path class="shape" transform="${turned}" d="${shape}"/>
                ${sign ? `<path class="sign" transform="${turned}" d="${sign}"/>` : ''}
                ${knob ? `<g class="knob"><path d="${knob}"/>${letters.map((it) => text('key-name', it)).join('')}</g>` : ''}
                ${part.text ? text('name', part.text) : ''}
                ${part.key ? text('key-name', part.key) : ''}
            </g>
        </g>`;
    });
    return `<svg viewBox="0 0 ${wide} ${high}" aria-hidden="true">${art}${parts.join('')}</svg>`;
}

/**
 * The buttons of all views, which are one set for the pointer. `press(id, down, event)` hears a press and its end. A
 * finger that slides to the next button presses that one.
 */
export function pad(views, press) {
    const board = h('div', { class: 'console' });
    board.innerHTML = views.map(draw).join('');
    const down = new Map();
    const lift = ({ pointerId }) => {
        if (down.has(pointerId)) press(down.get(pointerId), false);
        down.delete(pointerId);
    };
    const over = ({ clientX, clientY }) => {
        const node = document.elementFromPoint(clientX, clientY)?.closest('[data-button]');
        return board.contains(node) ? node.dataset.button : null;
    };
    for (const id of Object.keys(views[0].at)) {
        const place = ({ size: [wide, high], at, scale = 1 }, i) => {
            if (!at[id]) return `--d${i}:none`;
            const [x, y, w, tall] = PARTS[id].box.map((part) => part * scale);
            const parts = [(at[id][0] + x) / wide, (at[id][1] + y) / high, w / wide, tall / high];
            return parts.map((part, n) => `--${'xywh'[n]}${i}:${(part * 100).toFixed(2)}%`).join(';');
        };
        const key = PARTS[id].letters?.map(([letter]) => letter).join(' ') ?? PARTS[id].key[0];
        const button = h('button', {
            type: 'button',
            tabindex: -1,
            'data-button': id,
            'aria-label': PARTS[id].name,
            title: `${PARTS[id].name}: ${key}`,
            style: views.map(place).join(';'),
            onpointerdown: (event) => {
                event.preventDefault();
                if (event.button) return;
                button.setPointerCapture(event.pointerId);
                down.set(event.pointerId, id);
                press(id, true, event);
            },
            onpointermove: (event) => {
                const was = down.get(event.pointerId);
                if (!was) return;
                const now = PARTS[was].knob ? was : (over(event) ?? was);
                if (now === was && !PARTS[was].knob) return;
                if (now !== was) press(was, false);
                down.set(event.pointerId, now);
                press(now, true, event);
            },
            onpointerenter: () => light(board, id, true, 'near'),
            onpointerleave: () => light(board, id, false, 'near'),
            onpointerup: lift,
            onpointercancel: lift,
            // A screen reader clicks without a pointer.
            onclick: (event) => {
                if (event.detail) return;
                press(id, true, event);
                setTimeout(() => press(id, false), 200);
            }
        });
        board.append(button);
    }
    return board;
}

export function light(board, id, on, kind = 'held') {
    for (const node of board.querySelectorAll(`[data-of=${id}]`)) node.classList.toggle(kind, on);
}
