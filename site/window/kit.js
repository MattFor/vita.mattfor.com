// The parts of the window: elements, glyphs, buttons and movement. As in src/app/kit.rs and src/app/glyph.rs.

const calm = matchMedia('(prefers-reduced-motion: reduce)');

/** An element. `set` has attributes, and listeners under names that start with "on". */
export function h(tag, set = {}, ...inside) {
    const node = document.createElement(tag);
    for (const [name, value] of Object.entries(set)) {
        if (name.startsWith('on')) node.addEventListener(name.slice(2), value);
        else if (value !== false && value != null) node.setAttribute(name, value === true ? '' : value);
    }
    node.append(...inside.flat().filter((part) => part != null && part !== false));
    return node;
}

/** New contents for a region. The keyboard stays at the control with the same `data-key`, else it goes to `rest`. */
export function fill(region, rest, ...inside) {
    const held = region.contains(document.activeElement) && document.activeElement.dataset.key;
    region.replaceChildren(...inside.flat().filter((part) => part != null && part !== false));
    if (held === false) return;
    const same = held && region.querySelector(`[data-key="${CSS.escape(held)}"]:not(:disabled)`);
    (same || rest).focus({ preventScroll: true });
}

export function appear(node, duration = 200, delay = 0) {
    const easing = 'cubic-bezier(0.2, 0, 0.2, 1)';
    if (!calm.matches)
        return node.animate([{ opacity: 0 }, { opacity: 1 }], { duration, delay, easing, fill: 'backwards' });
}

/** Change a list and let the new entries fade in. */
export function renew(list, change) {
    const before = new Set([...list.children].map((node) => node.dataset.name));
    change();
    for (const node of list.children) if (!before.has(node.dataset.name)) appear(node);
}

// Lines on a grid of 16, and rings.
const ring = (x, y, r) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`;
const SHEET = 'M1.5 2.5H12L14.5 5V13.5H1.5Z';
const PAGE = 'M3 1.5H9L13 5.5V14.5H3ZM9 1.5V5.5H13';
const GLYPHS = {
    screen: 'M3.5 3H12.5L15 5.5V10.5L12.5 13H3.5L1 10.5V5.5ZM4.5 6H11.5V10H4.5Z',
    transfers: 'M5 14V2.5M1.5 6L5 2.5L8.5 6M11 2V13.5M7.5 10L11 13.5L14.5 10',
    setup: 'M1 4.5H3M8 4.5H15M1 11.5H8M13 11.5H15' + ring(5.5, 4.5, 2.5) + ring(10.5, 11.5, 2.5),
    folder: 'M1.5 13.5V2.5H6L8 4.5H12L14.5 7V13.5Z',
    file: PAGE,
    text: PAGE + 'M5.5 6H8M5.5 8.75H10.5M5.5 11.5H10.5',
    picture: SHEET + 'M1.5 12L5.5 8L8.5 11L10.5 9L14.5 13' + ring(8, 5.5, 1.25),
    sound: 'M6.5 11.5V1.5L12 7' + ring(4, 11.5, 2.5),
    film: SHEET + 'M6.5 5L9.5 8L6.5 11Z',
    package: 'M1.5 5.5L4.5 2.5H11.5L14.5 5.5V14H1.5ZM1.5 5.5H14.5M8 2.5V9',
    plugin: 'M4 4H10L12 6V12H4ZM1 6.5H4M1 9.5H4M12 6.5H15M12 9.5H15M6.5 1V4M9.5 1V4M6.5 12V15M9.5 12V15',
    save: 'M2.5 1.5H10L13.5 5V14.5H2.5ZM5.5 4V7M8 4V7M5 11H11',
    lock: 'M2.5 7.5H13.5V14.5H2.5ZM5 7.5V4L7 2H9L11 4V7.5' + ring(8, 11, 1),
    drive: 'M1.5 4.5H12.5L14.5 6.5V11.5H1.5ZM4 8H7.5' + ring(11.25, 8, 1),
    app: 'M2 2H11L14 5V14H2Z' + ring(8, 8, 2.5),
    up: 'M8 14V2.5M3 7.5L8 2.5L13 7.5',
    back: 'M14 8H2.5M7.5 3L2.5 8L7.5 13',
    forward: 'M2 8H13.5M8.5 3L13.5 8L8.5 13',
    reload: 'M13.5 9.5L9.5 13.5H6L2.5 10V6L6 2.5H9.5L13 6M13.5 1.5V6.5H8.5',
    list: 'M6.5 3H15M6.5 8H15M6.5 13H15' + ring(2.5, 3, 1.25) + ring(2.5, 8, 1.25) + ring(2.5, 13, 1.25),
    tiles: 'M1.5 1.5H6.5V6.5H1.5ZM9.5 1.5H12.5L14.5 3.5V6.5H9.5ZM1.5 9.5H6.5V14.5H1.5ZM9.5 9.5H14.5V14.5H9.5Z',
    search: 'M9.75 9.75L14.5 14.5' + ring(6.5, 6.5, 4.75),
    pin: 'M8 8.5V15' + ring(8, 5, 3.5),
    fetch: 'M8 1.5V10M4 6L8 10L12 6M1.5 10V14H14.5V10',
    send: 'M8 10.5V2M4 6L8 2L12 6M1.5 10V14H14.5V10'
};

export function glyph(name) {
    const picture = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    const line = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    picture.setAttribute('viewBox', '0 0 16 16');
    picture.setAttribute('aria-hidden', 'true');
    picture.classList.add('glyph');
    line.setAttribute('d', GLYPHS[name]);
    picture.append(line);
    return picture;
}

/**
 * A button. `why` is null when it can be used, else the reason why not, which can be empty.
 * With `tool` it shows only its glyph, and its name is a tooltip.
 */
export function button(name, act, { kind, icon, tool, keys, why = null, chosen, key = name } = {}) {
    const set = {
        type: 'button',
        class: ['key', kind, tool && 'tool'].filter(Boolean).join(' '),
        disabled: why != null,
        title: why || (tool ? name : null),
        'aria-label': tool ? name : null,
        'aria-pressed': chosen == null ? null : String(chosen),
        'data-key': key,
        onclick: act
    };
    return h('button', set, icon && glyph(icon), !tool && h('span', {}, name), keys && h('small', {}, keys));
}

/** What a place says when it has nothing to show. */
export const empty = (icon, what, fix, next) =>
    h('div', { class: 'empty' }, glyph(icon), h('strong', {}, what), fix && h('p', {}, fix), next);

/** The first row of a section: its name, then what can be done. */
export const header = (name, ...tools) => h('div', { class: 'head' }, h('h3', {}, name), tools);
