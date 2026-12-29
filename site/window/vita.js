// The simulated console: its files, its applications and the rules for them.
// The names come from the demo of the app: src/demo.rs and src/demo/files.rs.

import { VITASHELL_STAYS } from './words.js';

const APPS = [
    ['DEMO00001', 'Harbour', '01.02'],
    ['DEMO00002', 'Night Train', '01.00'],
    ['DEMO00003', 'Paper Planes', '02.10'],
    ['DEMO00004', '星の旅', '01.00'],
    ['DEMO00005', 'The Very Long Name of a Small Game About a Lighthouse and Its Keeper', '01.31'],
    ['DEMO00006', 'Zażółć Gęślą Jaźń', '00.90'],
    ['DEMO00007', 'Marbles', '01.05'],
    ['DEMO00008', 'Terminal', '03.00'],
    ['VITASHELL', 'VitaShell', '02.02']
];

const NOTES = `Next time

- Save before the bridge: the keeper does not come back.
- The third lamp needs oil from the mill.
- Ask in Harbour for the night train.
`;
const PLUGINS = `# For all applications
*KERNEL
ur0:tai/vitacompanion_kernel.skprx
ur0:tai/vitastream.skprx

# The home screen
*main
ur0:tai/henkaku.suprx
ur0:tai/vitacompanion.suprx

# One application
*DEMO00002
ur0:tai/night_colours.suprx
`;

// Paths: "ux0:data/notes". A folder has `entries`, a file has a `size`.
export const join = (folder, name) => folder + (folder.endsWith(':') ? '' : '/') + name;
export const baseOf = (path) => path.split(/[/:]/).filter(Boolean).at(-1);
export const parentOf = (path) =>
    path.endsWith(':') ? null : path.includes('/') ? path.slice(0, path.lastIndexOf('/')) : path.slice(0, 4);
export const partsOf = (path) => [path.slice(0, 4), ...path.slice(4).split('/').filter(Boolean)];
export const isWithin = (path, folder) => path === folder || path.startsWith(join(folder, ''));

export const newFolder = () => ({ entries: new Map() });
export const textFile = (text, date) => ({ size: new TextEncoder().encode(text).length, text, date });

export function find(tree, path) {
    return partsOf(path).reduce((folder, name) => folder?.entries?.get(name), tree);
}

/** Put a file or a folder at this path, with the folders above it. */
export function put(tree, path, entry) {
    const names = partsOf(path);
    const last = names.pop();
    let folder = tree;
    for (const name of names) {
        if (!folder.entries.has(name)) folder.entries.set(name, newFolder());
        folder = folder.entries.get(name);
    }
    folder.entries.set(last, entry);
}

export const remove = (tree, path) => find(tree, parentOf(path))?.entries.delete(baseOf(path));

/** Every file in this entry: its path below `name`, and the file. */
export function filesIn(name, entry) {
    if (!entry.entries) return [[name, entry]];
    return [...entry.entries].flatMap(([inside, it]) => filesIn(`${name}/${inside}`, it));
}

export function count(entries) {
    const all = { files: 0, folders: 0, size: 0 };
    const add = (entry) => {
        if (!entry.entries) return [(all.files += 1), (all.size += entry.size)];
        all.folders += 1;
        entry.entries.forEach(add);
    };
    entries.forEach(add);
    return all;
}

export function newApps() {
    return APPS.map(([id, name, version], number) => ({ id, name, version, number }));
}

export function newTree(apps) {
    const tree = newFolder();
    const add = (path, entry) => put(tree, path, entry);
    for (const { id, number } of apps) {
        add(`ux0:app/${id}/eboot.bin`, { size: 4_608 });
        add(`ux0:app/${id}/data/level1.dat`, { size: 900_000 });
        add(`ux0:app/${id}/sce_sys/param.sfo`, { size: 180 });
        add(`ux0:app/${id}/sce_sys/icon0.png`, { size: 1_100, icon: number });
        add(`ux0:app/${id}/sce_sys/package/work.bin`, { size: 512 });
        if (number > 5) continue;
        for (const slot of ['slot1.dat', 'slot2.dat']) {
            add(`ux0:user/00/savedata/${id}/${slot}`, { size: 48_000 + 9_000 * number });
        }
    }
    for (let i = 0; i < 8; i += 1) {
        const time = String(9 + i).padStart(2, '0');
        add(`ux0:picture/SCREENSHOT/2026-12-${10 + i}-${time}1500.png`, { size: 1_000 + 40 * i, scene: i });
    }
    const holiday = ['Lighthouse.png', 'Mill at night.png', '駅のホーム.png', 'Święto żeglarzy.png'];
    holiday.forEach((name, i) => add(`ux0:picture/Holiday/${name}`, { size: 1_400, scene: 8 + i }));
    for (const [name, size] of [
        ['Tide', 3_100_000],
        ['Rail and Rain', 4_200_000],
        ['燈台守の歌', 2_800_000]
    ]) {
        add(`ux0:music/${name}.mp3`, { size });
    }
    add('ux0:video/Crossing the bay.mp4', { size: 21_000_000 });
    add('ux0:data/notes/next time.txt', textFile(NOTES));
    add('ux0:data/notes/買い物.txt', textFile('牛乳\n卵\nパン\n'));
    add('ux0:data/notes/Zażółć gęślą jaźń.txt', textFile('Pchnąć w tę łódź jeża lub ośm skrzyń fig.\n'));
    add('ux0:data/notes/empty.txt', textFile(''));
    add('ux0:data/packages/Harbour 1.10.vpk', { size: 6_200, vpk: 'harbour' });
    add('ux0:data/packages/Broken.vpk', { size: 80_000, vpk: 'broken' });
    add('ux0:data/marbles/settings.ini', textFile('[sound]\nmusic = 80\neffects = 100\n'));
    add('ux0:data/marbles/scores.bin', { size: 2_048 });
    for (let i = 1; i <= 40; i += 1) add(`ux0:data/levels/level ${i}.bin`, { size: 640 + 7 * i });
    add('ur0:tai/config.txt', textFile(PLUGINS));
    add('ur0:tai/boot_config.txt', textFile('# Read by the boot loader.\n'));
    for (const name of ['vitacompanion_kernel.skprx', 'vitacompanion.suprx', 'vitastream.skprx', 'henkaku.suprx']) {
        add(`ur0:tai/${name}`, { size: 4_608 });
    }
    add('ux0:id.dat', { size: 256 });
    return tree;
}

/** A folder of the computer. The console has one with this name, and one of its files. */
export function newMarbles() {
    const date = '2026-12-27 01:53';
    const files = { 'settings.ini': '[sound]\nmusic = 60\n', 'tracks.txt': 'Tide\nRail and Rain\n' };
    return { entries: new Map(Object.entries(files).map(([name, text]) => [name, textFile(text, date)])) };
}

/** The packages that the computer of the page has, and what the check of the app says about each. */
export const PACKAGES = {
    harbour: { file: 'Harbour 1.10.vpk', size: 6_200, id: 'DEMO00001', name: 'Harbour', version: '01.10' },
    broken: {
        file: 'Broken.vpk',
        size: 80_000,
        name: 'Broken.vpk',
        level: 'Danger',
        finding:
            '"eboot.bin" can remount the partitions of the firmware (SceVshBridge); a fault in it can brick the console.'
    }
};

export const PLACES = [
    ['Applications', 'ux0:app', 'app'],
    ['Saves', 'ux0:user/00/savedata', 'save'],
    ['Pictures', 'ux0:picture', 'picture'],
    ['Music', 'ux0:music', 'sound'],
    ['Videos', 'ux0:video', 'film'],
    ['Homebrew data', 'ux0:data', 'folder'],
    ['Plugins', 'ur0:tai', 'plugin'],
    ['ux0:', 'ux0:', 'drive'],
    ['ur0:', 'ur0:', 'drive']
];

// The ends of names, the kind of file, and its glyph.
const KINDS = [
    [/^eboot\.bin$/, 'Program', 'file'],
    [/\.(png|jpe?g|bmp|gif|webp)$/, 'Picture', 'picture'],
    [/\.(txt|log|md|ini|cfg|json|xml|csv)$/, 'Text', 'text'],
    [/\.(mp3|wav|ogg|flac)$/, 'Sound', 'sound'],
    [/\.(mp4|mkv|webm)$/, 'Film', 'film'],
    [/\.vpk$/, 'Package', 'package'],
    [/\.s[uk]prx$/, 'Plugin', 'plugin'],
    [/\.sfo$/, 'Description', 'file']
];

/** What an entry is, by its place and its name: the word and the glyph. */
export function kindOf(folder, name, entry) {
    if (!entry.entries) return KINDS.find(([end]) => end.test(name.toLowerCase()))?.slice(1) ?? ['File', 'file'];
    const id = /^[A-Z]{4}\d{5}$|^VITASHELL$/.test(name);
    if (id && folder === 'ux0:app') return ['Application', 'app'];
    return id && folder === 'ux0:user/00/savedata' ? ['Save', 'save'] : ['Folder', 'folder'];
}

export const isPrivate = (path) =>
    /^ux0:(license|user\/00\/(np|trophy))(\/|$)|(^ux0:id\.dat|\/work\.bin|\.rif)$/.test(path);

const SYSTEM = [
    ['ux0:tai', 'holds the plugins and their configuration'],
    ['ur0:tai', 'holds the plugins and their configuration'],
    ['ux0:user', 'holds the account, saves and trophies'],
    ['ux0:id.dat', 'ties the card to the console']
];

/** Why an entry cannot be changed, or null. */
export function lockOf(path) {
    if (isWithin(path, 'ux0:app/VITASHELL')) return `${VITASHELL_STAYS}.`;
    if (path.endsWith(':')) return `${path} is a whole partition.`;
    if (path.startsWith('ur0:tai/boot_config')) {
        return `${path} is read by the boot loader; a wrong file there can stop the console from booting.`;
    }
    const [folder, why] = SYSTEM.find(([folder]) => isWithin(path, folder)) ?? [];
    return folder ? `${path} is a system file: ${folder.slice(4)} ${why}.` : null;
}

export const isClosed = (folder) => lockOf(join(folder, 'a')) != null;

/** Why a name cannot be used, or null. */
export function badName(name) {
    if (!name || name === '.' || name === '..') return 'must not use . or ..';
    if (/[\\/:*?"<>|\p{Cc}]/u.test(name)) return 'has a character the console refuses';
    if (/[. ]$|^ /.test(name)) return 'has a name that ends in a dot or space, or starts with a space';
    return name.length > 255 ? 'has a name longer than 255 characters' : null;
}
