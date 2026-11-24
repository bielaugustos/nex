import { useEffect, useRef, useState } from 'react'
import { Trash } from '@phosphor-icons/react'
import { useNexo } from '../store/NexoContext.jsx'
import styles from './Gems.module.css'

// Config do jogo
const COLS = 7
const ROWS = 7
const CELL = 48
const POWER_SIZE = CELL - 12
const GEM_TYPES = [
  'gem_amethyst',
  'gem_cross',
  'gem_diamond',
  'gem_emerald',
  'gem_ruby',
  'gem_sapphire',
  'gem_topaz',
]
const POWER_TYPES = ['lightning', 'red', 'ice', 'wind']
const POWER_ASSETS = {
  lightning: 'power_lightning',
  red: 'power_explosion',
  ice: 'ice',
  wind: 'power_cross',
}

function createGame(container, onGemsEarned) {
  // Importa Phaser dinamicamente só quando a página abre
  return import('phaser').then(({ default: Phaser }) => {

    class GemsScene extends Phaser.Scene {
      constructor() {
        super({ key: 'GemsScene' })
        this.grid = []
        this.selected = null
        this.pointerStart = null
        this.busy = false
      }

      preload() {
        GEM_TYPES.forEach((name) => {
          this.load.image(name, `/data/${name}.png`)
        })
        POWER_TYPES.forEach((name) => {
          const assetName = POWER_ASSETS[name]
          this.load.atlas(
            name,
            `/data/powers/${assetName}.png`,
            `/data/powers/${assetName}.json`,
          )
        })
        this.load.atlas(
          'fx_lightning',
          '/data/powers/fx_lightning.png',
          '/data/powers/fx_lightning.json',
        )
        this.load.atlas(
          'fx_cross',
          '/data/powers/fx_cross.png',
          '/data/powers/fx_cross.json',
        )
        this.load.atlas(
          'fx_explosion',
          '/data/powers/fx_explosion.png',
          '/data/powers/fx_explosion.json',
        )
      }

      create() {
        // Grade visual (linhas do grid)
        const offsetX = (this.scale.width - COLS * CELL) / 2
        const offsetY = 56
        this.offsetX = offsetX
        this.offsetY = offsetY

        this.gemGroup = this.add.group()
        this.buildGrid()

        this.input.on('gameobjectdown', (pointer, gem) => {
          if (this.busy) return
          this.pointerStart = {
            x: pointer.worldX,
            y: pointer.worldY,
            gem,
          }
        })
        this.input.on('pointerup', (pointer) => {
          if (this.busy || !this.pointerStart) {
            this.pointerStart = null
            return
          }

          const { x, y, gem } = this.pointerStart
          const dx = pointer.worldX - x
          const dy = pointer.worldY - y
          const threshold = Math.max(12, CELL * 0.35)
          const horizontal = Math.abs(dx) >= threshold && Math.abs(dx) > Math.abs(dy)
          const vertical = Math.abs(dy) >= threshold && Math.abs(dy) > Math.abs(dx)

          if (horizontal || vertical) {
            this.setGemSelected(this.selected, false)
            this.selected = null
            const row = gem.gemRow + (vertical ? (dy > 0 ? 1 : -1) : 0)
            const col = gem.gemCol + (horizontal ? (dx > 0 ? 1 : -1) : 0)
            const target = this.grid[row]?.[col]
            if (target) this.swapGems(gem, target)
          } else {
            this.onGemClick(gem)
          }

          this.pointerStart = null
        })
        this.input.on('pointerupoutside', () => {
          this.pointerStart = null
        })
      }

      buildGrid() {
        for (let r = 0; r < ROWS; r++) {
          this.grid[r] = []
          for (let c = 0; c < COLS; c++) {
            const gem = this.spawnGem(r, c, true)
            this.grid[r][c] = gem
          }
        }
        // Garante que o grid inicial não tenha matches
        while (this.findMatches().length > 0) {
          this.shuffleGridTypes()
        }
      }

      spawnGem(row, col, instant = false) {
        const type = GEM_TYPES[Phaser.Math.Between(0, GEM_TYPES.length - 1)]
        const x = this.offsetX + col * CELL + CELL / 2
        const targetY = this.offsetY + row * CELL + CELL / 2
        const startY = instant ? targetY : this.offsetY - CELL

        const gem = this.add.image(x, startY, type)
        gem.setDisplaySize(CELL - 4, CELL - 4)
        gem.setInteractive()
        gem.gemRow = row
        gem.gemCol = col
        gem.gemType = type
        gem.matchType = type
        gem.isPower = false

        if (!instant) {
          this.tweens.add({
            targets: gem,
            y: targetY,
            duration: 250,
            ease: 'Bounce.Out',
          })
        }

        return gem
      }

      setGemSelected(gem, selected) {
        if (!gem) return
        const size = selected
          ? gem.isPower ? CELL - 4 : CELL + 2
          : gem.isPower ? POWER_SIZE : CELL - 4
        gem.setDisplaySize(size, size)
      }

      onGemClick(gem) {
        if (!this.selected) {
          this.selected = gem
          this.setGemSelected(gem, true)
          return
        }

        if (this.selected === gem) {
          this.setGemSelected(gem, false)
          this.selected = null
          return
        }

        const isAdjacent =
          (Math.abs(gem.gemRow - this.selected.gemRow) === 1 &&
            gem.gemCol === this.selected.gemCol) ||
          (Math.abs(gem.gemCol - this.selected.gemCol) === 1 &&
            gem.gemRow === this.selected.gemRow)

        if (!isAdjacent) {
          this.setGemSelected(this.selected, false)
          this.selected = gem
          this.setGemSelected(gem, true)
          return
        }

        this.setGemSelected(this.selected, false)
        this.swapGems(this.selected, gem)
        this.selected = null
      }

      swapGems(a, b) {
        this.busy = true

        // Troca posições visuais
        const ax = a.x, ay = a.y
        const bx = b.x, by = b.y

        this.tweens.add({ targets: a, x: bx, y: by, duration: 200 })
        this.tweens.add({
          targets: b, x: ax, y: ay, duration: 200,
          onComplete: () => {
            // Troca no grid
            const tmpR = a.gemRow, tmpC = a.gemCol
            this.grid[b.gemRow][b.gemCol] = a
            this.grid[tmpR][tmpC] = b
            ;[a.gemRow, b.gemRow] = [b.gemRow, a.gemRow]
            ;[a.gemCol, b.gemCol] = [b.gemCol, a.gemCol]

            const matches = this.findMatches()
            const hasPower = a.isPower || b.isPower
            if (matches.length === 0 && !hasPower) {
              // Reverte se não houver match
              this.tweens.add({ targets: a, x: ax, y: ay, duration: 150 })
              this.tweens.add({
                targets: b, x: bx, y: by, duration: 150,
                onComplete: () => {
                  const tmp2R = a.gemRow, tmp2C = a.gemCol
                  this.grid[b.gemRow][b.gemCol] = a
                  this.grid[tmp2R][tmp2C] = b
                  ;[a.gemRow, b.gemRow] = [b.gemRow, a.gemRow]
                  ;[a.gemCol, b.gemCol] = [b.gemCol, a.gemCol]
                  this.busy = false
                },
              })
            } else {
              const activated = hasPower
                ? [
                    { row: a.gemRow, col: a.gemCol },
                    { row: b.gemRow, col: b.gemCol },
                  ]
                : matches
              this.resolveMatches(activated)
            }
          },
        })
      }

      findMatches() {
        const matched = new Set()
        const visited = new Set()
        const directions = [[-1, 0], [1, 0], [0, -1], [0, 1]]

        for (let startRow = 0; startRow < ROWS; startRow++) {
          for (let startCol = 0; startCol < COLS; startCol++) {
            const startKey = `${startRow},${startCol}`
            const startType = this.grid[startRow][startCol]?.matchType
            if (!startType || visited.has(startKey)) continue

            const component = []
            const queue = [{ row: startRow, col: startCol }]
            visited.add(startKey)

            while (queue.length > 0) {
              const { row, col } = queue.shift()
              component.push({ row, col })

              directions.forEach(([rowOffset, colOffset]) => {
                const nextRow = row + rowOffset
                const nextCol = col + colOffset
                if (
                  nextRow < 0 ||
                  nextRow >= ROWS ||
                  nextCol < 0 ||
                  nextCol >= COLS
                ) {
                  return
                }

                const nextKey = `${nextRow},${nextCol}`
                if (
                  !visited.has(nextKey) &&
                  this.grid[nextRow][nextCol]?.matchType === startType
                ) {
                  visited.add(nextKey)
                  queue.push({ row: nextRow, col: nextCol })
                }
              })
            }

            if (component.length >= 3) {
              component.forEach(({ row, col }) => matched.add(`${row},${col}`))
            }
          }
        }

        return [...matched].map(k => {
          const [r, c] = k.split(',').map(Number)
          return { row: r, col: c }
        })
      }

      getPowerCells(power, row, col) {
        const cells = []
        if (power === 'lightning' || power === 'wind') {
          for (let c = 0; c < COLS; c++) cells.push({ row, col: c })
        }
        if (power === 'ice' || power === 'wind') {
          for (let r = 0; r < ROWS; r++) cells.push({ row: r, col })
        }
        if (power === 'red') {
          for (let r = row - 1; r <= row + 1; r++) {
            for (let c = col - 1; c <= col + 1; c++) {
              if (r >= 0 && r < ROWS && c >= 0 && c < COLS) {
                cells.push({ row: r, col: c })
              }
            }
          }
        }
        return cells
      }

      animatePower(gem) {
        gem.angle = -4
        this.tweens.add({
          targets: gem,
          angle: 4,
          duration: 140,
          yoyo: true,
          repeat: -1,
          ease: 'Sine.easeInOut',
        })
      }

      getCreatedPower(matches) {
        if (matches.length < 4) return null
        if (matches.length === 4) return 'red'
        return 'wind'
      }

      showPowerEffect(power, row, col) {
        const x = this.offsetX + col * CELL + CELL / 2
        const y = this.offsetY + row * CELL + CELL / 2
        const color = {
          red: 0xff3b30,
          lightning: 0xfacc15,
          ice: 0x7dd3fc,
          wind: 0xa78bfa,
        }[power] || 0xffffff

        const fade = (target, duration = 300) => {
          this.tweens.add({
            targets: target,
            alpha: 0,
            scaleX: 1.25,
            scaleY: 1.25,
            duration,
            ease: 'Cubic.Out',
            onComplete: () => target.destroy(),
          })
        }

        if (power === 'red') {
          const burst = this.add.image(x, y, 'fx_explosion', 'fx_explosion.png')
          burst.setDisplaySize(CELL * 1.8, CELL * 1.8)
          burst.setDepth(20)
          fade(burst, 360)
        } else if (power === 'lightning') {
          const flash = this.add.image(x, y, 'fx_lightning', 'fx_lightning.png')
          flash.setDisplaySize(CELL * 1.8, CELL * 1.8)
          flash.setDepth(20)
          fade(flash, 320)
        } else if (power === 'ice') {
          const beam = this.add.rectangle(
            x,
            this.offsetY + (ROWS * CELL) / 2,
            6,
            ROWS * CELL,
            color,
            0.85,
          )
          beam.setDepth(20)
          fade(beam, 280)
        } else if (power === 'wind') {
          const flash = this.add.image(x, y, 'fx_cross', 'fx_cross.png')
          flash.setDisplaySize(CELL * 1.8, CELL * 1.8)
          flash.setDepth(20)
          fade(flash, 340)
        }

        this.cameras.main.shake(140, 0.0025)
      }

      resolveMatches(matches) {
        const removalKeys = new Set(matches.map(({ row, col }) => `${row},${col}`))
        const activatedPowers = new Set()
        const pending = [...matches]

        while (pending.length > 0) {
          const { row, col } = pending.pop()
          const key = `${row},${col}`
          const gem = this.grid[row]?.[col]
          if (!gem || activatedPowers.has(key) || !gem.isPower) continue
          activatedPowers.add(key)
          this.showPowerEffect(gem.gemType, row, col)
          this.getPowerCells(gem.gemType, row, col).forEach((cell) => {
            const cellKey = `${cell.row},${cell.col}`
            if (!removalKeys.has(cellKey)) {
              removalKeys.add(cellKey)
              pending.push(cell)
            }
          })
        }

        const removalCount = removalKeys.size
        onGemsEarned(Math.max(1, Math.floor(removalCount / 3)))

        const createdPower = activatedPowers.size === 0 ? this.getCreatedPower(matches) : null
        const anchor = createdPower && matches[0]
        removalKeys.forEach((key) => {
          const [row, col] = key.split(',').map(Number)
          const gem = this.grid[row]?.[col]
          if (!gem || (anchor && row === anchor.row && col === anchor.col)) return
          this.tweens.add({
            targets: gem,
            scaleX: 0,
            scaleY: 0,
            alpha: 0,
            duration: 200,
            onComplete: () => gem.destroy(),
          })
          this.grid[row][col] = null
        })

        if (anchor) {
          const gem = this.grid[anchor.row][anchor.col]
          if (gem) {
            gem.gemType = createdPower
            gem.matchType = null
            gem.isPower = true
            gem.setTexture(createdPower, `${createdPower}.png`)
            gem.setDisplaySize(POWER_SIZE, POWER_SIZE)
            gem.setAlpha(1)
            this.animatePower(gem)
          }
        }

        this.time.delayedCall(220, () => this.dropGems())
      }

      dropGems() {
        // Compacta cada coluna e preenche todas as posições livres.
        for (let c = 0; c < COLS; c++) {
          const survivors = []
          for (let r = ROWS - 1; r >= 0; r--) {
            if (this.grid[r][c]) survivors.push(this.grid[r][c])
          }

          for (let r = 0; r < ROWS; r++) {
            this.grid[r][c] = null
          }

          let targetRow = ROWS - 1
          survivors.forEach((gem) => {
            this.grid[targetRow][c] = gem
            gem.gemRow = targetRow
            gem.gemCol = c
            this.tweens.add({
              targets: gem,
              y: this.offsetY + targetRow * CELL + CELL / 2,
              duration: 200,
              ease: 'Cubic.Out',
            })
            targetRow--
          })

          for (let r = targetRow; r >= 0; r--) {
            const gem = this.spawnGem(r, c, false)
            gem.gemRow = r
            gem.gemCol = c
            this.grid[r][c] = gem
            targetRow--
          }
        }

        this.time.delayedCall(300, () => {
          const next = this.findMatches()
          if (next.length > 0) {
            this.resolveMatches(next)
          } else {
            if (!this.hasAnyValidMove()) {
              this.shuffleUntilPlayable()
              this.time.delayedCall(900, () => {
                this.busy = false
              })
              return
            }
            this.busy = false
          }
        })
      }

      isValidSwap(a, b) {
        if (a.isPower || b.isPower) return true
        const rowA = a.gemRow
        const colA = a.gemCol
        const rowB = b.gemRow
        const colB = b.gemCol
        this.grid[rowA][colA] = b
        this.grid[rowB][colB] = a
        const valid = this.findMatches().length > 0
        this.grid[rowA][colA] = a
        this.grid[rowB][colB] = b
        return valid
      }

      hasAnyValidMove() {
        for (let r = 0; r < ROWS; r++) {
          for (let c = 0; c < COLS; c++) {
            const gem = this.grid[r][c]
            const right = this.grid[r][c + 1]
            const below = this.grid[r + 1]?.[c]
            if (
              right &&
              !gem.isPower &&
              !right.isPower &&
              this.isValidSwap(gem, right)
            ) {
              return true
            }
            if (
              below &&
              !gem.isPower &&
              !below.isPower &&
              this.isValidSwap(gem, below)
            ) {
              return true
            }
          }
        }
        return false
      }

      shuffleGridTypes(preservePowers = false) {
        if (preservePowers) {
          const gems = this.grid.flat().filter(Boolean)
          Phaser.Utils.Array.Shuffle(gems)

          let index = 0
          for (let r = 0; r < ROWS; r++) {
            for (let c = 0; c < COLS; c++) {
              const gem = gems[index++]
              const targetX = this.offsetX + c * CELL + CELL / 2
              const targetY = this.offsetY + r * CELL + CELL / 2
              this.grid[r][c] = gem
              gem.gemRow = r
              gem.gemCol = c

              if (gem.isPower) {
                gem.setTexture(gem.gemType, `${gem.gemType}.png`)
                gem.setDisplaySize(POWER_SIZE, POWER_SIZE)
              } else {
                const type = GEM_TYPES[Phaser.Math.Between(0, GEM_TYPES.length - 1)]
                gem.gemType = type
                gem.matchType = type
                gem.setTexture(type)
                gem.setDisplaySize(CELL - 4, CELL - 4)
                gem.setAngle(0)
              }
              gem.x = targetX
              gem.y = targetY
            }
          }
          return
        }

        for (let r = 0; r < ROWS; r++) {
          for (let c = 0; c < COLS; c++) {
            if (this.grid[r][c] && !(preservePowers && this.grid[r][c].isPower)) {
              const type = GEM_TYPES[Phaser.Math.Between(0, GEM_TYPES.length - 1)]
              this.grid[r][c].gemType = type
              this.grid[r][c].matchType = type
              this.grid[r][c].isPower = false
              this.grid[r][c].setTexture(type)
              this.grid[r][c].setDisplaySize(CELL - 4, CELL - 4)
            }
          }
          }
        }

        animateCurrentShuffle() {
          let index = 0
          this.grid.flat().forEach((gem) => {
            this.tweens.killTweensOf(gem)
            this.tweens.add({
              targets: gem,
              x: this.offsetX + gem.gemCol * CELL + CELL / 2,
              y: this.offsetY + gem.gemRow * CELL + CELL / 2,
              duration: 360,
              delay: index++ * 10,
              ease: 'Cubic.InOut',
            })
            if (gem.isPower) this.animatePower(gem)
          })
        }

        shuffleUntilPlayable() {
          let safety = 40
          do {
            this.shuffleGridTypes(true)
            safety--
          } while (
            safety > 0 &&
            (this.findMatches().length > 0 || !this.hasAnyValidMove())
          )
          this.animateCurrentShuffle()
        }

        shuffleBoard() {
          if (this.busy) return
          this.setGemSelected(this.selected, false)
          this.selected = null
          this.busy = true
          this.shuffleUntilPlayable()
          this.time.delayedCall(900, () => {
            this.busy = false
          })
        }
    }

    const config = {
      type: Phaser.AUTO,
      width: COLS * CELL + 32,
      height: ROWS * CELL + 56,
      transparent: true,
      parent: container,
      scene: GemsScene,
    }

    return new Phaser.Game(config)
  })
}

export default function GemsPage() {
  const { gems, addGems, resetGems } = useNexo()
  const containerRef = useRef(null)
  const gameRef = useRef(null)
  const [shuffleUses, setShuffleUses] = useState(3)
  const shuffleBoard = () => {
    if (shuffleUses <= 0) return
    gameRef.current?.scene.getScene('GemsScene')?.shuffleBoard()
    setShuffleUses((current) => current - 1)
  }

  useEffect(() => {
    let game
    let disposed = false
    createGame(containerRef.current, (amount) => {
      addGems(amount)
    }).then(g => {
      if (disposed) {
        g.destroy(true)
        return
      }
      game = g
      gameRef.current = g
    })

    return () => {
      disposed = true
      game?.destroy(false) // false = não remove o canvas do DOM
      gameRef.current?.destroy(true)
      gameRef.current = null
    }
  }, [])

  return (
    <div className={styles.wrapper}>
      <div className={styles.header}>
        <span className={styles.balance}>saldo: {gems}</span>
      </div>
      <div ref={containerRef} className={styles.canvas} />
      <div className={styles.shuffleControl}>
        <span className={styles.shuffleUses} aria-label={`${shuffleUses} usos restantes`}>
          {shuffleUses}
        </span>
        <button
          type="button"
          className={styles.shuffle}
          onClick={shuffleBoard}
          aria-label="embaralhar gems"
          title="embaralhar gems"
          disabled={shuffleUses === 0}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M4 7h3.5c2.8 0 4.2 2 6.1 5s3.3 5 6.4 5H22" />
            <path d="m19 14 3 3-3 3" />
            <path d="M4 17h3.5c1.2 0 2.2-.4 3.1-1.1M14.4 8.1C15.8 6.2 17.2 5 20 5h2" />
            <path d="m19 2 3 3-3 3" />
          </svg>
        </button>
        <button
          type="button"
          className={`${styles.shuffle} ${styles.resetGems}`}
          onClick={() => {
            if (window.confirm('zerar o saldo de gems?')) resetGems()
          }}
          aria-label="zerar saldo de gems"
          title="zerar saldo de gems"
        >
          <Trash size={18} weight="bold" aria-hidden="true" />
        </button>
      </div>
      <p className={styles.hint}>combine 3 ou mais gems para ganhar 💎</p>
    </div>
  )
}