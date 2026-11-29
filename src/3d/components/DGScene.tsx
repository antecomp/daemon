import applyRoomEnvironment from "@/3d/pipeline/applyRoomEnvironment";
import { useDGShader } from "@/3d/pipeline/dgRender";
import { Scene } from "lume";
import { ComponentProps, mergeProps, splitProps } from "solid-js";

type DGSceneProps = Omit<ComponentProps<'lume-scene'>, 'ref' | 'webgl'> & {
    shaderMode?: Parameters<typeof useDGShader>[1],
    shaderDimensions?: Parameters<typeof useDGShader>[2],
    /** Light the scene with three's RoomEnvironment. Only read on mount. */
    roomEnvironment?: boolean
};

/**
 * A WebGL `lume-scene` with the DG shader applied. Other props are passed through to the scene.
 * Defaults to `id="SCENE"`, `perspective="800"` and `shadow-mode="pcf"`.
 */
export default function DGScene(props: DGSceneProps) {
    const merged = mergeProps({ id: 'SCENE', perspective: '800', 'shadow-mode': 'pcf' } as const, props);
    const [local, sceneProps] = splitProps(merged, ['shaderMode', 'shaderDimensions', 'roomEnvironment']);

    let sceneRef!: Scene;
    useDGShader(() => sceneRef, local.shaderMode, local.shaderDimensions);
    if (local.roomEnvironment) applyRoomEnvironment(() => sceneRef);

    return <lume-scene webgl ref={sceneRef} {...sceneProps} />;
}
