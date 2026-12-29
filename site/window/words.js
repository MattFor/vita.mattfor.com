// The sentences of the app, from src/text.rs.

export const plural = (count, one, many) => `${number(count)} ${count === 1 ? one : many}`;
export const number = (count) => String(count).replace(/\B(?=(\d{3})+$)/g, '\u00A0');
export const entries = (count) => plural(count, 'entry', 'entries');
const was = (count) => (count === 1 ? 'was' : 'were');
const sentences = (...parts) => parts.filter(Boolean).join(' ');

export function bytes(count) {
    if (count < 1e6) return `${Math.ceil(count / 1000)} kB`;
    return count < 1e9 ? `${(count / 1e6).toFixed(1)} MB` : `${(count / 1e9).toFixed(2)} GB`;
}

/** Up to three names, and how many more there are. */
export function names(list) {
    const more = list.length > 3 ? [`${list.length - 3} more`] : [];
    const shown = [...list.slice(0, 3), ...more];
    return shown.length < 2 ? (shown[0] ?? '') : `${shown.slice(0, -1).join(', ')} and ${shown.at(-1)}`;
}

/** `12 files in 3 folders, 4.5 MB`. */
export function tally({ files, folders, size }) {
    return `${plural(files, 'file', 'files')}${folders ? ` in ${plural(folders, 'folder', 'folders')}` : ''}, ${bytes(size)}`;
}

export const UNTIMED =
    'Over USB the app does not see every change to a file. If an application still uses these files, end it first.';
export const PRIVATE = 'This is account or licence data. The app does not read or copy it.';
export const VITASHELL_STAYS = 'VitaShell stays: it is what repairs a Vita';
export const NOT_OPENED =
    'Only pictures, sound, films, texts and PDF files open here, because another file can be a program. Copy it to the computer.';
export const ICON_STAYS =
    'The icon of the application stays on the home screen. To remove both, use Remove on the Apps tab.';
export const BROKE = 'The connection to the Vita broke. The app connects again by itself.';
export const PICTURE = 'Screen of the Vita. While it has the focus, keys go to the Vita. Tab or Esc gives it back.';

export const closed = (folder) => `The app puts nothing into ${folder}: it belongs to the system of the Vita.`;
export const opened = (name) => `${name} opens as a copy that cannot be changed. Nothing goes back to the Vita.`;
export const taken = (name) => `${name} exists in this folder already. Type another name.`;
export const badName = (why) => `This name cannot be used: ${why}.`;
export const pausedBy = (what) => `Buttons are paused while ${what}. Video can lose pictures.`;

export const chosen = (count, size) => `${number(count)} chosen${size ? `, ${bytes(size)}` : ''}`;
export const deleteTitle = (list) => `Delete ${list.length === 1 ? list[0] : entries(list.length)}?`;
export const fromFolder = (list, folder) =>
    list.length === 1 ? `It is in ${folder}.` : `${names(list)}, all in ${folder}.`;
export const goes = (all) => `${tally(all)} go from the Vita. This cannot be undone.`;

export const replaces = (id, old, version) =>
    `${id} is installed already, version ${old}. This package, version ${version}, replaces it. If it runs, it is ended first. ` +
    `This can replace its whole folder, ux0:app/${id}. To keep files that were added there, copy them first.`;

/** What a transfer found where it goes: `clashes` and `folders` exist there, `others` is how many files are new. */
export function exists({ clashes, folders, others }, here) {
    const [count, place] = [clashes.length, here ? 'on this computer' : 'on the Vita'];
    const first = clashes[0]?.name.split('/').at(-1);
    const files = (n) => plural(n, 'file', 'files');
    let there = `${number(count)} files exist ${place} already, such as ${first}.`;
    if (folders.length) there = `The folder ${folders[0]} exists ${place} already and is not empty.`;
    else if (count === 1) there = `${first} exists ${place} already.`;
    let effect = others ? `${plural(others, 'other is', 'others are')} new.` : '';
    if (folders.length) {
        effect = `This ${sentences(others && `adds ${files(others)}`, others && count && 'and', count && `replaces ${files(count)}`)}.`;
    }
    const stays = folders.length && 'Files that are only there stay.';
    return sentences(there, effect, stays, here ? 'Nothing was copied yet.' : 'Nothing was sent yet.');
}

export function replaceTitle({ clashes, folders }) {
    if (!clashes.length) return `Add files to ${folders[0]}?`;
    return `Replace ${clashes.length === 1 ? clashes[0].name.split('/').at(-1) : `${number(clashes.length)} files`}?`;
}

const stamp = ({ size, date }) =>
    `${size < 10000 ? plural(size, 'byte', 'bytes') : bytes(size)}${date ? `, ${date}` : ''}`;
export const sides = ({ old, now }, here) => [
    `${here ? 'On this computer' : 'On the Vita'}: ${stamp(old)}`,
    `${here ? 'From the Vita' : 'From this computer'}: ${stamp(now)}`
];

/** What was done to all of it: `did` is "sent", "deleted" or "installed". */
export const did = (list, did) => `${names(list)} ${was(list.length)} ${did}.`;
export const cancelled = (list) => did(list, 'cancelled');
export const kept = (count) =>
    count ? `${plural(count, 'file that exists was', 'files that exist were')} not replaced.` : '';
export const leftOut = (count) =>
    count ? `${plural(count, 'account or licence file was', 'account or licence files were')} left out.` : '';
export const isDone = (list, did) => `${names(list)} ${list.length === 1 ? 'is' : 'are'} ${did}`;
export { sentences };
