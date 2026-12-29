// The pictures of the simulated console, drawn as the demo of the app draws them: src/demo/files.rs, src/demo.rs and
// src/demo/scene.rs.

const drawn = new Map();

/** A picture as an address of data. `colour` tells the colour of a pixel. */
function raster(name, width, height, colour) {
    if (!drawn.has(name)) {
        const canvas = Object.assign(document.createElement('canvas'), { width, height });
        const context = canvas.getContext('2d');
        const image = context.createImageData(width, height);
        for (let i = 0; i < width * height; i += 1) {
            image.data.set([...colour(i % width, Math.floor(i / width)), 255], i * 4);
        }
        context.putImageData(image, 0, 0);
        drawn.set(name, canvas.toDataURL());
    }
    return drawn.get(name);
}

const SKIES = [
    [126, 178, 200],
    [236, 176, 128],
    [40, 52, 92],
    [188, 206, 190]
];

/** Hills under a sky with a sun. */
export function hills(number) {
    const sky = SKIES[number % 4];
    const land = [70 + number * 9, 104 - number * 4, 84 + number * 3];
    const colours = [sky, sky.map((c) => Math.min(255, c + 26)), [250, 232, 190], land, land.map((c) => c >> 1)];
    const sun = [40 + ((17 * number) % 170), 30 + ((5 * number) % 34)];
    const ridge = (x, base, high, wide) =>
        base + high * (Math.sin(x / wide + number) + 0.4 * Math.sin((x / wide) * 2.7 + number));
    return raster(`hills ${number}`, 240, 136, (x, y) => {
        if (y > ridge(x, 112, 9, 31)) return colours[4];
        if (y > ridge(x, 88, 13, 47)) return colours[3];
        if ((x - sun[0]) ** 2 + (y - sun[1]) ** 2 < 170) return colours[2];
        return colours[y > 62 ? 1 : 0];
    });
}

const base = (number) => [40 + number * 13, 90 + number * 7, 150 - number * 9];
const light = (colour) => colour.map((c) => c + 60);

/** The icon of an application: two colours. */
export function icon(number) {
    return raster(`icon ${number}`, 128, 128, (x, y) => ((x + y * 2) % 192 < 64 ? light(base(number)) : base(number)));
}

// The game that the console shows: a lamp that walks past hills in the evening, in cells of 4 by 4 pixels.
export const [WIDE, HIGH] = [240, 136];
const PATH = 116;
const NONE = 255;
const EVENING = [
    [0x1e, 0x55, 0x60],
    [0x2f, 0x74, 0x7a],
    [0xf1, 0xc4, 0x6a],
    [0x20, 0x5a, 0x5f],
    [0x15, 0x43, 0x48],
    [0x0f, 0x32, 0x37],
    [0x5c, 0x7f, 0x72],
    [0x3c, 0x5e, 0x57],
    [0x0a, 0x1e, 0x21],
    [0xe8, 0xef, 0xea],
    [0xe2, 0xb2, 0x53],
    [0xff, 0xf1, 0xc2],
    [0x9a, 0x9c, 0x72]
];
const [SKY, DUSK, SUN, FAR, NEAR, TREES, GRASS, SOIL, DEEP, FRAME, GLASS, FLAME, LIT] = EVENING.keys();
const LETTERS = { f: FRAME, g: GLASS, w: FLAME };
const LAMP =
    '...fff...|..f...f..|..fffff..|.fffffff.|..ggwgg..|..gwwgg..|..gwwwg..|..ggwgg..|.fffffff.|..f...f..'.split('|');
const LEGS = ['..f...f..|.f.....f.|.ff....ff', '...f.f...|...f.f...|...ffff..'].map((step) => step.split('|'));

/** Something that comes again after `wide` cells. It moves one cell for `slow` steps of the lamp. */
function layer(slow, wide, colour) {
    const cells = Uint8Array.from({ length: wide * HIGH }, (_, i) => colour(i % wide, Math.floor(i / wide)) ?? NONE);
    return { slow, wide, cells };
}

const ridge = (x, wide, base, high, [slow, fast]) => {
    const at = (x / wide) * 2 * Math.PI;
    return Math.floor(base - high * (Math.sin(at * slow) + 0.4 * Math.sin(at * fast + 1)));
};

function layers() {
    const top = (x) => ridge(x, 360, 101, 6, [3, 7]);
    const trees = [22, 31, 37, 118, 171, 180, 188, 262, 270, 331];
    const blades = [9, 11, 27, 45, 48, 73, 90, 92, 121, 139, 143, 160, 185, 203, 207, 230];
    const stones = ['12 120', '41 122', '77 119', '104 126', '133 121', '171 123', '196 129', '238 120'];
    return [
        layer(Infinity, 240, (x, y) => ((x - 168) ** 2 + (y - 63) ** 2 < 240 ? SUN : y < 62 ? SKY : DUSK)),
        layer(5, 300, (x, y) => (y >= ridge(x, 300, 82, 12, [2, 5]) ? FAR : null)),
        layer(2, 360, (x, y) => {
            // A tree is wider in the lower part of each of its three steps.
            const tree = trees.some((at) => {
                const down = y + 14 - top(at);
                return down >= 0 && down < 15 && Math.abs(x - at) <= Math.floor((down % 5) / 2) + Math.floor(down / 5);
            });
            return tree ? TREES : y >= top(x) ? NEAR : null;
        }),
        layer(1, 256, (x, y) => {
            const stone = stones.includes(`${x} ${y}`) || stones.includes(`${x - 1} ${y}`);
            if (y < PATH && ((x % 64 < 2 && y >= PATH - 9) || y === PATH - 7)) return DEEP;
            if (y < PATH) return y >= PATH - 2 && blades.includes(x) ? GRASS : null;
            if (y < PATH + 2) return GRASS;
            return y < PATH + 8 ? (stone ? GRASS : SOIL) : stone ? SOIL : DEEP;
        })
    ];
}

let world;

/**
 * Draw the game: where the lamp stands on the screen, how far the hills went, how high it jumps, whether it ducks, its
 * step, whether it burns, which hour it is, and how wide its light is.
 */
export function drawGame(canvas, { x, way, up, low, step, burns, hour, glow }) {
    world ??= layers();
    const context = canvas.getContext('2d');
    const image = context.createImageData(WIDE, HIGH);
    const shades = EVENING.map((colour, i) => {
        // At the other hours the sky has the colours of the pictures.
        if (hour && i <= DUSK) return SKIES[hour - 1].map((c) => c + 26 * i);
        return !burns && (i === GLASS || i === FLAME) ? EVENING[NEAR] : colour;
    });
    const set = (column, row, colour) => {
        if (column >= 0 && column < WIDE && row >= 0 && row < HIGH) {
            image.data.set([...shades[colour], 255], (row * WIDE + column) * 4);
        }
    };
    for (let y = 0; y < HIGH; y += 1) {
        for (let column = 0; column < WIDE; column += 1) {
            // The nearest layer that has something here.
            for (const { slow, wide, cells } of world.toReversed()) {
                const at = (((column + Math.floor(way / slow)) % wide) + wide) % wide;
                const colour = cells[y * wide + at];
                if (colour === NONE) continue;
                set(column, y, colour);
                break;
            }
        }
    }
    const light = burns ? 2 + (up >> 2) + glow : -9;
    for (let column = x - light; column < x + 9 + light; column += 1) {
        for (const row of [PATH, PATH + 1]) set(column, row, LIT);
    }
    const rows = [...LAMP, ...(low ? [] : LEGS[up ? 0 : step])];
    rows.forEach((row, i) => {
        [...row].forEach((letter, column) => {
            if (LETTERS[letter]) set(x + column, PATH + 1 - rows.length - up + i, LETTERS[letter]);
        });
    });
    context.putImageData(image, 0, 0);
}

/** The home screen: a bubble for each application. */
export function drawHome(canvas, apps) {
    const context = canvas.getContext('2d');
    context.fillStyle = '#143b41';
    context.fillRect(0, 0, WIDE, HIGH);
    let left = [...apps];
    [3, 4, 3].forEach((many, row) => {
        const y = 28 + row * 40;
        const line = left.slice(0, many);
        left = left.slice(many);
        line.forEach(({ number }, i) => {
            const x = 120 + (i - (many - 1) / 2) * 46;
            context.save();
            context.beginPath();
            context.arc(x, y, 16, 0, 7);
            context.clip();
            context.fillStyle = `rgb(${base(number)})`;
            context.fillRect(x - 16, y - 16, 32, 32);
            context.fillStyle = `rgb(${light(base(number))})`;
            context.beginPath();
            context.moveTo(x - 16, y + 6);
            context.lineTo(x + 16, y - 12);
            context.lineTo(x + 16, y);
            context.lineTo(x - 16, y + 18);
            context.fill();
            context.restore();
        });
    });
}
