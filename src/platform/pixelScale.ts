/**
 * Pixel-perfect integer scaling for the game + matching cursors.
 *
 * Goal: every art pixel maps to a whole number `n` of *device* pixels.
 * The CSS zoom needed for that is `n / devicePixelRatio`, e.g.
 *   - 1dppx monitor, n=2  -> zoom 2
 *   - 2dppx Mac,     n=3  -> zoom 1.5   (why 1.5 "just looked crisp")
 *   - 1.25 Windows,  n=2  -> zoom 1.6
 *
 * Cursor images ignore page zoom entirely, so they're rebuilt at the same `n`
 * from the 1x PNGs (nearest-neighbour via canvas) and declared through
 * `image-set(... <dpr>x)` so the browser shows them at exactly `n` device px
 * per art pixel.
 *
 * Writes to <html>:
 *   --game-zoom                      consumed by `main { zoom: ... }`
 *   --cursor_default, --cursor_pointer, --cursor_chat,
 *   --cursor_interact, --cursor_observe, --cursor_navigate
 */

import pra from '@/assets/ui/cursors/pra.png';
import point from '@/assets/ui/cursors/point.png';
import prChat from '@/assets/ui/cursors/pr_chat.png';
import prObs from '@/assets/ui/cursors/pr_obs.png';
import nav from '@/assets/ui/cursors/nav.png';
import { loadImage } from '@/shared/utils/loadImage';

const CURSORS: Record<string, string> = {
    '--cursor_default': pra,
    '--cursor_pointer': point,
    '--cursor_chat': prChat,
    '--cursor_interact': pra,
    '--cursor_observe': prObs,
    '--cursor_navigate': nav,
};

/** Browsers ignore cursor images larger than this (in image px). */
const MAX_CURSOR_PX = 128;

const root = document.documentElement;

/**
 * Firefox supports `zoom` but it's completely scuffed.
 * Use transform for firefox instead.
 */
const USE_TRANSFORM = CSS.supports('-moz-orient', 'block');

let appliedZoom = NaN;
let deviceScale = NaN;
let appliedDpr = NaN;
let cursorBuild = 0;

function computeZoom(game: HTMLElement, dpr: number): number {
    // offsetWidth/Height = unzoomed layout size, regardless of current zoom.
    const w = game.offsetWidth;
    const h = game.offsetHeight;
    if (!w || !h) return 1;

    const n = Math.floor(Math.min(
        (window.innerWidth * dpr) / w,
        (window.innerHeight * dpr) / h,
    ));
    const zoom = n / dpr;

    // Never shrink below 1:1 CSS px. If the window is too small for a crisp
    // integer scale, accept non-integer device scaling (same as plain zoom 1).
    return zoom >= 1 ? zoom : 1;
}

const imageCache = new Map<string, Promise<HTMLImageElement>>();
function getImage(src: string) {
    let p = imageCache.get(src);
    if (!p) imageCache.set(src, p = loadImage(src));
    return p;
}

async function buildCursor(src: string, n: number, dpr: number): Promise<string> {
    const img = await getImage(src);
    const scale = Math.max(1, Math.min(n, Math.floor(
        MAX_CURSOR_PX / Math.max(img.naturalWidth, img.naturalHeight),
    )));

    const canvas = document.createElement('canvas');
    canvas.width = img.naturalWidth * scale;
    canvas.height = img.naturalHeight * scale;
    const ctx = canvas.getContext('2d')!;
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

    // Declared resolution `dpr * scale / n` displays the image at `n` device
    // px per art px (or less, if clamped by MAX_CURSOR_PX).
    const res = (dpr * scale) / n;
    return `image-set(url("${canvas.toDataURL()}") ${res}x), auto`;
}

async function applyCursors(n: number, dpr: number) {
    const build = ++cursorBuild;
    const entries = await Promise.all(
        Object.entries(CURSORS).map(async ([prop, src]) =>
            [prop, await buildCursor(src, n, dpr)] as const),
    );
    if (build !== cursorBuild) return; // superseded by a newer resize
    for (const [prop, value] of entries) root.style.setProperty(prop, value);
}

function update(game: HTMLElement) {
    const dpr = window.devicePixelRatio || 1;
    const zoom = computeZoom(game, dpr);

    if (zoom !== appliedZoom) {
        appliedZoom = zoom;
        root.style.setProperty('--game-zoom', String(zoom));
        root.classList.toggle('scale-via-transform', USE_TRANSFORM && zoom !== 1);
    }

    const n = Math.max(1, Math.round(zoom * dpr));
    if (n !== deviceScale || dpr !== appliedDpr) {
        deviceScale = n;
        appliedDpr = dpr;
        applyCursors(n, dpr).catch(err =>
            console.warn('[pixelScale] cursor build failed, using CSS fallbacks', err));
    }
}

/**
 * Device pixels per art (CSS) pixel the game is currently displayed at,
 * i.e. `round(zoom * devicePixelRatio)`. Integer whenever the game is crisp.
 * Canvases should use this as their pixel ratio so their backing store maps
 * 1:1 to device pixels and the browser never resamples them.
 */
export function getDeviceScale(): number {
    return Number.isNaN(deviceScale)
        ? Math.max(1, Math.round(window.devicePixelRatio || 1))
        : deviceScale;
}

/**
 * Start keeping the game integer-scaled. Call once after the game root mounts.
 * @returns cleanup function
 */
export function initPixelScale(game: HTMLElement): () => void {
    let frame = 0;
    const schedule = () => {
        cancelAnimationFrame(frame);
        frame = requestAnimationFrame(() => update(game));
    };

    // devicePixelRatio changes (window dragged to another monitor, browser zoom)
    // don't always fire `resize`, so watch the current resolution too.
    let dprQuery: MediaQueryList | undefined;
    const watchDpr = () => {
        dprQuery?.removeEventListener('change', onDprChange);
        dprQuery = window.matchMedia(`(resolution: ${window.devicePixelRatio}dppx)`);
        dprQuery.addEventListener('change', onDprChange);
    };
    const onDprChange = () => { watchDpr(); schedule(); };

    // Game root's natural size changes between login / game layouts.
    const ro = new ResizeObserver(schedule);
    ro.observe(game);

    window.addEventListener('resize', schedule);
    watchDpr();
    update(game);

    return () => {
        cancelAnimationFrame(frame);
        ro.disconnect();
        window.removeEventListener('resize', schedule);
        dprQuery?.removeEventListener('change', onDprChange);
    };
}
