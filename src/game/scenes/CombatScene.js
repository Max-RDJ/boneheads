import Phaser from 'phaser'

import PlayerBenchSystem from '../systems/PlayerBenchSystem'
import EnemyBenchSystem from '../systems/EnemyBenchSystem'
import CombatSystem from '../systems/CombatSystem'
import TurnSystem from '../systems/TurnSystem'
import ArenaSystem from '../systems/ArenaSystem'
import HealthBarSystem from '../systems/HealthBarSystem'

import { VictoryScreen } from '../ui/VictoryScreen'
import { advanceEnemy, checkTier } from '../systems/ProgressSystem'
import { endRound } from '../helpers/endRound'
import { BagIcon } from '../ui/BagIcon'

import { Tooltip } from '../ui/Tooltip'
import { UIButton } from '../ui/uiButton'
import { UI_STYLES } from '../ui/styles'


export default class CombatScene extends Phaser.Scene {

    constructor() {
        super('CombatScene')
    }

    create() {

        // Tooltips
        this.tooltip = new Tooltip(this)
        this.boneheadTooltip = new Tooltip(this)
        this.paintTooltip = new Tooltip(this)

        // Systems
        this.arena = new ArenaSystem(this)

        this.playerBench = new PlayerBenchSystem(
            this,
            this.boneheadTooltip,
            this.paintTooltip
        )

        this.enemyBench = new EnemyBenchSystem(
            this,
            this.boneheadTooltip,
            this.paintTooltip
        )

        this.bagIcon  = new BagIcon(
            this,
            600,
            400,
            this.tooltip,
            'InventoryScene',
        )

        this.combatSystem = new CombatSystem(this)
        this.turnSystem = new TurnSystem(this)

        // Arena
        this.arena.create()

        // Benches
        this.playerBench.create()
        this.enemyBench.create()

        // UI
        this.createEndTurnButton()
        this.actionButtons = []
        this.healthBarSystem = new HealthBarSystem(this)
        this.healthBarSystem.create([
            ...this.playerBench.sprites,
            ...this.enemyBench.sprites
        ])
        
        // Start combat
        this.turnSystem.start()
    }

    createEndTurnButton() {
        this.endTurnButton = new UIButton(
            this,
            720,
            300,
            `End turn`,
            UI_STYLES.button,
            () => {
                this.playerBench.setDeploymentEnabled(false)

                this.turnSystem.endPlayerTurn()
            },
            {
                width: 120,
                height: 75,
            }
        )

        this.endTurnButton.setEnabled(false)
    }

    createBattleZone() {
        this.battleZone = this.add.rectangle(
            400,
            300,
            500,
            220
        )

        this.battleZone.setStrokeStyle(
            4,
            0xffffff,
            0.15
        )

        this.battleZone.setFillStyle(
            0xffffff,
            0.03
        )

        this.battleZone.setDepth(1)

        this.battleZoneLabel.setOrigin(0.5)
        this.battleZoneLabel.setAlpha(0.25)
    }

    showAttackOptions(unit) {
        this.hideActionOptions()

        const enemies =
            this.enemyBench.getBattleUnits()

        enemies.forEach(enemy => {

            if (enemy.isDead) {
                return
            }

            const button = this.add.image(
                enemy.x,
                enemy.y - 50,
                'action_icon_swords'
            )

            button.setDisplaySize(32, 32)
            button.setDepth(1001)

            button.setInteractive({
                cursor: 'pointer'
            })

            button.on('pointerdown', () => {
                this.combatSystem.attack(
                    unit,
                    enemy
                )
            })

            this.actionButtons.push(button)
        })
    }

    showGuardOption(unit) {
        const button = this.add.image(
            unit.x,
            unit.y + 50,
            'action_icon_shield',
            {
                fontSize: '28px'
            }
        )

        button.setDisplaySize(32, 32)
        button.setDepth(1001)

        button.setInteractive({
            cursor: 'pointer'
        })

        button.on('pointerdown', () => {
            this.combatSystem.guard(unit)
        })

        this.actionButtons.push(button)
    }

    hideActionOptions() {
        this.actionButtons.forEach(button => {
            button.destroy()
        })

        this.actionButtons = []
    }

    showVictoryScreen(reward) {
        this.endTurnButton.setEnabled(false)

        this.victoryScreen = new VictoryScreen(
            this,
            reward,
            () => {
                advanceEnemy()
                checkTier()
                endRound()
                this.scene.start('ShopScene', {
                    refreshShop: true
                })
            }
        )
    }

    update() {
        this.healthBarSystem?.update()
    }

}