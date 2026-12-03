import Sidebar from "./shell/sidebar/Sidebar.tsx"
import SceneContainer from "./shell/scene-container/SceneContainer.tsx"
import IModePicker from "./shell/hud/IMode.tsx"
import EventLog from "./shell/hud/EventLog.tsx"

import './main.css'
import UILayerHost from "./shell/layers/UILayerHost"
import InteractionProvider from "@/core/interaction/InteractionProvider"
import { createSignal, Match, onCleanup, onMount, Switch } from "solid-js"
import { initPixelScale } from "@/platform/pixelScale"
import { SKIP_NEW_GAME_LOGIN } from "@/config/init.config.ts"
import Login from "@/features/login/Login.tsx"
import VLBadge from "./shell/hud/VLBadge.tsx"

/* Warning that these IDs are used for createTooltips portal / rendered scale calculations!*/
export default function Main() {

    const [gameStart, setGameStart] = createSignal(SKIP_NEW_GAME_LOGIN);

    let gameRoot!: HTMLElement;
    onMount(() => onCleanup(initPixelScale(gameRoot)));

    return (
        <main id="game-root" ref={gameRoot}>
            <Switch>
                <Match when={gameStart()}>
                    <InteractionProvider>
                        <Sidebar />
                        <SceneContainer />
                        <VLBadge/>
                        <div id="bottom-bar">
                            <EventLog />
                            <IModePicker />
                        </div>
                        <UILayerHost />
                    </InteractionProvider>
                </Match>
                <Match when={!gameStart()}>
                    <Login setGameStart={setGameStart} />
                </Match>
            </Switch>
            {/* targeted by Portals for modals, tooltips, etc. Always top level.
                Doing it this way so whatever we spawn with Portals can inherit 
                positioning/scaling of game body. (whereas mounting to body may cause issues)
            */}
            <div id="modal-root" />
        </main>
    )
}