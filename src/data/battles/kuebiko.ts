import sprite from '@/assets/artwork/dæmons/combat_kuebiko.png';
import icon from '@/assets/artwork/dæmons/snaek_icon.png';
import backgroundShader from '@/assets/background-shaders/vortex.glsl';
import { buildSequenceFromWeightMap } from '@/core/battle/ai/weightedSequenceAI';
import { COMMON_PLANNED_MOVES } from '@/core/battle/moves/plannedMoves';
import { OpponentProfile } from '@/features/battle/bridge/battleProfiles';
import pick from '@/shared/utils/pick';
const planbank = {
    ...pick(COMMON_PLANNED_MOVES, ['evade', 'defend', 'repeat', 'mirror', 'attack', 'observe', 'overwhelm', 'prepare']),
    attackAgain: COMMON_PLANNED_MOVES.attack
}

export const OPPONENT_KUEBIKO: OpponentProfile = {
    display: {
        sprite, icon, backgroundShader,
        name: "Kuebiko",
        spriteOffset: {x: 0, y: 34}
    },

    logic: {
        stats: { maxHealth: 25 },
        ai: {
            getSequence() {
                return buildSequenceFromWeightMap(planbank, {
                    attack: { repeat: 2 },
                    attackAgain: { repeat: 2 },
                    prepare: { attack: 2, attackAgain: 2 }
                })
            }
        }
    }
}