import world from '@/scenes/Demo/assets/dgdemo.glb';

/** Todo: Change to use prop / config? Maybe also pull into NavTilePainter */
export default function PainterPreviewMap() {
    return <>
        {/* <lume-ambient-light intensity={1} /> */}

        <lume-gltf-model
            align-point="0.5 0.5"
            scale="10 10 10"
            src={world}
        />

    </>
}