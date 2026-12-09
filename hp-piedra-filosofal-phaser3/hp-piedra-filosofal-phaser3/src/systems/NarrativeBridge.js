import { Story } from 'inkjs';
import { STORIES } from '../narrative/stories.js';
import { saveManager } from '../core/SaveManager.js';

/**
 * Puente narrativo dual:
 * - Soporta archivos Ink compilados a JSON (via `inkjs` Story) para guiones extensos.
 * - Soporta nodos estructurados JS (`stories.js`) listos para editar sin pasos de compilación.
 * Permite ejecutar efectos en escena desde el guion (desbloquear hechizos, dar objetos, cambiar de sala).
 */
export class NarrativeBridge {
  constructor() {
    this.inkStory = null;
    this.activeScript = null;
    this.cursor = 0;
  }

  loadCompiledInk(inkJson) {
    this.inkStory = new Story(inkJson);
  }

  startNode(nodeId) {
    const node = STORIES[nodeId];
    if (!node) return null;
    this.activeScript = typeof node === 'function' ? node(saveManager) : node;
    this.cursor = 0;
    return this.currentStep();
  }

  currentStep() {
    if (!this.activeScript || this.cursor >= this.activeScript.length) {
      return null;
    }
    return this.activeScript[this.cursor];
  }

  advance(choiceIndex = null) {
    if (!this.activeScript) return { done: true, actions: [] };
    const step = this.activeScript[this.cursor];
    const actions = [];

    if (step?.choices && choiceIndex !== null) {
      const chosen = step.choices[choiceIndex];
      if (chosen?.actions) actions.push(...chosen.actions);
      if (chosen?.gotoNode) {
        this.startNode(chosen.gotoNode);
        return { done: false, step: this.currentStep(), actions };
      }
    }

    if (step?.actions) actions.push(...step.actions);
    this.cursor += 1;
    const next = this.currentStep();
    if (!next) {
      this.activeScript = null;
      return { done: true, actions };
    }
    return { done: false, step: next, actions };
  }
}

export const narrativeBridge = new NarrativeBridge();
