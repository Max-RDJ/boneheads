
export default class HealthBarSystem {

    constructor(scene, options = {}) {
        this.scene = scene
        this.showGuard = options.showGuard ?? true
        this.hpOffset = options.hpOffset ?? 36
        this.guardOffset = options.guardOffset ?? 50

        this.healthBars = new Map()
    }

    create(sprites) {
        sprites.forEach(sprite => {
            const bars = {
                hpBar: this.scene.add.graphics(),
                hpText: this.scene.add.text(
                    sprite.x,
                    sprite.y,
                    `${sprite.currentHp}/${sprite.maxHp}`,
                    {
                        fontSize: '12px',
                        fontFamily: 'Arial',
                        color: '#ffffff',
                        align: 'center'
                    }
                ),

                guardBar: this.scene.add.graphics(),
                guardText: this.scene.add.text(
                    sprite.x,
                    sprite.y,
                    `${sprite.currentGuard ?? 0}/${sprite.maxGuard ?? 0}`,
                    {
                        fontSize: '12px',
                        fontFamily: 'Arial',
                        color: '#ffffff',
                        align: 'center'
                    }
                )
            }

            bars.hpText.setOrigin(0.5)
            bars.guardText.setOrigin(0.5)

            bars.hpBar.setDepth(100)
            bars.hpText.setDepth(101)

            bars.guardBar.setDepth(100)
            bars.guardText.setDepth(101)

            if (!this.showGuard) {
                bars.guardBar.setVisible(false)
                bars.guardText.setVisible(false)
            }

            this.healthBars.set(sprite, bars)
        })
    }

    update() {
        this.healthBars.forEach((bars, sprite) => {

            if (sprite.isDead) {
                bars.hpBar.clear()
                bars.guardBar.clear()

                bars.hpText.setVisible(false)
                bars.guardText.setVisible(false)

                return
            }

            const width = 64
            const height = 16
            const radius = 4

            const x = sprite.x - width / 2
            const hpY = sprite.y + this.hpOffset
            const guardY = sprite.y + this.guardOffset

            // HP bar
            bars.hpBar.clear()

            // Shadow
            bars.hpBar.fillStyle(0x000000, 0.5)
            bars.hpBar.fillRoundedRect(
                x + 2,
                hpY + 2,
                width,
                height,
                radius
            )

            // Outer border
            bars.hpBar.fillStyle(0x111111, 1)
            bars.hpBar.fillRoundedRect(
                x,
                hpY,
                width,
                height,
                radius
            )

            // Empty HP background
            bars.hpBar.fillStyle(0x990A17, 1)
            bars.hpBar.fillRoundedRect(
                x + 1,
                hpY + 1,
                width - 2,
                height - 2,
                radius - 1
            )

            const hpRatio = Math.max(
                0,
                Math.min(1, sprite.currentHp / sprite.maxHp)
            )

            // HP fill
            if (hpRatio > 0) {
                bars.hpBar.fillStyle(0x287a28, 1)
                bars.hpBar.fillRoundedRect(
                    x + 1,
                    hpY + 1,
                    (width - 2) * hpRatio,
                    height - 2,
                    radius - 1
                )
            }

            bars.hpText.setPosition(
                sprite.x,
                hpY + height / 2
            )

            bars.hpText.setText(
                `${sprite.currentHp}/${sprite.maxHp}`
            )

            bars.hpText.setVisible(true)

            // Guard bar
            if (!this.showGuard) {
                return
            }

            bars.guardBar.clear()

            if (sprite.currentGuard > 0) {

                const guardRatio = Math.max(
                    0,
                    Math.min(1, sprite.currentGuard / sprite.maxGuard)
                )

                // Shadow
                bars.guardBar.fillStyle(0x000000, 0.5)
                bars.guardBar.fillRoundedRect(
                    x + 2,
                    guardY + 2,
                    width,
                    height,
                    radius
                )

                // Outer border
                bars.guardBar.fillStyle(0x111111, 1)
                bars.guardBar.fillRoundedRect(
                    x,
                    guardY,
                    width,
                    height,
                    radius
                )

                // Empty guard background
                bars.guardBar.fillStyle(0x333333, 1)
                bars.guardBar.fillRoundedRect(
                    x + 1,
                    guardY + 1,
                    width - 2,
                    height - 2,
                    radius - 1
                )

                // Guard fill
                bars.guardBar.fillStyle(0x006bb8, 1)
                bars.guardBar.fillRoundedRect(
                    x + 1,
                    guardY + 1,
                    (width - 2) * guardRatio,
                    height - 2,
                    radius - 1
                )

                bars.guardText.setPosition(
                    sprite.x,
                    guardY + height / 2
                )

                bars.guardText.setText(
                    `${sprite.currentGuard}/${sprite.maxGuard}`
                )

                bars.guardText.setVisible(true)

            } else {
                bars.guardText.setVisible(false)
            }
        })
    }

    destroy() {
        this.healthBars.forEach(bars => {
            bars.hpBar.destroy()
            bars.hpText.destroy()
            bars.guardBar.destroy()
            bars.guardText.destroy()
        })

        this.healthBars.clear()
    }
}
