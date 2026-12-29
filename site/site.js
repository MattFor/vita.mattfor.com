// The pages are complete without this file. It lights the trace and the parts it has reached, changes pages without a
// new load, adds the buttons that copy commands, and starts the window and the game of the start page.

const root = document.documentElement;
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const ease = 'cubic-bezier(0.2, 0, 0.2, 1)';

// Chat apps paint the bar beside a link in the gold of the trace. The browser gets the ground of the page.
const dark = matchMedia('(prefers-color-scheme: dark)');
const paint = () => {
    document.querySelector('meta[name="theme-color"]').content = dark.matches ? '#0c2226' : '#eef1ef';
};
dark.addEventListener('change', paint);
paint();

// The trace.

const foot = document.querySelector('footer');
let marks = [];
let fills = [];
let rest;
let asked = false;

/** The line has reached 60 % of the height of the window. On the last stretch it runs down to the edge of the board. */
function light() {
    asked = false;
    const high = innerHeight;
    const left = root.scrollHeight - high - scrollY;
    const below = Math.round(high * Math.max(0, Math.min(0.4, left / high / 2)));
    if (below !== rest) for (const fill of fills) fill.style.transform = `translateY(${-below}px)`;
    rest = below;
    const tops = marks.map((mark) => mark.getBoundingClientRect().top);
    // A name at the route has a pad of its own. All others stand for the part that they are in.
    marks.forEach((mark, i) => {
        const part = mark.matches('h3') ? mark : mark.closest('.node');
        part.classList.toggle('on', tops[i] <= high - rest);
    });
    // The card is in its slot from the first time that the end of the page is in view.
    if (left < 40) foot.classList.add('seated');
    root.classList.toggle('traced', !calm.matches);
}

function ask() {
    if (!asked) requestAnimationFrame(light);
    asked = true;
}

function look() {
    marks = [...document.querySelectorAll('.node > :is(.pad, .contact, .route), .route h3')];
    fills = [...document.querySelectorAll('.run > i')];
    rest = null;
    light();
}

addEventListener('scroll', ask, { passive: true });
new ResizeObserver(ask).observe(document.body);
calm.addEventListener('change', ask);

// What a page needs, once for each page.

function addCopy(block) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = 'Copy';
    button.addEventListener('click', async () => {
        try {
            await navigator.clipboard.writeText(block.querySelector('pre').textContent);
            button.textContent = 'Copied';
        } catch {
            getSelection().selectAllChildren(block.querySelector('pre'));
            button.textContent = 'Press Ctrl+C';
        }
        setTimeout(() => (button.textContent = 'Copy'), 2000);
    });
    block.append(button);
}

async function prepare(main) {
    main.querySelectorAll('.copy').forEach(addCopy);
    const parts = [
        ['#window', '/window/window.js'],
        ['#route', '/route.js']
    ];
    for (const [name, file] of parts) {
        const part = main.querySelector(name);
        if (part) (await import(file)).mount(part);
    }
}

// Pages. Each one stays as it was left, so the window and the game go on where they were.

const links = [...document.querySelectorAll('.top nav a')];
const first = { title: document.title, main: document.querySelector('main'), sheets: sheetsOf(document) };
const pages = new Map([[location.pathname, Promise.resolve(first)]]);
const places = new Map();
let here = history.state?.id ?? Date.now();
let turns = 0;

function load(path) {
    if (!pages.has(path)) {
        const page = read(path);
        pages.set(path, page);
        page.catch(() => pages.delete(path));
    }
    return pages.get(path);
}

function sheetsOf(page) {
    return [...page.querySelectorAll('link[rel=stylesheet]')].map((link) => link.getAttribute('href'));
}

async function read(path) {
    const answer = await fetch(path);
    if (!answer.ok) throw new Error(`${path}: ${answer.status}`);
    const next = new DOMParser().parseFromString(await answer.text(), 'text/html');
    const main = document.adoptNode(next.querySelector('main'));
    const sheets = sheetsOf(next);
    for (const href of sheets) {
        if (sheetsOf(document).includes(href)) continue;
        // It is loaded, but it does nothing to the page that is still open.
        const sheet = Object.assign(document.createElement('link'), { rel: 'stylesheet', href, media: 'not all' });
        await new Promise((resolve, reject) => {
            Object.assign(sheet, { onload: resolve, onerror: reject });
            document.head.append(sheet);
        });
    }
    await prepare(main);
    return { title: next.title, main, sheets };
}

/** The gold pad goes along the line to the pad of the new page. */
function travel(path) {
    const from = links.find((link) => link.hasAttribute('aria-current'));
    const to = links.find((link) => link.pathname === path);
    if (from === to) return;
    from?.removeAttribute('aria-current');
    to?.setAttribute('aria-current', 'page');
    if (!from || !to || calm.matches) return;
    const middle = (link) => link.getBoundingClientRect().left + link.offsetWidth / 2;
    const frames = [{ transform: `translateX(${middle(from) - middle(to)}px)` }, { transform: 'none' }];
    to.animate(frames, { duration: 350, easing: ease, pseudoElement: '::after' });
}

async function show(path, id, push) {
    const turn = (turns += 1);
    travel(path);
    let page;
    try {
        page = await load(path);
    } catch {
        return push ? location.assign(path) : location.reload();
    }
    if (turn !== turns) return;
    places.set(here, scrollY);
    if (push) history.pushState({ id }, '', path);
    here = id;
    const old = document.querySelector('main');
    if (old !== page.main) {
        old.dispatchEvent(new Event('leave'));
        for (const link of document.querySelectorAll('link[rel=stylesheet]'))
            link.media = page.sheets.includes(link.getAttribute('href')) ? 'all' : 'not all';
        old.replaceWith(page.main);
        document.title = page.title;
        if (!calm.matches) page.main.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200, easing: ease });
        const name = page.main.querySelector('h1');
        name.tabIndex = -1;
        name.focus({ preventScroll: true });
    }
    scrollTo({ top: places.get(id) ?? 0, behavior: 'instant' });
    look();
}

/** The page that a link opens, if this file can show it. */
function pageOf(event) {
    const link = event.target.closest?.('a[href]');
    if (!link || link.origin !== location.origin || link.hash || link.target) return null;
    return links.some(({ pathname }) => pathname === link.pathname) ? link.pathname : null;
}

document.addEventListener('click', (event) => {
    if (event.defaultPrevented || event.button) return;
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    const path = pageOf(event);
    if (!path) return;
    event.preventDefault();
    if (path === location.pathname) scrollTo({ top: 0 });
    else show(path, Date.now(), true);
});
for (const kind of ['pointerover', 'focusin']) {
    document.addEventListener(kind, (event) => {
        const path = pageOf(event);
        if (path) load(path).catch(() => {});
    });
}
addEventListener('popstate', ({ state }) => {
    // The link to the content is a place in the page, which the browser finds by itself.
    if (state || !location.hash) show(location.pathname, state?.id ?? 0, false);
});

// After a reload, or on the way back from another site, the browser finds the place by itself.
history.replaceState({ id: here }, '');
history.scrollRestoration = 'manual';
addEventListener('pagehide', () => (history.scrollRestoration = 'auto'));
addEventListener('pageshow', () => (history.scrollRestoration = 'manual'));

look();
prepare(document.querySelector('main'));
