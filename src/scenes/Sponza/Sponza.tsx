import spz from "./glTF/Sponza.gltf?url";
import Freecam from "@/devtools/Freecam";
import DGScene from "@/3d/components/DGScene";

export default function Sponza() {
    return (
        <DGScene shadow-mode='basic'>

            <Freecam />

            <lume-ambient-light intensity={8} />

            <lume-directional-light
                intensity="12"
                align-point="0.5 0.5"
                mount-point="0.5 0.5"
                position="100 -256 100"
                color="white"
                cast-shadow="true"
            />

            <lume-gltf-model
                align-point="0.5 0.5"
                scale="50 50 50"
                src={spz}
            />

        </DGScene>
    )
}