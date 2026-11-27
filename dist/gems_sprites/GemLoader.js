/**
 * GemLoader.js
 * Carrega todos os sprites de gems SVG no Phaser 3
 *
 * Uso:
 *   import GemLoader from './GemLoader';
 *
 *   // em preload():
 *   GemLoader.preload(this, './assets/gems/svg/');
 *
 *   // em create():
 *   const gem = GemLoader.create(this, 'red', 'idle', x, y);
 *   GemLoader.setState(gem, 'selected');
 */

const GEM_IDS = ['red', 'orange', 'yellow', 'green', 'blue', 'purple', 'pink'];
const STATES  = ['idle', 'selected', 'special'];

const GemLoader = {

  /**
   * Chame em preload() da sua Scene.
   * @param {Phaser.Scene} scene
   * @param {string} basePath — caminho para a pasta svg/, ex: 'assets/gems/svg/'
   */
  preload(scene, basePath = 'assets/gems/svg/') {
    GEM_IDS.forEach(id => {
      STATES.forEach(state => {
        const key = `gem_${id}_${state}`;
        scene.load.svg(key, `${basePath}${key}.svg`, { width: 64, height: 64 });
      });
      // partículas de explosão
      scene.load.svg(`spark_${id}`, `${basePath}spark_${id}.svg`, { width: 32, height: 32 });
    });
  },

  /**
   * Cria um GameObject de gem na cena.
   * @param {Phaser.Scene} scene
   * @param {string} gemId   — 'red' | 'orange' | 'yellow' | 'green' | 'blue' | 'purple' | 'pink'
   * @param {string} state   — 'idle' | 'selected' | 'special'
   * @param {number} x
   * @param {number} y
   * @returns {Phaser.GameObjects.Image}
   */
  create(scene, gemId, state = 'idle', x = 0, y = 0) {
    const key = `gem_${gemId}_${state}`;
    const gem = scene.add.image(x, y, key);
    gem.setData('gemId', gemId);
    gem.setData('state', state);
    gem.setInteractive();
    return gem;
  },

  /**
   * Troca o estado visual de uma gem (idle ↔ selected ↔ special).
   * @param {Phaser.GameObjects.Image} gemObj
   * @param {string} newState
   */
  setState(gemObj, newState) {
    const id = gemObj.getData('gemId');
    gemObj.setTexture(`gem_${id}_${newState}`);
    gemObj.setData('state', newState);
  },

  /**
   * Animação de seleção — pulso de escala.
   * @param {Phaser.Scene} scene
   * @param {Phaser.GameObjects.Image} gemObj
   */
  animateSelect(scene, gemObj) {
    GemLoader.setState(gemObj, 'selected');
    scene.tweens.add({
      targets: gemObj,
      scaleX: 1.12,
      scaleY: 1.12,
      duration: 180,
      yoyo: true,
      ease: 'Back.Out',
    });
  },

  /**
   * Animação de match — pop e desaparece.
   * @param {Phaser.Scene} scene
   * @param {Phaser.GameObjects.Image} gemObj
   * @param {Function} onComplete
   */
  animateMatch(scene, gemObj, onComplete) {
    // emite partículas antes de destruir
    GemLoader.emitSparks(scene, gemObj);

    scene.tweens.add({
      targets: gemObj,
      scaleX: 1.3,
      scaleY: 1.3,
      alpha: 0,
      duration: 220,
      ease: 'Back.In',
      onComplete: () => {
        gemObj.destroy();
        if (onComplete) onComplete();
      },
    });
  },

  /**
   * Emite partículas de brilho quando uma gem é removida.
   * @param {Phaser.Scene} scene
   * @param {Phaser.GameObjects.Image} gemObj
   */
  emitSparks(scene, gemObj) {
    const id  = gemObj.getData('gemId');
    const key = `spark_${id}`;
    const x   = gemObj.x;
    const y   = gemObj.y;

    // cria 6 partículas manualmente (compatível com Phaser 3.50+)
    for (let i = 0; i < 6; i++) {
      const angle  = (i / 6) * Math.PI * 2;
      const dist   = Phaser.Math.Between(28, 52);
      const spark  = scene.add.image(x, y, key).setScale(.5).setAlpha(1);
      scene.tweens.add({
        targets: spark,
        x: x + Math.cos(angle) * dist,
        y: y + Math.sin(angle) * dist,
        scaleX: 0,
        scaleY: 0,
        alpha: 0,
        duration: Phaser.Math.Between(280, 420),
        ease: 'Cubic.Out',
        onComplete: () => spark.destroy(),
      });
    }
  },

  /**
   * Animação de dica — bounce vertical.
   * @param {Phaser.Scene} scene
   * @param {Phaser.GameObjects.Image} gemObj
   * @returns {Phaser.Tweens.Tween} — guarde para parar com tween.stop()
   */
  animateHint(scene, gemObj) {
    return scene.tweens.add({
      targets: gemObj,
      y: gemObj.y - 6,
      duration: 400,
      yoyo: true,
      repeat: 3,
      ease: 'Sine.InOut',
    });
  },

  /**
   * Animação de queda — gems caindo para preencher espaços.
   * @param {Phaser.Scene} scene
   * @param {Phaser.GameObjects.Image} gemObj
   * @param {number} targetY
   * @param {Function} onComplete
   */
  animateFall(scene, gemObj, targetY, onComplete) {
    scene.tweens.add({
      targets: gemObj,
      y: targetY,
      duration: 220,
      ease: 'Bounce.Out',
      onComplete,
    });
  },

  /** Lista de IDs disponíveis */
  GEM_IDS,
  STATES,
};

export default GemLoader;
