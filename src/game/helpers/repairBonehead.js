
import { playerData } from '../state/playerData.js'
import { BONEHEAD_DB } from '../data/boneheadDB.js'

export function repairBonehead(bonehead, scene) {
    const purchasePrice = BONEHEAD_DB[bonehead.typeId]?.price

    if (typeof purchasePrice !== 'number') {
        console.error('Could not find purchase price for:', bonehead.typeId)
        return
    }

    const repairCost = Math.ceil(purchasePrice / 2)

    if (playerData.coins < repairCost) {
        scene.repairsPanel.errorOverlay?.showMessage(
            'You broke, pal?'
        )
        return
    }

    const bagBonehead = playerData.bag.contents.find(
        item => item.instanceId === bonehead.instanceId
    )

    if (!bagBonehead) {
        return
    }

    playerData.coins -= repairCost

    bagBonehead.currentHp = bagBonehead.maxHp
    bagBonehead.currentGuard = 0
    bagBonehead.isDead = false

    scene.refreshCoins()

    scene.repairsPanel.destroy()
    scene.createRepairShop()
}
