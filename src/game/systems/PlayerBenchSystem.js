import { BONEHEAD_DB } from '../data/boneheadDB'
import { DEPTH } from '../config/depth'
import { playerData } from '../state/playerData'
import { startSpriteBlinking } from '../helpers/startSpriteBlinking'
import { getBoneheadStats } from '../helpers/getBoneheadStats'
import { COLOURS } from '../ui/ColourMap'
import { BONEHEAD_COLOURS } from '../data/boneheadColours'
import { RoundsRemainingCounter } from '../ui/RoundsRemainingCounter'


const SLOT_SPACING = 100
const PLAYER_Y = 500

const BATTLE_ZONE = {
    x: 400,
    y: 300,
    width: 500,
    height: 220
}

const MAX_DEPLOYED = 3

export default class PlayerBenchSystem {

    constructor(scene, tooltip, paintTooltip) {
        this.scene = scene
        this.tooltip = tooltip
        this.paintTooltip = paintTooltip
        this.slots = []
        this.slotPositions = []
        this.battleUnits = []
    }

    create() {
        this.sprites = []
        this.slots = []
        this.slotPositions = []
        this.battleUnits = []

        const playerBoneheads = playerData.bag.contents

        const slotCount = playerBoneheads.length

        const totalWidth =
            (slotCount - 1) * SLOT_SPACING

        const startX =
            (800 - totalWidth) / 2

        for (let i = 0; i < slotCount; i++) {
            this.slotPositions[i] = {
                x: startX + i * SLOT_SPACING,
                y: PLAYER_Y
            }

            this.slots[i] = null
        }

        playerBoneheads.forEach((unit, index) => {
            this.createBonehead(unit, index, startX)
        })
    }

    createBonehead(unit, index) {
        const data = BONEHEAD_DB[unit.typeId]
        const position = this.slotPositions[index]

        const textureKey =
            `${unit.typeId}_idle_${unit.colour}`

        const sprite = this.scene.add.image(
            position.x,
            position.y,
            textureKey
        )

        const stats = getBoneheadStats(unit)

        sprite.unit = unit
        sprite.slotIndex = index
        sprite.location = 'bench'
        sprite.isDamaged = false
        sprite.isDead = false
        sprite.hasActed = false
        sprite.maxHp = stats.maxHp
        sprite.currentHp = unit.currentHp ?? stats.currentHp
        sprite.maxGuard = stats.maxGuard
        sprite.currentGuard = unit.currentGuard ?? 0

        if (unit.roundsRemaining != null) {
            sprite.roundsRemainingCounter =
                new RoundsRemainingCounter(
                    sprite,
                    unit.roundsRemaining,
                    COLOURS[unit.colour]
                )
        }

        sprite.setDisplaySize(64, 64)
        sprite.setInteractive({ cursor: 'pointer' })

        this.scene.input.setDraggable(sprite)

        sprite.on('pointerdown', () => { if (sprite.isDead) { return } this.scene.combatSystem.selectUnit(sprite) })

        this.slots[index] = sprite
        this.sprites.push(sprite)


        this.setupDragging(sprite)

        startSpriteBlinking(this.scene, sprite)

        sprite.on('pointermove', pointer => {
            this.tooltip.show(
                pointer,
                data.name,
                `Attack: ${stats.attack}\nHP: ${sprite.currentHp}/${sprite.maxHp}`,
                COLOURS[unit.colour]
            )

            const paint = BONEHEAD_COLOURS[unit.colour]

            if (paint?.title && paint?.description) {
                this.paintTooltip.showNextTo(
                    this.tooltip,
                    paint.title,
                    paint.description,
                    COLOURS[unit.colour]
                )
            } else {
                this.paintTooltip.hide()
            }
        })

        sprite.on('pointerout', () => {
            this.tooltip.hide()
            this.paintTooltip.hide()
        })
    }

    setupDragging(sprite) {
        sprite.on('dragstart', () => {
            const canDeploy =
                this.scene.turnSystem.phase === 'player_deployment' ||
                this.scene.turnSystem.phase === 'player_combat'

            if (sprite.isDead || !canDeploy) {
                return
            }

            const canFit =
                sprite.location === 'battle' ||
                this.getLivingBattleUnits().length < MAX_DEPLOYED

            this.scene.arena.showBattleZoneHighlight(canFit)

            sprite.setDepth(DEPTH.dragging)
        })

        sprite.on('drag', (pointer, x, y) => {

            if (sprite.isDead) {
                return
            }

            sprite.x = x
            sprite.y = y

            const inside =
                this.isInBattleZone(sprite)

            if (inside) {
                this.scene.arena.glowBattleZoneHighlight()
                return
            }

            const alreadyDeployed =
                sprite.location === 'battle'

            const canDeploy =
                alreadyDeployed ||
                this.getLivingBattleUnits().length < MAX_DEPLOYED

            this.scene.arena.showBattleZoneHighlight(canDeploy)
        })

        sprite.on('dragend', () => {

            this.scene.arena.hideBattleZoneHighlight()

            if (sprite.isDead) {
                return
            }

            sprite.setDepth(DEPTH.player)

            const inside =
                this.isInBattleZone(sprite)

            if (inside) {
                this.deploy(sprite)
            } else {
                this.returnToBench(sprite)
            }
        })
    }

    isInBattleZone(sprite) {
        return this.scene.arena.isInBattleZone(sprite)
    }

    deploy(sprite) {
        if (sprite.location === 'battle') {
            this.moveToBattle(sprite)
            return
        }

        if (this.getLivingBattleUnits().length >= MAX_DEPLOYED) {
            this.returnToBench(sprite)
            return
        }

        const battleSlot = this.getAvailableBattleSlot()

        if (battleSlot === -1) {
            this.returnToBench(sprite)
            return
        }

        sprite.battleSlot = battleSlot
        sprite.location = 'battle'

        // Newly deployed Boneheads can act immediately.
        sprite.hasActed = false
        sprite.isGuarding = false

        this.battleUnits.push(sprite)

        this.moveToBattle(sprite)
    }

    setDeploymentEnabled(enabled) {
        this.sprites.forEach(sprite => {
            if (sprite.isDead) {
                return
            }

            this.scene.input.setDraggable(sprite, enabled)
        })
    }
    
    getAvailableBattleSlot() {
        for (let i = 0; i < MAX_DEPLOYED; i++) {

            const occupied =
                this.battleUnits.some(
                    sprite =>
                        !sprite.isDead &&
                        sprite.battleSlot === i
                )

            if (!occupied) {
                return i
            }
        }

        return -1
    }

    getLivingBattleUnits() {
        return this.battleUnits.filter(
            sprite => !sprite.isDead
        )
    }

    moveToBattle(sprite) {
        const position =
            this.scene.arena.getBattlePosition(
                'player',
                sprite.battleSlot
            )

        this.scene.tweens.add({
            targets: sprite,
            x: position.x,
            y: position.y,
            duration: 250,
            ease: 'Power2'
        })
    }

    returnToBench(sprite) {

        const index = this.battleUnits.indexOf(sprite)

        if (index !== -1) {
            this.battleUnits.splice(index, 1)
        }

        sprite.location = 'bench'

        const position =
            this.slotPositions[sprite.slotIndex]

        this.scene.tweens.add({
            targets: sprite,
            x: position.x,
            y: position.y,
            duration: 250,
            ease: 'Power2'
        })
    }

    getBattleUnits() {
        return this.battleUnits.filter(
            sprite => !sprite.isDead
        )
    }

    getLivingUnits() {
        return this.sprites.filter(
            sprite => !sprite.isDead
        )
    }
}