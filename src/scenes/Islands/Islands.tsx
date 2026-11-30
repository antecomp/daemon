import { GltfModel } from "lume";
import { Show } from 'solid-js';
import { createStore } from "solid-js/store";

import NM from './assets/NEONM.json?navmap'
import NavCompass from "@/features/nav/NavCompass";

import Billboard from "@/3d/components/Billboard";
import Clouds from "@/shared/components/Clouds/Clouds";
import AtTile from "@/3d/tilenav/AtTile";

import { addLogMessage } from "@/app/shell/hud/EventLog";

import { startBattle } from "@/features/battle/startBattle";
import { OPPONENT_CROW } from "@/data/battles/crow";
import { BattleOutcome } from "@/core/battle/model/battle";

import islands_glb from './assets/malice.glb';

import crow_sprite from '@/assets/artwork/dæmons/crow_sketch_world.png';

import bttle_placeholder from '../../assets/placeholders/BTTLE.png';
import { OPPONENT_ASTRAVEILLAN } from "@/data/battles/astraveillan";
import { OPPONENT_PRESCIENTIA } from "@/data/battles/prescientia";
import { OPPONENT_PARALLACTIC } from "@/data/battles/parallactic";

import scarecrow from './assets/placeholder_scarecrow.glb';
import triggerGameOver from "@/features/gameover/GameOver";
import createNav from "@/3d/tilenav/createNav";
import DGScene from "@/3d/components/DGScene";

export default function Islands() {
  let islands_ref!: GltfModel;

  const nav = createNav(NM);

  const [completedBattles, setCompletedBattles] = createStore({
    crow: false,
    astra: false,
    pres: false,
    para: false
  });

  function resetProgress() {
    setCompletedBattles({
      crow: false,
      astra: false,
      pres: false,
      para: false
    });
    nav.state.warpTo('-10,-10', 3);
  }

  function battleToContinue(who: keyof typeof completedBattles) {
    startBattle({
      crow: OPPONENT_CROW,
      astra: OPPONENT_ASTRAVEILLAN,
      pres: OPPONENT_PRESCIENTIA,
      para: OPPONENT_PARALLACTIC
    }[who]).then(outcome => {
      if (outcome === BattleOutcome.PlayerVictory) {
        setCompletedBattles(who, true);
      } else {
        triggerGameOver(resetProgress);
      }
    });
  }

  return (
    <nav.Provider>
      <NavCompass />
      <DGScene>
        <nav.camera.Body />

        <lume-ambient-light intensity="6.5" />
        <lume-gltf-model
          src={islands_glb}
          align-point='0.5 0.5'
          scale="10 10 10"
          ref={islands_ref}
        />

        <Show when={!completedBattles.crow}>
          <AtTile
            pos='1,-8'
            onBump={() => addLogMessage('There is a crow blocking your path.')}
          >
            <Billboard
              id="crow"
              texture={crow_sprite}
              scale={20}
              position='-19.5 -35 13'
              interactions={[
                () => battleToContinue('crow'),
                () => addLogMessage("The crow turns its head at the sound of your voice."),
                () => addLogMessage("There is a crow blocking your path.")
              ]}
            />
          </AtTile>
        </Show>

        <Show when={!completedBattles.pres}>
          <AtTile
            pos='1,-2'
            onBump={() => battleToContinue('pres')}
          >
            <Billboard
              texture={bttle_placeholder}
              scale={30}
              position="0 -25 0"
            />
          </AtTile>
        </Show>

        <Show when={!completedBattles.astra}>
          <AtTile
            pos='1,2'
            onBump={() => battleToContinue('astra')}
          >
            <Billboard
              texture={bttle_placeholder}
              scale={30}
              position="-5 -45 0"
            />
          </AtTile>
        </Show>


        <Show when={!completedBattles.para}>
          <AtTile
            pos='3,7'
            onBump={() => battleToContinue('para')}
          >
            <Billboard
              texture={bttle_placeholder}
              scale={30}
              position="0 -45 -5"
            />
          </AtTile>
        </Show>

        <AtTile pos="10,7">
          <lume-gltf-model
            align-point="0.5 0.5"
            scale="10 10 10"
            rotation="0 180 0"
            src={scarecrow}
          />
        </AtTile>


        <Clouds
          size="10000 10000 1"
          position="0 -750 0"
        />

      </DGScene>
    </nav.Provider>
  )
}
