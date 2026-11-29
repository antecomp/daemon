import { CamUpdate, Pose, SwayLimits } from "@/3d/cam/cam.types";
import createCamera from "@/3d/cam/createCamera";
import { XYZ } from "@/shared/types/3d.types";
import nearestAngle from "@/shared/utils/nearestAngle";
import { Motor, type Element3D, type RenderTask, type Scene } from "lume";
import { onCleanup, onMount } from "solid-js";
import { clamp } from "three/src/math/MathUtils.js";

const MOVE_SPEED = 180; // units per second
const TURN_SPEED = 90; // degrees per second
const DRAG_SENSITIVITY = 0.05; // degrees per pixel
const SPEED_STEP = 1.5;
const FAST_MULT = 4;
const PRECISE_MULT = 0.2;
const MAX_PITCH = 90;
const DEFAULT_SWAY: SwayLimits = { maxYaw: 30, maxPitch: 20 };

/** Keys that act for as long as they're held. */
const HELD_KEYS = new Set([
    'KeyW', 'KeyA', 'KeyS', 'KeyD', 'Space', 'KeyQ',
    'KeyI', 'KeyJ', 'KeyK', 'KeyL',
    'ShiftLeft', 'ShiftRight', 'AltLeft', 'AltRight',
]);

function isTyping(target: EventTarget | null) {
    return target instanceof HTMLElement
        && (target.isContentEditable || target.matches('input, textarea, select'));
}

/**
 * Dev tool: a free-flying camera for checking how a scene looks, and for finding
 * poses to hand to `createCamera`. Drop it into a scene in place of the scene's camera.
 * Pointer interactions are disabled.
 *
 * - Move: W/A/S/D, Space (up), Q (down)
 * - Turn: I/J/K/L, or drag with the mouse for fine adjustments
 * - Hold Shift to go faster, Alt to be more precise
 * - [ / ]: lower/raise movement speed
 * - V: toggle sway preview
 * - P: copy the current setup, usable anywhere a `CamUpdate` is accepted
 *
 * @param props.init - Starting setup, e.g. a previous export. `sway` limits are used by the sway preview.
 */
export default function Freecam(props: { init?: CamUpdate }) {
    const { sway: initSway, pos = [0, 0, 0], yaw = 0, pitch = 0 } = props.init ?? {};
    const swayLimits = typeof initSway === 'object' ? initSway : DEFAULT_SWAY;

    let pose: Pose = { pos, yaw, pitch };
    let previewSway = false;
    let moveSpeed = MOVE_SPEED;

    const cam = createCamera({ ...pose, sway: 'center', disablePointer: true });
    const keysDown = new Set<string>();

    const modifier = (e: { shiftKey: boolean, altKey: boolean }) =>
        e.shiftKey ? FAST_MULT : e.altKey ? PRECISE_MULT : 1;

    const turn = (dYaw: number, dPitch: number) => {
        pose = {
            ...pose,
            yaw: pose.yaw + dYaw,
            pitch: clamp(pose.pitch + dPitch, -MAX_PITCH, MAX_PITCH),
        };
    }

    // Always cut, the camera should sit exactly where we put it.
    const apply = () => cam.goto(
        { ...pose, sway: previewSway ? swayLimits : 'center' },
        'cut'
    );

    const step = (dt: number) => {
        const axis = (pos: string, neg: string) => Number(keysDown.has(pos)) - Number(keysDown.has(neg));

        const forward = axis('KeyW', 'KeyS');
        const right = axis('KeyD', 'KeyA');
        const up = axis('Space', 'KeyQ');
        const turnYaw = axis('KeyJ', 'KeyL');
        const turnPitch = axis('KeyK', 'KeyI');

        if (!(forward || right || up || turnYaw || turnPitch)) return;

        const mult = modifier({
            shiftKey: keysDown.has('ShiftLeft') || keysDown.has('ShiftRight'),
            altKey: keysDown.has('AltLeft') || keysDown.has('AltRight'),
        });

        turn(turnYaw * TURN_SPEED * mult * dt, turnPitch * TURN_SPEED * mult * dt);

        const dist = moveSpeed * mult * dt;
        const yawRad = (pose.yaw * Math.PI) / 180;
        const [x, y, z] = pose.pos;
        pose = {
            ...pose,
            pos: [
                x + (right * Math.cos(yawRad) - forward * Math.sin(yawRad)) * dist,
                y - up * dist, // +Y is down in Lume.
                z - (right * Math.sin(yawRad) + forward * Math.cos(yawRad)) * dist,
            ],
        };

        apply();
    }

    const exportSetup = () => {
        const round = (n: number) => Math.round(n) || 0; // no -0
        const [x, y, z] = pose.pos.map(round) as XYZ;
        const sway = previewSway
            ? `, sway: { maxYaw: ${swayLimits.maxYaw}, maxPitch: ${swayLimits.maxPitch} }`
            : '';
        const snippet = `{ pos: [${x}, ${y}, ${z}], yaw: ${round(nearestAngle(pose.yaw, 0))}, pitch: ${round(pose.pitch)}${sway} }`;

        console.log('[Freecam]', snippet);
        navigator.clipboard?.writeText(snippet)
            .catch(() => console.warn('[Freecam] Clipboard write failed, copy from above.'));
    }

    const pressActions: Record<string, VoidFunction> = {
        BracketLeft: () => console.log('[Freecam] speed', moveSpeed /= SPEED_STEP),
        BracketRight: () => console.log('[Freecam] speed', moveSpeed *= SPEED_STEP),
        KeyV: () => {
            previewSway = !previewSway;
            console.log('[Freecam] sway preview', previewSway ? swayLimits : 'off');
            apply();
        },
        KeyP: exportSetup,
    };

    const onKeyDown = (e: KeyboardEvent) => {
        // Leave browser shortcuts alone. macOS also swallows keyup while meta is held.
        if (e.metaKey || e.ctrlKey) return keysDown.clear();
        if (isTyping(e.target)) return;

        const held = HELD_KEYS.has(e.code);
        const action = pressActions[e.code];
        if (!held && !action) return;

        e.preventDefault(); // stop space from scrolling, etc.
        if (held) keysDown.add(e.code);
        else if (!e.repeat) action();
    }

    const onKeyUp = (e: KeyboardEvent) => { keysDown.delete(e.code) };
    const onBlur = () => keysDown.clear();

    const onDrag = (e: PointerEvent) => {
        if (!(e.buttons & 1)) return;
        const sens = DRAG_SENSITIVITY * modifier(e);
        turn(-e.movementX * sens, e.movementY * sens);
        apply();
    }

    // Only here to get at the scene.
    let anchorRef!: Element3D;
    let scene: Scene;
    let task: RenderTask;

    onMount(() => {
        scene = anchorRef.scene!;
        scene.addEventListener('pointermove', onDrag);
        window.addEventListener('keydown', onKeyDown);
        window.addEventListener('keyup', onKeyUp);
        window.addEventListener('blur', onBlur);
        task = Motor.addRenderTask((_t, dtMs) => step(dtMs / 1000));
    });

    onCleanup(() => {
        Motor.removeRenderTask(task);
        scene?.removeEventListener('pointermove', onDrag);
        window.removeEventListener('keydown', onKeyDown);
        window.removeEventListener('keyup', onKeyUp);
        window.removeEventListener('blur', onBlur);
    });

    return (
        <>
            <lume-element3d ref={anchorRef} />
            <cam.Camera />
        </>
    )
}
