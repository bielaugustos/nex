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
const POWER_TYPES = ['lightning', 'red', 'ice']
const POWER_ASSETS = {
  lightning: 'power_lightning',
  red: 'power_explosion',
  ice: 'power_cross',
}

// Multiplicador por nível de combo (índice = comboCount-1)
// combo 1 = x1, combo 2 = x1.5, combo 3 = x2, combo 4+ = x3
const COMBO_MULTIPLIERS = [1, 1.5, 2, 2.5, 3]
const COMBO_COLORS      = ['#facc15', '#fb923c', '#f87171', '#f43f5e', '#c084fc']
const COMBO_LABELS      = ['', 'COMBO!', 'GREAT!', 'AMAZING!', 'LEGENDARY!']

function getMultiplier(combo) {
  const idx = Math.min(combo - 1, COMBO_MULTIPLIERS.length - 1)
  return COMBO_MULTIPLIERS[Math.max(0, idx)]
}

function createGame(container, onGemsEarned) {
  return import('phaser').then(({ default: Phaser }) => {

    class GemsScene extends Phaser.Scene {
      constructor() {
        super({ key: 'GemsScene' })
        this.grid = []
        this.selected = null
        this.pointerStart = null
        this.busy = false
        this.comboCount = 0
        // UI de combo no topo do canvas
        this.comboBar = null      // objeto de texto do multiplicador
        this.comboBarTween = null // tween de saída
      }

      preload() {
        GEM_TYPES.forEach((name) => {
          this.load.image(name, `/data/${name}.png`)
        })
        POWER_TYPES.forEach((name) => {
          const assetName = POWER_ASSETS[name]
          this.load.atlas(name, `/data/powers/${assetName}.png`, `/data/powers/${assetName}.json`)
        })
        this.load.atlas('fx_lightning', '/data/powers/fx_lightning.png', '/data/powers/fx_lightning.json')
        this.load.atlas('fx_cross', '/data/powers/fx_cross.png', '/data/powers/fx_cross.json')
        this.load.atlas('fx_explosion', '/data/powers/fx_explosion.png', '/data/powers/fx_explosion.json')
      }

      create() {
        const offsetX = (this.scale.width - COLS * CELL) / 2
        const offsetY = 56
        this.offsetX = offsetX
        this.offsetY = offsetY

        this.gemGroup = this.add.group()
        this.buildGrid()
        this.createComboBar()

        this.input.on('gameobjectdown', (pointer, gem) => {
          if (this.busy) return
          this.pointerStart = { x: pointer.worldX, y: pointer.worldY, gem }
        })
        this.input.on('pointerup', (pointer) => {
          if (this.busy || !this.pointerStart) { this.pointerStart = null; return }

          const { x, y, gem } = this.pointerStart
          const dx = pointer.worldX - x
          const dy = pointer.worldY - y
          const threshold = Math.max(12, CELL * 0.35)
          const horizontal = Math.abs(dx) >= threshold
          const vertical   = Math.abs(dy) >= threshold

          if (horizontal || vertical) {
            this.setGemSelected(this.selected, false)
            this.selected = null
            const row = gem.gemRow + (vertical   ? (dy > 0 ? 1 : -1) : 0)
            const col = gem.gemCol + (horizontal ? (dx > 0 ? 1 : -1) : 0)
            const target = this.grid[row]?.[col]
            if (target) this.swapGems(gem, target)
          } else {
            this.onGemClick(gem)
          }
          this.pointerStart = null
        })
        this.input.on('pointerupoutside', () => { this.pointerStart = null })
      }

      // ─── BARRA DE COMBO ────────────────────────────────────────────────────

      createComboBar() {
        // Fundo semitransparente da barra
        this.comboBg = this.add.rectangle(
          this.scale.width / 2, 24,
          160, 32,
          0x000000, 0,
        )
        this.comboBg.setDepth(40)

        // Texto principal: "x2 GREAT!"
        this.comboText = this.add.text(this.scale.width / 2, 24, '', {
          fontFamily: 'monospace',
          fontSize: '15px',
          fontStyle: 'bold',
          color: '#facc15',
          stroke: '#000',
          strokeThickness: 3,
        })
        this.comboText.setOrigin(0.5, 0.5)
        this.comboText.setDepth(41)
        this.comboText.setAlpha(0)

        // Sublinhado: barra de progresso de combo (desaparece quando combo reseta)
        this.comboProgressBg = this.add.rectangle(
          this.scale.width / 2, 38,
          120, 3,
          0x333333, 0.6,
        )
        this.comboProgressBg.setDepth(40)
        this.comboProgressBg.setAlpha(0)

        this.comboProgress = this.add.rectangle(
          this.scale.width / 2 - 60, 38,
          0, 3,
          0xfacc15, 1,
        )
        this.comboProgress.setOrigin(0, 0.5)
        this.comboProgress.setDepth(41)
        this.comboProgress.setAlpha(0)
      }

      updateComboBar(combo) {
        if (this.comboBarTween) {
          this.comboBarTween.remove(false)
          this.comboBarTween = null
        }

        if (combo < 2) {
          // Esconde a barra
          this.tweens.add({
            targets: [this.comboText, this.comboBg, this.comboProgressBg, this.comboProgress],
            alpha: 0,
            duration: 300,
            ease: 'Quad.Out',
          })
          return
        }

        const mult   = getMultiplier(combo)
        const idx    = Math.min(combo - 1, COMBO_COLORS.length - 1)
        const color  = COMBO_COLORS[idx]
        const label  = COMBO_LABELS[idx] || 'LEGENDARY!'
        const progW  = Math.min(120, (combo / 5) * 120) // até 5 combos = barra cheia

        // Atualiza texto e cor
        this.comboText.setText(`x${mult % 1 === 0 ? mult : mult.toFixed(1)}  ${label}`)
        this.comboText.setColor(color)
        this.comboProgress.setFillStyle(Phaser.Display.Color.HexStringToColor(color).color)

        // Mostra e anima entrada (pop)
        this.tweens.add({
          targets: [this.comboText, this.comboBg, this.comboProgressBg, this.comboProgress],
          alpha: 1,
          duration: 120,
          ease: 'Quad.Out',
        })

        // Escala "pop" no texto
        this.comboText.setScale(1.3)
        this.tweens.add({
          targets: this.comboText,
          scaleX: 1,
          scaleY: 1,
          duration: 200,
          ease: 'Back.Out',
        })

        // Atualiza largura da progress bar
        this.tweens.add({
          targets: this.comboProgress,
          width: progW,
          duration: 180,
          ease: 'Quad.Out',
        })

        // Agenda sumida automática após 1.8s sem nova cascata
        this.comboBarTween = this.time.delayedCall(1800, () => {
          this.comboBarTween = null
          this.tweens.add({
            targets: [this.comboText, this.comboBg, this.comboProgressBg, this.comboProgress],
            alpha: 0,
            duration: 400,
            ease: 'Quad.In',
          })
        })
      }

      // ─── TEXTO FLUTUANTE DE PONTOS COM MULTIPLICADOR ──────────────────────

      showScoreFloat(baseScore, combo, matches) {
        if (matches.length === 0) return

        const mult        = getMultiplier(combo)
        const finalScore  = Math.round(baseScore * mult)
        const anchor      = matches[Math.floor(matches.length / 2)]
        const x           = this.offsetX + anchor.col * CELL + CELL / 2
        const y           = this.offsetY + anchor.row * CELL + CELL / 2 - 8

        const idx   = Math.min(combo - 1, COMBO_COLORS.length - 1)
        const color = combo >= 2 ? COMBO_COLORS[idx] : '#ffffff'

        // Pontos principais
        const scoreLabel = this.add.text(x, y, `+${finalScore}`, {
          fontFamily: 'monospace',
          fontSize: combo >= 3 ? '17px' : '13px',
          fontStyle: 'bold',
          color,
          stroke: '#000000',
          strokeThickness: 3,
        })
        scoreLabel.setOrigin(0.5, 0.5)
        scoreLabel.setDepth(29)

        this.tweens.add({
          targets: scoreLabel,
          y: y - 32,
          alpha: { from: 1, to: 0 },
          scaleX: { from: 0.8, to: 1.1 },
          scaleY: { from: 0.8, to: 1.1 },
          duration: 750,
          delay: 60,
          ease: 'Quad.Out',
          onComplete: () => scoreLabel.destroy(),
        })

        // Se combo >= 2, mostra o multiplicador em texto menor abaixo
        if (combo >= 2) {
          const multLabel = this.add.text(x, y + 14, `x${mult % 1 === 0 ? mult : mult.toFixed(1)}`, {
            fontFamily: 'monospace',
            fontSize: '10px',
            fontStyle: 'bold',
            color,
            stroke: '#000',
            strokeThickness: 2,
            alpha: 0.85,
          })
          multLabel.setOrigin(0.5, 0.5)
          multLabel.setDepth(28)
          this.tweens.add({
            targets: multLabel,
            y: y - 10,
            alpha: 0,
            duration: 650,
            delay: 100,
            ease: 'Quad.Out',
            onComplete: () => multLabel.destroy(),
          })
        }
      }

      // ─── TEXTO FLUTUANTE DE COMBO ─────────────────────────────────────────

      showComboText(combo, matches) {
        if (combo < 2) return

        let cx = 0, cy = 0
        matches.forEach(({ row, col }) => {
          cx += this.offsetX + col * CELL + CELL / 2
          cy += this.offsetY + row * CELL + CELL / 2
        })
        cx = cx / matches.length
        cy = cy / matches.length - CELL * 0.7

        const idx   = Math.min(combo - 1, COMBO_COLORS.length - 1)
        const color = COMBO_COLORS[idx]
        const label = COMBO_LABELS[idx] || 'LEGENDARY!'
        const size  = Math.min(11 + combo * 2, 22)

        const text = this.add.text(cx, cy, label, {
          fontFamily: 'monospace',
          fontSize: `${size}px`,
          fontStyle: 'bold',
          color,
          stroke: '#000000',
          strokeThickness: 3,
          shadow: { offsetX: 1, offsetY: 1, color: '#000', blur: 2, fill: true },
        })
        text.setOrigin(0.5, 0.5)
        text.setDepth(32)
        text.setScale(0.5)

        this.tweens.add({
          targets: text,
          y: cy - 24,
          scaleX: 1,
          scaleY: 1,
          alpha: { from: 1, to: 0 },
          duration: 900,
          ease: 'Cubic.Out',
          onComplete: () => text.destroy(),
        })
      }

      // ─── EFEITOS DE SUPERPOWER ────────────────────────────────────────────

      screenFlash(hexColor = 0xffffff, alpha = 0.45, duration = 180) {
        const flash = this.add.rectangle(
          this.scale.width / 2, this.scale.height / 2,
          this.scale.width, this.scale.height,
          hexColor, alpha,
        )
        flash.setDepth(50)
        this.tweens.add({
          targets: flash, alpha: 0, duration, ease: 'Quad.Out',
          onComplete: () => flash.destroy(),
        })
      }

      shockwave(x, y, hexColor = 0xffffff, maxRadius = CELL * 2.5) {
        const circle = this.add.circle(x, y, 4, hexColor, 0)
        circle.setStrokeStyle(3, hexColor, 0.9)
        circle.setDepth(25)
        this.tweens.add({
          targets: circle,
          scaleX: maxRadius / 4, scaleY: maxRadius / 4,
          alpha: { from: 0.9, to: 0 },
          duration: 380, ease: 'Quad.Out',
          onComplete: () => circle.destroy(),
        })
      }

      spawnParticles(x, y, color, count = 8, spread = CELL * 1.5) {
        for (let i = 0; i < count; i++) {
          const angle = (i / count) * Math.PI * 2
          const dist  = spread * (0.5 + Math.random() * 0.5)
          const dot   = this.add.circle(x, y, 3 + Math.random() * 4, color, 1)
          dot.setDepth(22)
          this.tweens.add({
            targets: dot,
            x: x + Math.cos(angle) * dist,
            y: y + Math.sin(angle) * dist,
            scaleX: 0.1, scaleY: 0.1, alpha: 0,
            duration: 350 + Math.random() * 200, ease: 'Quad.Out',
            onComplete: () => dot.destroy(),
          })
        }
      }

      lightningRowSweep(row) {
        const y      = this.offsetY + row * CELL + CELL / 2
        const totalW = COLS * CELL
        const line   = this.add.rectangle(this.offsetX - 10, y, 6, CELL * 0.7, 0xffffff, 0.95)
        line.setDepth(24)
        this.tweens.add({
          targets: line, x: this.offsetX + totalW + 10,
          scaleX: { from: 1, to: 0.3 }, alpha: { from: 0.95, to: 0 },
          duration: 220, ease: 'Quad.In',
          onComplete: () => line.destroy(),
        })
        const trail = this.add.rectangle(this.offsetX + totalW / 2, y, totalW, CELL * 0.6, 0xfacc15, 0.35)
        trail.setDepth(23)
        this.tweens.add({
          targets: trail, alpha: 0, scaleY: 0.1, duration: 300, ease: 'Quad.Out',
          onComplete: () => trail.destroy(),
        })
      }

      iceColSweep(col) {
        const x      = this.offsetX + col * CELL + CELL / 2
        const totalH = ROWS * CELL
        const line   = this.add.rectangle(x, this.offsetY - 10, CELL * 0.7, 6, 0xffffff, 0.95)
        line.setDepth(24)
        this.tweens.add({
          targets: line, y: this.offsetY + totalH + 10,
          scaleY: { from: 1, to: 0.3 }, alpha: { from: 0.95, to: 0 },
          duration: 220, ease: 'Quad.In',
          onComplete: () => line.destroy(),
        })
        const trail = this.add.rectangle(x, this.offsetY + totalH / 2, CELL * 0.6, totalH, 0x7dd3fc, 0.35)
        trail.setDepth(23)
        this.tweens.add({
          targets: trail, alpha: 0, scaleX: 0.1, duration: 300, ease: 'Quad.Out',
          onComplete: () => trail.destroy(),
        })
      }

      explosionBurst(x, y) {
        for (let i = 0; i < 3; i++) {
          const ring = this.add.circle(x, y, 4, 0xff3b30, 0)
          ring.setStrokeStyle(2 + i, i === 0 ? 0xffffff : 0xff6b30, 0.9)
          ring.setDepth(25)
          this.tweens.add({
            targets: ring,
            scaleX: (CELL * (1.5 + i)) / 4, scaleY: (CELL * (1.5 + i)) / 4,
            alpha: { from: 0.9, to: 0 }, duration: 400 + i * 60, delay: i * 60,
            ease: 'Quad.Out', onComplete: () => ring.destroy(),
          })
        }
        for (let i = 0; i < 8; i++) {
          const angle = (i / 8) * Math.PI * 2
          const len   = CELL * 1.4
          const spark = this.add.rectangle(x, y, 10, 3, 0xffcc44, 1)
          spark.setRotation(angle)
          spark.setDepth(26)
          this.tweens.add({
            targets: spark,
            x: x + Math.cos(angle) * len, y: y + Math.sin(angle) * len,
            scaleX: 0.1, scaleY: 0.1, alpha: 0,
            duration: 320, ease: 'Quad.Out',
            onComplete: () => spark.destroy(),
          })
        }
      }

      showPowerEffect(power, row, col) {
        const x = this.offsetX + col * CELL + CELL / 2
        const y = this.offsetY + row * CELL + CELL / 2

        const fade = (target, duration = 300) => {
          this.tweens.add({
            targets: target, alpha: 0, scaleX: 1.25, scaleY: 1.25,
            duration, ease: 'Cubic.Out', onComplete: () => target.destroy(),
          })
        }

        if (power === 'lightning') {
          this.screenFlash(0xfacc15, 0.3, 160)
          const flash = this.add.image(x, y, 'fx_lightning', 'fx_lightning.png')
          flash.setDisplaySize(CELL * 2.2, CELL * 2.2).setDepth(20)
          fade(flash, 320)
          this.lightningRowSweep(row)
          this.spawnParticles(x, y, 0xfacc15, 10, CELL * 1.2)
          this.cameras.main.shake(200, 0.004)
        } else if (power === 'red') {
          this.screenFlash(0xff3b30, 0.4, 200)
          const burst = this.add.image(x, y, 'fx_explosion', 'fx_explosion.png')
          burst.setDisplaySize(CELL * 2.2, CELL * 2.2).setDepth(20)
          fade(burst, 400)
          this.explosionBurst(x, y)
          this.shockwave(x, y, 0xff6b30, CELL * 2.8)
          this.cameras.main.shake(280, 0.007)
        } else if (power === 'ice') {
          this.screenFlash(0xa78bfa, 0.3, 200)
          const cross = this.add.image(x, y, 'fx_cross', 'fx_cross.png')
          cross.setDisplaySize(CELL * 2.2, CELL * 2.2).setDepth(20)
          fade(cross, 360)
          this.lightningRowSweep(row)
          this.iceColSweep(col)
          this.shockwave(x, y, 0xa78bfa, CELL * 2)
          this.spawnParticles(x, y, 0xa78bfa, 12, CELL * 1.4)
          this.cameras.main.shake(240, 0.005)
        }
      }

      // ─── FLASH DE MATCH ───────────────────────────────────────────────────

      flashMatchedGems(keys, callback) {
        const gems = [...keys].map(k => {
          const [r, c] = k.split(',').map(Number)
          return this.grid[r]?.[c]
        }).filter(Boolean)

        if (gems.length === 0) { callback(); return }

        this.tweens.add({
          targets: gems,
          scaleX: { from: 1, to: 1.18 }, scaleY: { from: 1, to: 1.18 },
          alpha: { from: 1, to: 0.85 },
          duration: 90, ease: 'Quad.Out', yoyo: true,
          onComplete: callback,
        })
      }

      // ─── LÓGICA PRINCIPAL ─────────────────────────────────────────────────

      buildGrid() {
        for (let r = 0; r < ROWS; r++) {
          this.grid[r] = []
          for (let c = 0; c < COLS; c++) {
            this.grid[r][c] = this.spawnGem(r, c, true)
          }
        }
        while (this.findMatches().length > 0) this.shuffleGridTypes()
      }

      spawnGem(row, col, instant = false) {
        const type    = GEM_TYPES[Phaser.Math.Between(0, GEM_TYPES.length - 1)]
        const x       = this.offsetX + col * CELL + CELL / 2
        const targetY = this.offsetY + row * CELL + CELL / 2
        const startY  = instant ? targetY : this.offsetY - CELL

        const gem = this.add.image(x, startY, type)
        gem.setDisplaySize(CELL - 4, CELL - 4)
        gem.setInteractive()
        gem.gemRow   = row
        gem.gemCol   = col
        gem.gemType  = type
        gem.matchType = type
        gem.isPower  = false

        if (!instant) {
          this.tweens.add({ targets: gem, y: targetY, duration: 250, ease: 'Bounce.Out' })
        }
        return gem
      }

      setGemSelected(gem, selected) {
        if (!gem) return
        this.tweens.killTweensOf(gem)
        const size = selected
          ? gem.isPower ? CELL - 4 : CELL + 2
          : gem.isPower ? POWER_SIZE : CELL - 4
        gem.setDisplaySize(size, size)
        if (selected) {
          gem.angle = -3
          this.tweens.add({
            targets: gem,
            angle: 3,
            duration: 110,
            yoyo: true,
            repeat: -1,
            ease: 'Sine.easeInOut',
          })
        } else {
          gem.angle = 0
          if (gem.isPower) this.animatePower(gem)
        }
      }

      onGemClick(gem) {
        if (!this.selected) { this.selected = gem; this.setGemSelected(gem, true); return }
        if (this.selected === gem) { this.setGemSelected(gem, false); this.selected = null; return }

        const isAdjacent =
          (Math.abs(gem.gemRow - this.selected.gemRow) === 1 && gem.gemCol === this.selected.gemCol) ||
          (Math.abs(gem.gemCol - this.selected.gemCol) === 1 && gem.gemRow === this.selected.gemRow) ||
          (Math.abs(gem.gemRow - this.selected.gemRow) === 1 &&
            Math.abs(gem.gemCol - this.selected.gemCol) === 1)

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
        this.comboCount = 0 // reset a cada jogada manual

        const ax = a.x, ay = a.y, bx = b.x, by = b.y

        this.tweens.add({ targets: a, x: bx, y: by, duration: 200 })
        this.tweens.add({
          targets: b, x: ax, y: ay, duration: 200,
          onComplete: () => {
            const tmpR = a.gemRow, tmpC = a.gemCol
            this.grid[b.gemRow][b.gemCol] = a
            this.grid[tmpR][tmpC] = b
            ;[a.gemRow, b.gemRow] = [b.gemRow, a.gemRow]
            ;[a.gemCol, b.gemCol] = [b.gemCol, a.gemCol]

            const matches  = this.findMatches()
            const hasPower = a.isPower || b.isPower

            if (matches.length === 0 && !hasPower) {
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
                ? [{ row: a.gemRow, col: a.gemCol }, { row: b.gemRow, col: b.gemCol }]
                : matches
              this.resolveMatches(activated)
            }
          },
        })
      }

      findMatches() {
        const matched   = new Set()
        const visited   = new Set()
        const directions = [[-1, 0], [1, 0], [0, -1], [0, 1]]

        for (let startRow = 0; startRow < ROWS; startRow++) {
          for (let startCol = 0; startCol < COLS; startCol++) {
            const startKey  = `${startRow},${startCol}`
            const startType = this.grid[startRow][startCol]?.matchType
            if (!startType || visited.has(startKey)) continue

            const component = []
            const queue     = [{ row: startRow, col: startCol }]
            visited.add(startKey)

            while (queue.length > 0) {
              const { row, col } = queue.shift()
              component.push({ row, col })
              directions.forEach(([dr, dc]) => {
                const nr = row + dr, nc = col + dc
                if (nr < 0 || nr >= ROWS || nc < 0 || nc >= COLS) return
                const nk = `${nr},${nc}`
                if (!visited.has(nk) && this.grid[nr][nc]?.matchType === startType) {
                  visited.add(nk)
                  queue.push({ row: nr, col: nc })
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
        if (power === 'lightning') {
          for (let c = 0; c < COLS; c++) cells.push({ row, col: c })
        }
        if (power === 'ice') {
          for (let c = 0; c < COLS; c++) cells.push({ row, col: c })
          for (let r = 0; r < ROWS; r++) cells.push({ row: r, col })
        }
        if (power === 'red') {
          for (let r = row - 1; r <= row + 1; r++)
            for (let c = col - 1; c <= col + 1; c++)
              if (r >= 0 && r < ROWS && c >= 0 && c < COLS) cells.push({ row: r, col: c })
        }
        return cells
      }

      animatePower(gem) {
        gem.angle = -4
        this.tweens.add({ targets: gem, angle: 4, duration: 140, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' })
      }

      getCreatedPower(matches) {
        if (matches.length < 4) return null
        const rows = new Set(matches.map(({ row }) => row))
        const cols = new Set(matches.map(({ col }) => col))
        const isTwoByTwo =
          matches.length === 4 &&
          rows.size === 2 &&
          cols.size === 2
        const isBentShape = rows.size > 1 && cols.size > 1 && !isTwoByTwo
        if (isBentShape) return 'ice'
        return matches.length === 4 ? 'red' : 'lightning'
      }

      resolveMatches(matches) {
        this.comboCount++

        const removalKeys     = new Set(matches.map(({ row, col }) => `${row},${col}`))
        const activatedPowers = new Set()
        const pending         = [...matches]

        while (pending.length > 0) {
          const { row, col } = pending.pop()
          const key = `${row},${col}`
          const gem = this.grid[row]?.[col]
          if (!gem || activatedPowers.has(key) || !gem.isPower) continue
          activatedPowers.add(key)
          this.showPowerEffect(gem.gemType, row, col)
          this.getPowerCells(gem.gemType, row, col).forEach((cell) => {
            const cellKey = `${cell.row},${cell.col}`
            if (!removalKeys.has(cellKey)) { removalKeys.add(cellKey); pending.push(cell) }
          })
        }

        const removalCount = removalKeys.size
        const baseScore    = Math.max(1, Math.floor(removalCount / 3))
        const mult         = getMultiplier(this.comboCount)
        const finalScore   = Math.round(baseScore * mult)

        // Passa pontos com multiplicador para o componente React
        onGemsEarned(finalScore)

        // UI de combo (barra no topo do canvas)
        this.updateComboBar(this.comboCount)

        // Texto flutuante de combo e pontos
        this.showComboText(this.comboCount, matches)
        this.showScoreFloat(baseScore, this.comboCount, matches)

        // Flash + remoção animada
        this.flashMatchedGems(removalKeys, () => {
          const createdPower = activatedPowers.size === 0 ? this.getCreatedPower(matches) : null
          const anchor       = createdPower && matches[0]

          removalKeys.forEach((key) => {
            const [row, col] = key.split(',').map(Number)
            const gem = this.grid[row]?.[col]
            if (!gem || (anchor && row === anchor.row && col === anchor.col)) return
            this.tweens.add({
              targets: gem, scaleX: 0, scaleY: 0, alpha: 0,
              duration: 160, ease: 'Back.In',
              onComplete: () => gem.destroy(),
            })
            this.grid[row][col] = null
          })

          if (anchor) {
            const gem = this.grid[anchor.row][anchor.col]
            if (gem) {
              gem.gemType  = createdPower
              gem.matchType = null
              gem.isPower  = true
              gem.setTexture(createdPower, `${createdPower}.png`)
              gem.setDisplaySize(POWER_SIZE, POWER_SIZE)
              gem.setAlpha(1)
              this.animatePower(gem)
            }
          }

          this.time.delayedCall(200, () => this.dropGems())
        })
      }

      dropGems() {
        for (let c = 0; c < COLS; c++) {
          const survivors = []
          for (let r = ROWS - 1; r >= 0; r--) {
            if (this.grid[r][c]) survivors.push(this.grid[r][c])
          }
          for (let r = 0; r < ROWS; r++) this.grid[r][c] = null

          let targetRow = ROWS - 1
          survivors.forEach((gem) => {
            this.grid[targetRow][c] = gem
            gem.gemRow = targetRow
            gem.gemCol = c
            this.tweens.add({
              targets: gem, y: this.offsetY + targetRow * CELL + CELL / 2,
              duration: 200, ease: 'Cubic.Out',
            })
            targetRow--
          })
          for (let r = targetRow; r >= 0; r--) {
            const gem = this.spawnGem(r, c, false)
            gem.gemRow = r; gem.gemCol = c
            this.grid[r][c] = gem
            targetRow--
          }
        }

        this.time.delayedCall(300, () => {
          const next = this.findMatches()
          if (next.length > 0) {
            // Cascata — combo continua!
            this.resolveMatches(next)
          } else {
            this.comboCount = 0
            this.updateComboBar(0) // esconde barra
            if (!this.hasAnyValidMove()) {
              this.shuffleUntilPlayable()
              this.time.delayedCall(900, () => { this.busy = false })
              return
            }
            this.busy = false
          }
        })
      }

      isValidSwap(a, b) {
        if (a.isPower || b.isPower) return true
        this.grid[a.gemRow][a.gemCol] = b
        this.grid[b.gemRow][b.gemCol] = a
        const valid = this.findMatches().length > 0
        this.grid[a.gemRow][a.gemCol] = a
        this.grid[b.gemRow][b.gemCol] = b
        return valid
      }

      hasAnyValidMove() {
        for (let r = 0; r < ROWS; r++) {
          for (let c = 0; c < COLS; c++) {
            const gem   = this.grid[r][c]
            const right = this.grid[r][c + 1]
            const below = this.grid[r + 1]?.[c]
            if (right && !gem.isPower && !right.isPower && this.isValidSwap(gem, right)) return true
            if (below && !gem.isPower && !below.isPower && this.isValidSwap(gem, below)) return true
            const diagonalRight = this.grid[r + 1]?.[c + 1]
            const diagonalLeft = this.grid[r + 1]?.[c - 1]
            if (
              diagonalRight &&
              !gem.isPower &&
              !diagonalRight.isPower &&
              this.isValidSwap(gem, diagonalRight)
            ) return true
            if (
              diagonalLeft &&
              !gem.isPower &&
              !diagonalLeft.isPower &&
              this.isValidSwap(gem, diagonalLeft)
            ) return true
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
              this.grid[r][c] = gem
              gem.gemRow = r; gem.gemCol = c
              if (gem.isPower) {
                gem.setTexture(gem.gemType, `${gem.gemType}.png`)
                gem.setDisplaySize(POWER_SIZE, POWER_SIZE)
              } else {
                const type = GEM_TYPES[Phaser.Math.Between(0, GEM_TYPES.length - 1)]
                gem.gemType = type; gem.matchType = type
                gem.setTexture(type).setDisplaySize(CELL - 4, CELL - 4).setAngle(0)
              }
              gem.x = this.offsetX + c * CELL + CELL / 2
              gem.y = this.offsetY + r * CELL + CELL / 2
            }
          }
          return
        }
        for (let r = 0; r < ROWS; r++) {
          for (let c = 0; c < COLS; c++) {
            if (this.grid[r][c] && !(preservePowers && this.grid[r][c].isPower)) {
              const type = GEM_TYPES[Phaser.Math.Between(0, GEM_TYPES.length - 1)]
              this.grid[r][c].gemType  = type
              this.grid[r][c].matchType = type
              this.grid[r][c].isPower  = false
              this.grid[r][c].setTexture(type).setDisplaySize(CELL - 4, CELL - 4)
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
            duration: 360, delay: index++ * 10, ease: 'Cubic.InOut',
          })
          if (gem.isPower) this.animatePower(gem)
        })
      }

      shuffleUntilPlayable() {
        let safety = 40
        do {
          this.shuffleGridTypes(true)
          safety--
        } while (safety > 0 && (this.findMatches().length > 0 || !this.hasAnyValidMove()))
        this.animateCurrentShuffle()
      }

      shuffleBoard() {
        if (this.busy) return
        this.setGemSelected(this.selected, false)
        this.selected = null
        this.busy = true
        this.shuffleUntilPlayable()
        this.time.delayedCall(900, () => { this.busy = false })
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
  const gameRef      = useRef(null)
  const [shuffleUses, setShuffleUses] = useState(3)

  const shuffleBoard = () => {
    if (shuffleUses <= 0) return
    gameRef.current?.scene.getScene('GemsScene')?.shuffleBoard()
    setShuffleUses((c) => c - 1)
  }

  useEffect(() => {
    const container = containerRef.current
    let game, disposed = false
    container?.replaceChildren()
    createGame(container, (amount) => { addGems(amount) }).then(g => {
      if (disposed) { g.destroy(true); return }
      game = g; gameRef.current = g
    })
    return () => {
      disposed = true
      game?.destroy(true)
      if (gameRef.current === game) gameRef.current = null
      container?.replaceChildren()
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
          type="button" className={styles.shuffle} onClick={shuffleBoard}
          aria-label="embaralhar gems" title="embaralhar gems" disabled={shuffleUses === 0}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M4 7h3.5c2.8 0 4.2 2 6.1 5s3.3 5 6.4 5H22" />
            <path d="m19 14 3 3-3 3" />
            <path d="M4 17h3.5c1.2 0 2.2-.4 3.1-1.1M14.4 8.1C15.8 6.2 17.2 5 20 5h2" />
            <path d="m19 2 3 3-3 3" />
          </svg>
        </button>
        <button
          type="button" className={`${styles.shuffle} ${styles.resetGems}`}
          onClick={() => { if (window.confirm('zerar o saldo de gems?')) resetGems() }}
          aria-label="zerar saldo de gems" title="zerar saldo de gems"
        >
          <Trash size={18} weight="bold" aria-hidden="true" />
        </button>
      </div>
      <p className={styles.hint}>combine 3 ou mais gems para ganhar 💎</p>
    </div>
  )
}