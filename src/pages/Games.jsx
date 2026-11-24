import { useCallback, useEffect, useRef, useState } from 'react'
import { CaretDown, Medal, Target, Trash, Trophy } from '@phosphor-icons/react'
import { useNexo } from '../store/NexoContext.jsx'
import { useStored } from '../hooks/useStored.js'
import { calcMatchXP, useXP } from './useXP.js'
import { ALL_MISSIONS_BONUS, useMissions } from './useMissions.js'
import { useAchievements } from './useAchievements.js'
import { useHighScore } from './useHighScore.js'
import { GAME_MODES, useGameMode } from './useGameMode.js'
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
const COMBO_LABELS      = ['', 'combo!', 'great!', 'amazing!', 'legendary!']

// Campanha declarativa: o modo livre continua usando apenas os eventos do jogo.
const LEVELS = Array.from({ length: 20 }, (_, index) => {
  const id = index + 1
  const objectives = [
    { type: 'matches', target: 3 + Math.floor(id / 3), label: 'faça combinações' },
    { type: 'gemsRemoved', target: 18 + id * 3, label: 'remova gems' },
    { type: 'combo', target: Math.min(5, 2 + Math.floor(id / 5)), label: 'alcance combo' },
    { type: 'powers', target: 1 + Math.floor(id / 7), label: 'ative poderes' },
    { type: 'shuffles', target: 1 + Math.floor(id / 10), label: 'use embaralhamentos' },
  ]
  const objective = objectives[index % objectives.length]
  return { id, objective, moves: id % 4 === 0 ? 14 + id : null, time: id % 4 === 1 ? 35 + id * 2 : null, reward: { gems: 20 + id * 5, xp: 20 + id * 8 } }
})
const EMPTY_LEVEL_STATE = { unlocked: 1, completed: {} }
function normalizeLevelState(value) {
  if (!value || typeof value !== 'object') return EMPTY_LEVEL_STATE
  return { unlocked: Math.min(20, Math.max(1, Number(value.unlocked) || 1)), completed: value.completed && typeof value.completed === 'object' ? value.completed : {} }
}

function getMultiplier(combo) {
  const idx = Math.min(combo - 1, COMBO_MULTIPLIERS.length - 1)
  return COMBO_MULTIPLIERS[Math.max(0, idx)]
}

function createGame(container, onGemsEarned, onXPEarned, callbacks = {}) {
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
        this.modeOverlay = null
      }

      preload() {
        this.load.on('progress', (value) => callbacks.onLoadProgress?.(value))
        this.load.once('complete', () => callbacks.onLoadProgress?.(1))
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
        callbacks.onReady?.()
        callbacks.onModeOverReady?.((config) => this.showModeOverlay(config))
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
        this.comboText.setResolution(2)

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
        const label  = COMBO_LABELS[idx] || 'legendary!'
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
        scoreLabel.setResolution(2)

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
          multLabel.setResolution(2)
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

      showXPFloat(amount, matches) {
        if (!amount || matches.length === 0) return
        const anchor = matches[Math.floor(matches.length / 2)]
        const x = this.offsetX + anchor.col * CELL + CELL / 2
        const y = this.offsetY + anchor.row * CELL + CELL / 2 + 14
        const label = this.add.text(x, y, `+${amount} XP`, {
          fontFamily: 'monospace',
          fontSize: '10px',
          fontStyle: 'bold',
          color: '#c084fc',
          stroke: '#000000',
          strokeThickness: 2,
        })
        label.setOrigin(0.5, 0.5)
        label.setDepth(28)
        this.tweens.add({
          targets: label,
          y: y - 24,
          alpha: 0,
          duration: 800,
          ease: 'Quad.Out',
          onComplete: () => label.destroy(),
        })
      }

      showLevelUpToast(levelUps) {
        if (!levelUps?.length) return
        const latest = levelUps[levelUps.length - 1]
        const text = this.add.text(
          this.scale.width / 2,
          28,
          `nível ${latest.level}! ${latest.reward?.label || ''}`,
          {
            fontFamily: 'monospace',
            fontSize: '11px',
            fontStyle: 'bold',
            color: '#fde68a',
            padding: { left: 8, right: 8, top: 5, bottom: 5 },
            stroke: '#000000',
            strokeThickness: 2,
          },
        )
        text.setOrigin(0.5, 0.5)
        text.setDepth(50)
        const background = this.add.graphics()
        background.fillStyle(0x312e81, 1)
        background.fillRoundedRect(
          -text.width / 2,
          -text.height / 2,
          text.width,
          text.height,
          8,
        )
        background.setPosition(text.x, text.y)
        background.setDepth(49)
        this.tweens.add({
          targets: [text, background],
          alpha: 0,
          y: 18,
          delay: 1800,
          duration: 500,
          onComplete: () => {
            text.destroy()
            background.destroy()
          },
        })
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
        const label = COMBO_LABELS[idx] || 'legendary!'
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
        text.setResolution(2)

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
        callbacks.onSwap?.()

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
          callbacks.onPower?.(gem.gemType)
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
        const xpAmount = calcMatchXP(removalCount, this.comboCount)
        const levelUps = onXPEarned?.(xpAmount) || []
        callbacks.onMatch?.({
          type: 'match',
          gemsRemoved: removalCount,
          combo: this.comboCount,
          gemsEarned: finalScore,
        })

        // UI de combo (barra no topo do canvas)
        this.updateComboBar(this.comboCount)

        // Texto flutuante de combo e pontos
        this.showComboText(this.comboCount, matches)
        this.showScoreFloat(baseScore, this.comboCount, matches)
        this.showXPFloat(xpAmount, matches)
        this.showLevelUpToast(levelUps)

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

      restartBoard() {
        this.input.enabled = true
        this.modeOverlay?.destroy(true)
        this.modeOverlay = null
        this.setGemSelected(this.selected, false)
        this.selected = null
        this.busy = true
        this.gemGroup?.clear(true, true)
        this.grid.flat().forEach((gem) => gem?.destroy())
        this.grid = []
        this.comboCount = 0
        this.updateComboBar(0)
        this.buildGrid()
        this.busy = false
      }

      showModeOverlay(modeConfig) {
        this.modeOverlay?.destroy(true)
        const dim = this.add.rectangle(
          this.scale.width / 2,
          this.scale.height / 2,
          this.scale.width,
          this.scale.height,
          0x000000,
          0,
        ).setDepth(70)
        const label = this.add.text(this.scale.width / 2, this.scale.height / 2 - 20, modeConfig.icon, {
          fontFamily: 'monospace',
          fontSize: '36px',
        }).setOrigin(0.5).setDepth(71).setAlpha(0).setScale(0.3)
        const sub = this.add.text(this.scale.width / 2, this.scale.height / 2 + 24, 'fim de partida', {
          fontFamily: 'monospace',
          fontSize: '14px',
          fontStyle: 'bold',
          color: modeConfig.color,
          stroke: '#000',
          strokeThickness: 3,
        }).setOrigin(0.5).setDepth(71).setAlpha(0)
        this.modeOverlay = this.add.container(0, 0, [dim, label, sub]).setDepth(70)
        this.tweens.add({ targets: dim, fillAlpha: 0.7, duration: 300, ease: 'Quad.Out' })
        this.tweens.add({ targets: label, alpha: 1, scaleX: 1, scaleY: 1, duration: 350, ease: 'Back.Out' })
        this.tweens.add({ targets: sub, alpha: 1, duration: 250, delay: 180, ease: 'Quad.Out' })
        this.input.enabled = false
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

function ModePicker({ currentMode, onSelect }) {
  return (
    <div className={styles.modePickerOverlay} role="dialog" aria-label="selecionar modo de jogo">
      <p className={styles.modePickerTitle}>modo de jogo</p>
      <div className={styles.modePickerGrid}>
        {Object.values(GAME_MODES).map((config) => (
          <button
            key={config.id}
            type="button"
            className={`${styles.modeCard} ${currentMode === config.id ? styles.modeCardActive : ''}`}
            style={{ '--mode-color': config.color }}
            onClick={() => onSelect(config.id)}
            aria-pressed={currentMode === config.id}
          >
            <span className={styles.modeCardIcon}>{config.icon}</span>
            <span className={styles.modeCardLabel}>{config.label}</span>
            <span className={styles.modeCardDesc}>{config.description}</span>
          </button>
        ))}
      </div>
    </div>
  )
}

function ModeHUD({ mode, modeState, onChangeMode }) {
  const config = GAME_MODES[mode]
  if (mode === 'zen') {
    return (
      <div className={styles.modeHudZen} aria-label="modo zen — sem limites">
        <span>{config.icon}</span>
        <span className={styles.modeHudZenLabel}>zen</span>
        <button type="button" className={styles.modeHudChange} onClick={onChangeMode} title="mudar modo">⇄</button>
      </div>
    )
  }

  const value = mode === 'time'
    ? `${String(Math.floor(modeState.timeLeft / 60)).padStart(2, '0')}:${String(modeState.timeLeft % 60).padStart(2, '0')}`
    : `${modeState.movesLeft} mov.`
  const limit = mode === 'time' ? config.timeLimit : config.moveLimit
  const current = mode === 'time' ? modeState.timeLeft : modeState.movesLeft
  const low = mode === 'time' ? current <= 10 : current <= 5

  return (
    <div className={`${styles.modeHud} ${low ? styles.modeHudLow : ''}`} style={{ '--mode-color': config.color }}>
      <span className={styles.modeHudIcon}>{config.icon}</span>
      <div className={styles.modeHudBody}>
        <span className={`${styles.modeHudValue} ${low ? styles.modeHudValueLow : ''}`}>{value}</span>
        <div className={styles.modeHudTrack}>
          <div className={styles.modeHudFill} style={{ width: `${Math.min(100, (current / limit) * 100)}%` }} />
        </div>
      </div>
      <button type="button" className={styles.modeHudChange} onClick={onChangeMode} title="mudar modo">⇄</button>
    </div>
  )
}

function ModeOverScreen({ mode, result, onPlayAgain, onChangeMode }) {
  if (!result) return null
  const config = GAME_MODES[mode]
  return (
    <div className={styles.modeOverOverlay} role="dialog" aria-label="fim de partida">
      <div className={styles.modeOverCard} style={{ '--mode-color': config.color }}>
        <span className={styles.modeOverIcon}>{config.icon}</span>
        <h2 className={styles.modeOverTitle}>{config.label}</h2>
        <p className={styles.modeOverReason}>{result.reason}</p>
        <div className={styles.modeOverStats}>
          <div className={styles.modeOverStat}>
            <span className={styles.modeOverStatValue}>{result.score + result.bonusGems}💎</span>
            <span className={styles.modeOverStatLabel}>total</span>
          </div>
          {result.bonusGems > 0 && (
            <div className={styles.modeOverStat}>
              <span className={styles.modeOverStatValue} style={{ color: config.color }}>+{result.bonusGems}💎</span>
              <span className={styles.modeOverStatLabel}>bônus</span>
            </div>
          )}
          <div className={styles.modeOverStat}>
            <span className={styles.modeOverStatValue}>{result.matches}</span>
            <span className={styles.modeOverStatLabel}>matches</span>
          </div>
          {result.maxCombo >= 2 && (
            <div className={styles.modeOverStat}>
              <span className={styles.modeOverStatValue}>x{result.maxCombo}</span>
              <span className={styles.modeOverStatLabel}>combo máx.</span>
            </div>
          )}
        </div>
        <div className={styles.modeOverActions}>
          <button type="button" className={styles.modeOverBtnPrimary} onClick={onPlayAgain}>jogar de novo</button>
          <button type="button" className={styles.modeOverBtnSecondary} onClick={onChangeMode}>mudar modo</button>
        </div>
      </div>
    </div>
  )
}

function LevelPicker({ levelState, currentLevel, onSelect, onClose }) {
  return <div className={styles.levelSelectOverlay} role="dialog" aria-label="selecionar nível"><div className={styles.levelSelectCard}>
    <div className={styles.levelSelectHeader}><h2>níveis</h2><button type="button" className={styles.panelClose} onClick={onClose} aria-label="fechar níveis"><CaretDown size={15} aria-hidden="true" /></button></div>
    <p className={styles.levelSelectHint}>complete em ordem para desbloquear o próximo</p><div className={styles.levelGrid}>
      {LEVELS.map((level) => { const result = levelState.completed[level.id]; const locked = level.id > levelState.unlocked; return <button key={level.id} type="button" className={`${styles.levelCell} ${currentLevel === level.id ? styles.levelCellActive : ""} ${locked ? styles.levelCellLocked : ""} ${result ? styles.levelCellDone : ""}`} disabled={locked} onClick={() => onSelect(level.id)} aria-label={`nível ${level.id}${locked ? ", bloqueado" : ""}`}><strong>{locked ? "🔒" : level.id}</strong><span>{result ? "★".repeat(result.stars) : "☆"}</span></button> })}
    </div></div></div>
}
function LevelHUD({ level, progress, movesLeft, timeLeft }) {
  const target = level.objective.target; const value = Math.min(target, progress)
  return <div className={styles.levelHud} aria-live="polite"><div><strong>nível {level.id}</strong><span>{level.objective.label}: {value}/{target}</span><span className={styles.levelHudMeta}>{movesLeft != null && `${movesLeft} mov.`}{timeLeft != null && ` ${timeLeft}s`}</span></div><div className={styles.levelHudTrack}><span style={{ width: `${(value / target) * 100}%` }} /></div></div>
}
function LevelOverScreen({ level, status, stars, onNext, onRestart, onLevels }) {
  const complete = status === "complete"; return <div className={styles.levelOverOverlay} role="dialog" aria-label={complete ? "nível completo" : "nível falhou"}><div className={complete ? styles.levelCompleteCard : styles.levelFailedCard}><span className={styles.levelOverIcon}>{complete ? "🏆" : "💥"}</span><h2>{complete ? "nível completo!" : "tente novamente"}</h2><p>{complete ? `nível ${level.id} · ${"★".repeat(stars)}${"☆".repeat(3 - stars)}` : "o objetivo não foi alcançado a tempo."}</p><div className={styles.levelOverActions}>{complete && level.id < 20 && <button type="button" onClick={onNext}>próximo nível</button>}<button type="button" onClick={onRestart}>jogar de novo</button><button type="button" onClick={onLevels}>ver níveis</button></div></div></div>
}

function MissionsPanel({ missions, allDone, bonusClaimed, onClaimBonus, onClose }) {
  return (
    <div className={styles.panel} role="dialog" aria-label="missões diárias">
      <div className={styles.panelHeader}>
        <span>missões diárias <small>{missions.filter((mission) => mission.done).length}/3</small></span>
        <button type="button" className={styles.panelClose} onClick={onClose} aria-label="fechar missões">
          <CaretDown size={15} aria-hidden="true" />
        </button>
      </div>
      <ul className={styles.missionList}>
        {missions.map((mission) => (
          <li key={mission.id} className={`${styles.missionItem} ${mission.done ? styles.missionDone : ''}`}>
            <div className={styles.missionLabel}>
              <span className={styles.missionCheck}>
                {mission.done && <span className={styles.missionCheckDot} />}
              </span>
              <span>{mission.label}</span>
            </div>
            <div className={styles.missionMeta}>
              <div className={styles.missionTrack}>
                <div className={styles.missionFill} style={{ width: `${(mission.progress / mission.goal) * 100}%` }} />
              </div>
              <span className={styles.missionCount}>{mission.progress}/{mission.goal}</span>
              <span className={styles.missionReward}>💎 {mission.reward.gems} · xp {mission.reward.xp}</span>
            </div>
          </li>
        ))}
      </ul>
      {allDone && !bonusClaimed && (
        <button type="button" className={styles.bonusButton} onClick={onClaimBonus}>
          reivindicar bônus · 💎 {ALL_MISSIONS_BONUS.gems} · xp {ALL_MISSIONS_BONUS.xp}
        </button>
      )}
      {bonusClaimed && <div className={styles.bonusClaimed}>bônus reivindicado ✓</div>}
    </div>
  )
}

function AchievementsPanel({ achievements, onClose }) {
  const unlocked = achievements.filter((achievement) => achievement.isUnlocked)
  const pending = achievements.filter((achievement) => !achievement.isUnlocked)
  const completed = achievements.filter((achievement) => achievement.isUnlocked)
  const renderAchievement = (achievement) => (
    <div key={achievement.id} className={`${styles.achievItem} ${achievement.isUnlocked ? styles.achievUnlocked : styles.achievLocked}`}>
      <span className={styles.achievIcon}>{achievement.isUnlocked ? achievement.icon : '🔒'}</span>
      <span className={styles.achievLabel}>{achievement.label}</span>
      <span className={styles.achievDesc}>{achievement.isUnlocked ? achievement.desc : '???'}</span>
    </div>
  )

  return (
    <div className={`${styles.panel} ${styles.achievementsPanel}`} role="dialog" aria-label="conquistas">
      <div className={styles.panelHeader}>
        <span>conquistas <small>{unlocked.length} desbloqueadas</small></span>
        <button type="button" className={styles.panelClose} onClick={onClose} aria-label="fechar conquistas">
          <CaretDown size={15} aria-hidden="true" />
        </button>
      </div>
      <div className={styles.achievColumns}>
        <section className={styles.achievColumn} aria-label="conquistas pendentes">
          <h3 className={styles.achievColumnTitle}>pendentes</h3>
          <div className={styles.achievGrid}>{pending.map(renderAchievement)}</div>
        </section>
        <section className={styles.achievColumn} aria-label="conquistas concluídas">
          <h3 className={styles.achievColumnTitle}>concluídas</h3>
          <div className={styles.achievGrid}>{completed.map(renderAchievement)}</div>
        </section>
      </div>
    </div>
  )
}

function LeaderboardPanel({ leaderboard, currentSessionGems, currentMode, onClose }) {
  const bestByMode = Object.values(GAME_MODES).map((config) => ({
    config,
    entry: leaderboard
      .filter((item) => (item.mode || 'zen') === config.id)
      .sort((a, b) => b.gems - a.gems)[0] || null,
  }))

  return (
    <div className={styles.panel} role="dialog" aria-label="placar de recordes">
      <div className={styles.panelHeader}>
        <span>placar de recordes</span>
        <button type="button" onClick={onClose} className={styles.panelClose} aria-label="fechar placar">
          <CaretDown size={15} aria-hidden="true" />
        </button>
      </div>
      {bestByMode.every(({ entry }) => !entry) ? (
        <p className={styles.lbEmpty}>nenhum recorde ainda.<br />jogue para registrar sua pontuação!</p>
      ) : (
        <ol className={styles.lbList}>
          {bestByMode.map(({ config, entry }, index) => {
            const isCurrent = entry?.gems === currentSessionGems && config.id === currentMode
            return (
              <li key={config.id} className={`${styles.lbItem} ${isCurrent ? styles.lbItemCurrent : ''}`}>
                <span className={styles.lbRank}>{index < 3 ? ['🥇', '🥈', '🥉'][index] : <span className={styles.lbRankNum}>{index + 1}</span>}</span>
                <div className={`${styles.lbInfo} ${!entry ? styles.lbInfoEmpty : ''}`}>
                  <div className={styles.lbTopRow}>
                    <span className={styles.lbMode} style={{ '--mode-color': config.color }}>{config.icon} {config.label}</span>
                    {entry ? (
                      <>
                        <span className={styles.lbGems}>{entry.gems}💎</span>
                        <span className={styles.lbMeta}>nv.{entry.level}</span>
                        {entry.maxCombo >= 2 && <span className={styles.lbMeta}>x{entry.maxCombo} combo</span>}
                        {entry.missions > 0 && <span className={styles.lbMeta}>{entry.missions}🎯</span>}
                      </>
                    ) : (
                      <span className={styles.lbMeta}>sem recorde</span>
                    )}
                  </div>
                  {entry && (
                    <div className={styles.lbBottomRow}>
                      <span className={styles.lbDate}>{entry.date}</span>
                      <span className={styles.lbDuration}>{entry.duration}</span>
                      <span className={styles.lbMatches}>{entry.matches} matches</span>
                    </div>
                  )}
                </div>
              </li>
            )
          })}
        </ol>
      )}
    </div>
  )
}

export default function GemsPage() {
  const { addGems, resetGems } = useNexo()
  const [storedLevelState, setStoredLevelState] = useStored("gems-levels-v1", EMPTY_LEVEL_STATE)
  const levelState = normalizeLevelState(storedLevelState)
  const { xpIntoLevel, xpNeeded, level, levelName, isCapped, addXP, resetXP } = useXP()
  const { missions, allDone, bonusClaimed, dispatchGameEvent: dispatchMission, claimBonus, resetDay } = useMissions()
  const { achievements, dispatchGameEvent: dispatchAchievement, resetAchievements } = useAchievements()
  const {
    mode,
    modeState,
    isOver: modeIsOver,
    selectMode,
    startMode,
    tickTime,
    useMove,
    addTimeBonus,
    recordMatch,
    endMode,
  } = useGameMode('zen')
  const {
    session,
    leaderboard,
    addSessionGems,
    addSessionMission,
    endSession,
    resetLeaderboard,
  } = useHighScore()
  const containerRef = useRef(null)
  const gameRef = useRef(null)
  const addGemsRef = useRef(addGems)
  const addXPRef = useRef(addXP)
  const missionRef = useRef(dispatchMission)
  const achievementRef = useRef(dispatchAchievement)
  const claimBonusRef = useRef(claimBonus)
  const addSessionGemsRef = useRef(addSessionGems)
  const addSessionMissionRef = useRef(addSessionMission)
  const endSessionRef = useRef(endSession)
  const levelRef = useRef(level)
  const modeRef = useRef(mode)
  const modeOverRef = useRef(null)
  const callbackRef = useRef({})
  const [panel, setPanel] = useState(null)
  const [shuffleUses, setShuffleUses] = useState(3)
  const [gameProgress, setGameProgress] = useState(0)
  const [gameReady, setGameReady] = useState(false)
  const [showModePicker, setShowModePicker] = useState(true)
  const [modeResult, setModeResult] = useState(null)
  const [showLevelPicker, setShowLevelPicker] = useState(false)
  const [activeLevelId, setActiveLevelId] = useState(null)
  const [levelStatus, setLevelStatus] = useState("playing")
  const [levelProgress, setLevelProgress] = useState(0)
  const [levelMoves, setLevelMoves] = useState(null)
  const [levelTime, setLevelTime] = useState(null)
  const activeLevelRef = useRef(null)
  const levelProgressRef = useRef(0)
  const levelStatusRef = useRef("playing")
  const levelMovesRef = useRef(null)
  const levelTimeRef = useRef(null)

  useEffect(() => { addGemsRef.current = addGems }, [addGems])
  useEffect(() => { addXPRef.current = addXP }, [addXP])
  useEffect(() => { missionRef.current = dispatchMission }, [dispatchMission])
  useEffect(() => { achievementRef.current = dispatchAchievement }, [dispatchAchievement])
  useEffect(() => { claimBonusRef.current = claimBonus }, [claimBonus])
  useEffect(() => { addSessionGemsRef.current = addSessionGems }, [addSessionGems])
  useEffect(() => { addSessionMissionRef.current = addSessionMission }, [addSessionMission])
  useEffect(() => { endSessionRef.current = endSession }, [endSession])
  useEffect(() => { levelRef.current = level }, [level])
  useEffect(() => { modeRef.current = mode }, [mode])
  useEffect(() => { activeLevelRef.current = activeLevelId ? LEVELS[activeLevelId - 1] : null }, [activeLevelId])
  useEffect(() => { levelMovesRef.current = levelMoves }, [levelMoves])
  useEffect(() => { levelTimeRef.current = levelTime }, [levelTime])

  const finishLevel = useCallback((status, stars = 0) => {
    if (!activeLevelRef.current || levelStatusRef.current !== "playing") return
    levelStatusRef.current = status; setLevelStatus(status)
    if (status !== "complete") return
    const current = activeLevelRef.current
    setStoredLevelState((previous) => { const next = normalizeLevelState(previous); const old = next.completed[current.id]; const completed = { ...next.completed, [current.id]: { stars: Math.max(stars, old?.stars || 0) } }; return { ...next, completed, unlocked: Math.max(next.unlocked, Math.min(20, current.id + 1)) } })
    addGemsRef.current(current.reward.gems); addXPRef.current(current.reward.xp)
  }, [setStoredLevelState])

  const updateLevelProgress = useCallback((type, amount = 1, combo = 0) => {
    const current = activeLevelRef.current
    if (!current || levelStatusRef.current !== "playing") return
    const objective = current.objective
    if (objective.type !== type && !(objective.type === "combo" && type === "combo")) return
    const next = objective.type === "combo" ? Math.max(levelProgressRef.current, combo) : levelProgressRef.current + amount
    levelProgressRef.current = next; setLevelProgress(next)
    if (next >= objective.target) {
      const limit = current.moves || current.time
      const remaining = current.moves ? levelMovesRef.current : levelTimeRef.current
      const ratio = limit ? remaining / limit : 1
      finishLevel("complete", ratio >= .6 ? 3 : ratio >= .25 ? 2 : 1)
    }
  }, [finishLevel])

  const finishMode = useCallback(() => {
    const result = endMode()
    modeOverRef.current?.(GAME_MODES[mode])
    window.setTimeout(() => {
      setModeResult(result)
      if (result.bonusGems > 0) addGemsRef.current(result.bonusGems)
    }, 350)
  }, [endMode, mode])

  const reward = (items) => {
    items.forEach((item) => {
      addGemsRef.current(item.gems)
      addXPRef.current(item.xp)
    })
  }

  callbackRef.current = {
    onXPEarned: (amount) => {
      const levelUps = addXPRef.current(amount)
      levelUps.forEach((levelUp) => {
        addGemsRef.current(levelUp.reward?.gems || 0)
        reward(achievementRef.current({ type: 'level', level: levelUp.level }))
      })
      return levelUps
    },
    onMatch: (event) => {
      updateLevelProgress("matches")
      updateLevelProgress("gemsRemoved", event.gemsRemoved)
      if (event.combo >= 2) updateLevelProgress("combo", 1, event.combo)
      addSessionGemsRef.current(event.gemsEarned, event)
      if (mode === 'time') addTimeBonus(event.combo)
      recordMatch(event.gemsEarned, event.combo)
      const missionRewards = missionRef.current(event)
      missionRewards.forEach(() => addSessionMissionRef.current())
      reward(missionRewards)
      const bonus = claimBonusRef.current()
      if (bonus) {
        addGemsRef.current(bonus.gems)
        addXPRef.current(bonus.xp)
        achievementRef.current({ type: 'daily_complete' })
      }
      reward(achievementRef.current(event))
    },
    onSwap: () => {
      if (activeLevelRef.current?.moves && levelStatusRef.current === 'playing') {
        const next = Math.max(0, (levelMovesRef.current ?? activeLevelRef.current.moves) - 1)
        levelMovesRef.current = next
        setLevelMoves(next)
        if (next <= 0 && activeLevelRef.current.moves) finishLevel("failed")
      }
      const { over } = useMove()
      if (over) finishMode()
    },
    onPower: (power) => {
      updateLevelProgress("powers")
      const missionRewards = missionRef.current({ type: 'power', power })
      missionRewards.forEach(() => addSessionMissionRef.current())
      reward(missionRewards)
      reward(achievementRef.current({ type: 'power', power }))
    },
    onShuffle: () => {
      updateLevelProgress("shuffles")
      const missionRewards = missionRef.current({ type: 'shuffle' })
      missionRewards.forEach(() => addSessionMissionRef.current())
      reward(missionRewards)
      achievementRef.current({ type: 'shuffle' })
    },
  }

  const shuffleBoard = () => {
    if (shuffleUses <= 0 || levelStatus !== 'playing') return
    gameRef.current?.scene.getScene('GemsScene')?.shuffleBoard()
    callbackRef.current.onShuffle()
    setShuffleUses((count) => count - 1)
  }

  useEffect(() => {
    const container = containerRef.current
    let game
    let disposed = false
    container?.replaceChildren()
    setGameProgress(0)
    setGameReady(false)
    createGame(
      container,
      (amount) => addGemsRef.current(amount),
      (amount) => callbackRef.current.onXPEarned(amount),
      {
        onMatch: (event) => callbackRef.current.onMatch(event),
        onSwap: () => callbackRef.current.onSwap(),
        onPower: (power) => callbackRef.current.onPower(power),
        onLoadProgress: (progress) => {
          if (!disposed) setGameProgress(Math.round(progress * 100))
        },
        onReady: () => {
          if (!disposed) setGameReady(true)
        },
        onModeOverReady: (showOverlay) => {
          modeOverRef.current = showOverlay
        },
      },
    ).then((createdGame) => {
      if (disposed) {
        createdGame.destroy(true)
        return
      }
      game = createdGame
      gameRef.current = createdGame
    })
    return () => {
      disposed = true
      game?.destroy(true)
      if (gameRef.current === game) gameRef.current = null
      container?.replaceChildren()
      endSessionRef.current({ level: levelRef.current, mode: modeRef.current })
    }
  }, [])

  const startLevel = useCallback((id) => {
    const level = LEVELS[id - 1]; if (!level || id > levelState.unlocked) return
    activeLevelRef.current = level; levelProgressRef.current = 0; levelStatusRef.current = 'playing'
    levelMovesRef.current = level.moves
    levelTimeRef.current = level.time
    setActiveLevelId(id); setLevelProgress(0); setLevelStatus('playing'); setLevelMoves(level.moves); setLevelTime(level.time); setShowLevelPicker(false); setModeResult(null); setShuffleUses(3)
    gameRef.current?.scene.getScene('GemsScene')?.restartBoard()
  }, [levelState.unlocked])

  useEffect(() => {
    if (!activeLevelId || levelStatus !== 'playing' || levelTime == null) return undefined
    const timerId = window.setInterval(() => setLevelTime((value) => {
      const next = Math.max(0, value - 1)
      levelTimeRef.current = next
      if (next === 0) finishLevel('failed')
      return next
    }), 1000)
    return () => window.clearInterval(timerId)
  }, [activeLevelId, finishLevel, levelStatus, levelTime])

  useEffect(() => {
    if (mode !== 'time' || modeIsOver) return undefined
    const timerId = window.setInterval(() => {
      const { over } = tickTime()
      if (over) finishMode()
    }, 1000)
    return () => window.clearInterval(timerId)
  }, [finishMode, mode, modeIsOver, tickTime])

  const doneCount = missions.filter((mission) => mission.done).length
  const unlockedCount = achievements.filter((achievement) => achievement.isUnlocked).length

  return (
    <div className={styles.wrapper}>
      <div className={styles.header}>
        <button type="button" className={styles.panelBtn} onClick={() => setShowLevelPicker(true)} aria-label="níveis">
          ★
          <span className={styles.panelBtnCount}>{levelState.unlocked}/20</span>
        </button>
        <div className={styles.xpBar} aria-label={`nível ${level}, ${levelName}`}>
          <div className={styles.xpBarHeader}>
            <span className={styles.xpLevel}>nv. {level}</span>
            <span className={styles.xpLevelName}>{levelName}</span>
            <span className={styles.xpAmount}>{isCapped ? 'máximo' : `${xpIntoLevel}/${xpNeeded} xp`}</span>
          </div>
          <div className={styles.xpBarTrack}>
            <div className={styles.xpBarFill} style={{ '--xp-pct': `${isCapped ? 100 : (xpIntoLevel / xpNeeded) * 100}%` }} />
          </div>
        </div>
      </div>
      {activeLevelId && <LevelHUD level={LEVELS[activeLevelId - 1]} progress={levelProgress} movesLeft={levelMoves} timeLeft={levelTime} />}
      <ModeHUD
        mode={mode}
        modeState={modeState}
        onChangeMode={() => setShowModePicker(true)}
      />
      <div className={styles.panelButtons}>
        <button
          type="button"
          className={`${styles.panelBtn} ${panel === 'missions' ? styles.panelBtnSelected : ''} ${allDone ? styles.panelBtnComplete : ''} ${allDone && !bonusClaimed ? styles.panelBtnAlert : ''}`}
          onClick={() => setPanel(panel === 'missions' ? null : 'missions')}
          aria-label={`missões do dia — ${doneCount} de 3 completas`}
        >
          <Target size={18} weight={doneCount > 0 ? 'fill' : 'regular'} />
          <span className={styles.panelBtnCount}>{doneCount}/3</span>
          {allDone && !bonusClaimed && <span className={styles.panelBtnDot} />}
        </button>
        <button
          type="button"
          className={`${styles.panelBtn} ${panel === 'achievements' ? styles.panelBtnSelected : ''}`}
          onClick={() => setPanel(panel === 'achievements' ? null : 'achievements')}
          aria-label={`conquistas — ${unlockedCount} desbloqueadas`}
        >
          <Trophy size={18} weight={unlockedCount > 0 ? 'fill' : 'regular'} />
          <span className={styles.panelBtnCount}>{unlockedCount}</span>
        </button>
        <button
          type="button"
          className={`${styles.panelBtn} ${panel === 'leaderboard' ? styles.panelBtnSelected : ''}`}
          onClick={() => setPanel(panel === 'leaderboard' ? null : 'leaderboard')}
          aria-label={`placar de recordes — ${leaderboard.length} entradas`}
          title="placar de recordes"
        >
          <Medal size={18} weight={leaderboard.length > 0 ? 'fill' : 'regular'} />
          <span className={styles.panelBtnCount}>{leaderboard.length}</span>
        </button>
      </div>
      {panel === 'missions' && (
        <MissionsPanel
          missions={missions}
          allDone={allDone}
          bonusClaimed={bonusClaimed}
          onClaimBonus={() => {
            const bonus = claimBonusRef.current()
            if (bonus) {
              addGemsRef.current(bonus.gems)
              addXPRef.current(bonus.xp)
              achievementRef.current({ type: 'daily_complete' })
            }
          }}
          onClose={() => setPanel(null)}
        />
      )}
      {panel === 'achievements' && <AchievementsPanel achievements={achievements} onClose={() => setPanel(null)} />}
      {panel === 'leaderboard' && (
        <LeaderboardPanel
          leaderboard={leaderboard}
          currentSessionGems={session.gems}
          currentMode={mode}
          onClose={() => setPanel(null)}
        />
      )}
      <div className={styles.gameStage}>
        <div ref={containerRef} className={styles.canvas} />
        {!gameReady && (
          <div className={styles.gameLoader} role="status" aria-live="polite">
            <span>carregando gems</span>
            <div className={styles.gameLoaderTrack} aria-hidden="true">
              <div className={styles.gameLoaderFill} style={{ width: `${gameProgress}%` }} />
            </div>
            <strong>{gameProgress}%</strong>
          </div>
        )}
        {showLevelPicker && <LevelPicker levelState={levelState} currentLevel={activeLevelId} onSelect={startLevel} onClose={() => setShowLevelPicker(false)} />}
        {activeLevelId && levelStatus !== 'playing' && !showLevelPicker && <LevelOverScreen level={LEVELS[activeLevelId - 1]} status={levelStatus} stars={levelState.completed[activeLevelId]?.stars || 1} onNext={() => startLevel(activeLevelId + 1)} onRestart={() => startLevel(activeLevelId)} onLevels={() => setShowLevelPicker(true)} />}
        {showModePicker && (
          <ModePicker
            currentMode={mode}
            onSelect={(nextMode) => {
              selectMode(nextMode)
              setModeResult(null)
              setShowModePicker(false)
              gameRef.current?.scene.getScene('GemsScene')?.restartBoard()
            }}
          />
        )}
        {modeResult && !showModePicker && (
          <ModeOverScreen
            mode={mode}
            result={modeResult}
            onPlayAgain={() => {
              setModeResult(null)
              startMode(mode)
              gameRef.current?.scene.getScene('GemsScene')?.restartBoard()
            }}
            onChangeMode={() => {
              setModeResult(null)
              setShowModePicker(true)
            }}
          />
        )}
      </div>
      <div className={styles.shuffleControl}>
        <span className={styles.shuffleUses} aria-label={`${shuffleUses} usos restantes`}>{shuffleUses}</span>
        <button type="button" className={styles.shuffle} onClick={shuffleBoard} aria-label="embaralhar gems" disabled={shuffleUses === 0}>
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
            if (window.confirm('zerar saldo, xp, missões, conquistas e recordes?')) {
              resetGems()
              resetXP()
              resetDay()
              resetAchievements()
              resetLeaderboard()
            }
          }}
          aria-label="zerar tudo"
          title="zerar tudo"
        >
          <Trash size={18} weight="bold" aria-hidden="true" />
        </button>
      </div>
      <p className={styles.hint}>combine 3 ou mais gems para ganhar 💎, xp e missões</p>
    </div>
  )
}