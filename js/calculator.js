/**
 * Smart Scientific Calculator - UI Controller & Application Logic
 * Pure Vanilla JavaScript implementation of calculator state, memory registers,
 * calculation history with replay, theme switching, keyboard shortcuts,
 * dynamic 2nd function toggling, and live preview.
 */

(function (global) {
  'use strict';

  // Calculator State
  class CalculatorController {
    constructor() {
      this.expression = '';
      this.lastResult = null;
      this.isCalculated = false;
      this.angleMode = localStorage.getItem('calc_angle_mode') || 'DEG';
      this.is2ndActive = false;
      this.memoryValue = parseFloat(localStorage.getItem('calc_memory')) || 0;
      this.history = this.loadHistory();
      this.theme = localStorage.getItem('calc_theme') || 'dark';

      // DOM Elements Cache
      this.dom = {};
    }

    init() {
      this.cacheElements();
      this.bindEvents();
      this.applyTheme(this.theme);
      this.updateAngleModeDisplay();
      this.updateMemoryDisplay();
      this.renderHistory();
      this.updateDisplay();
    }

    cacheElements() {
      this.dom = {
        calcContainer: document.getElementById('calculator'),
        exprDisplay: document.getElementById('exprDisplay'),
        resultDisplay: document.getElementById('resultDisplay'),
        livePreview: document.getElementById('livePreview'),
        degRadBadge: document.getElementById('degRadBadge'),
        memoryBadge: document.getElementById('memoryBadge'),
        secondBadge: document.getElementById('secondBadge'),
        themeSelect: document.getElementById('themeSelect'),
        historyDrawer: document.getElementById('historyDrawer'),
        historyOverlay: document.getElementById('historyOverlay'),
        historyList: document.getElementById('historyList'),
        shortcutsModal: document.getElementById('shortcutsModal'),
        shortcutsOverlay: document.getElementById('shortcutsOverlay'),
        btn2nd: document.querySelectorAll('.btn-2nd-toggle'),
        buttons: document.querySelectorAll('button[data-action]'),
      };
    }

    bindEvents() {
      // Keypad button click delegation
      const keypad = document.getElementById('keypad');
      if (keypad) {
        keypad.addEventListener('click', (e) => {
          const btn = e.target.closest('button[data-action]');
          if (!btn) return;
          this.handleButtonAction(btn);
          this.triggerButtonRipple(btn);
        });
      }

      // Angle Mode toggle click
      const angleToggleBtn = document.getElementById('angleToggle');
      if (angleToggleBtn) {
        angleToggleBtn.addEventListener('click', () => this.toggleAngleMode());
      }

      // 2nd function toggle click
      const secondBtn = document.getElementById('btn2ndToggle');
      if (secondBtn) {
        secondBtn.addEventListener('click', () => this.toggle2nd());
      }

      // History drawer buttons
      const btnOpenHistory = document.getElementById('btnOpenHistory');
      const btnCloseHistory = document.getElementById('btnCloseHistory');
      const btnClearHistory = document.getElementById('btnClearHistory');

      if (btnOpenHistory) btnOpenHistory.addEventListener('click', () => this.toggleHistory(true));
      if (btnCloseHistory) btnCloseHistory.addEventListener('click', () => this.toggleHistory(false));
      if (this.dom.historyOverlay) this.dom.historyOverlay.addEventListener('click', () => this.toggleHistory(false));
      if (btnClearHistory) btnClearHistory.addEventListener('click', () => this.clearHistory());

      // Shortcuts modal
      const btnShortcuts = document.getElementById('btnShortcuts');
      const btnCloseShortcuts = document.getElementById('btnCloseShortcuts');
      if (btnShortcuts) btnShortcuts.addEventListener('click', () => this.toggleShortcuts(true));
      if (btnCloseShortcuts) btnCloseShortcuts.addEventListener('click', () => this.toggleShortcuts(false));
      if (this.dom.shortcutsOverlay) this.dom.shortcutsOverlay.addEventListener('click', () => this.toggleShortcuts(false));

      // Theme selector change
      if (this.dom.themeSelect) {
        this.dom.themeSelect.value = this.theme;
        this.dom.themeSelect.addEventListener('change', (e) => {
          this.setTheme(e.target.value);
        });
      }

      // Keyboard event listener
      window.addEventListener('keydown', (e) => this.handleKeyboard(e));
    }

    handleButtonAction(btn) {
      const action = btn.dataset.action;
      const value = btn.dataset.value;

      switch (action) {
        case 'digit':
          this.appendDigit(value);
          break;
        case 'operator':
          this.appendOperator(value);
          break;
        case 'function':
          this.appendFunction(value);
          break;
        case 'constant':
          this.appendConstant(value);
          break;
        case 'paren':
          this.appendParen(value);
          break;
        case 'equals':
          this.calculate();
          break;
        case 'clear':
          this.clearAll();
          break;
        case 'delete':
          this.deleteLast();
          break;
        case 'toggle-sign':
          this.toggleSign();
          break;
        case 'memory-clear':
          this.memoryClear();
          break;
        case 'memory-recall':
          this.memoryRecall();
          break;
        case 'memory-add':
          this.memoryAdd();
          break;
        case 'memory-sub':
          this.memorySubtract();
          break;
        case 'memory-store':
          this.memoryStore();
          break;
        case 'toggle-angle':
          this.toggleAngleMode();
          break;
        case 'toggle-2nd':
          this.toggle2nd();
          break;
        default:
          break;
      }
    }

    // --- Input Management ---

    appendDigit(digit) {
      if (this.isCalculated) {
        this.expression = '';
        this.isCalculated = false;
      }

      // Check decimal point rules
      if (digit === '.') {
        // Prevent multiple dots in current number segment
        const segments = this.expression.split(/[\+\−\-\×\*\÷\/\^\(\)]/);
        const lastSegment = segments[segments.length - 1];
        if (lastSegment.includes('.')) {
          return;
        }
        if (!lastSegment || lastSegment === '') {
          this.expression += '0.';
          this.updateDisplay();
          return;
        }
      }

      this.expression += digit;
      this.updateDisplay();
    }

    appendOperator(op) {
      if (this.isCalculated) {
        // Continue calculation with previous result
        if (this.lastResult !== null && !isNaN(this.lastResult)) {
          this.expression = String(this.lastResult);
        }
        this.isCalculated = false;
      }

      if (!this.expression && op !== '-') {
        if (this.lastResult !== null && !isNaN(this.lastResult)) {
          this.expression = String(this.lastResult);
        } else {
          return;
        }
      }

      // Replace trailing binary operator if user clicks another one
      const trailingOpMatch = this.expression.match(/[\+\−\-\×\*\÷\/\^]$/);
      if (trailingOpMatch && op !== '-') {
        this.expression = this.expression.slice(0, -1) + op;
        this.updateDisplay();
        return;
      }

      this.expression += op;
      this.updateDisplay();
    }

    appendFunction(fnName) {
      if (this.isCalculated) {
        this.expression = '';
        this.isCalculated = false;
      }

      // Depending on 2nd function state
      let activeFn = fnName;
      if (this.is2ndActive) {
        const secondaryMap = {
          sin: 'asin',
          cos: 'acos',
          tan: 'atan',
          ln: 'exp',
          log: 'pow10',
          sqrt: 'cbrt',
          pow2: 'pow3',
        };
        if (secondaryMap[fnName]) {
          activeFn = secondaryMap[fnName];
        }
      }

      // Postfix or transformation functions
      if (activeFn === 'pow2') {
        this.expression += '^2';
      } else if (activeFn === 'pow3') {
        this.expression += '^3';
      } else if (activeFn === 'pow10') {
        this.expression += '10^(';
      } else if (activeFn === 'exp') {
        this.expression += 'exp(';
      } else if (activeFn === 'inv') {
        // 1/x
        if (this.expression) {
          this.expression = `1/(${this.expression})`;
        } else {
          this.expression = '1/(';
        }
      } else if (activeFn === 'factorial') {
        this.expression += '!';
      } else if (activeFn === 'percent') {
        this.expression += '%';
      } else {
        this.expression += `${activeFn}(`;
      }

      this.updateDisplay();
    }

    appendConstant(constant) {
      if (this.isCalculated) {
        this.expression = '';
        this.isCalculated = false;
      }
      this.expression += constant;
      this.updateDisplay();
    }

    appendParen(paren) {
      if (this.isCalculated) {
        this.expression = '';
        this.isCalculated = false;
      }
      this.expression += paren;
      this.updateDisplay();
    }

    toggleSign() {
      if (this.isCalculated && this.lastResult !== null) {
        this.expression = String(-this.lastResult);
        this.isCalculated = false;
        this.updateDisplay();
        return;
      }

      if (!this.expression) {
        this.expression = '-';
        this.updateDisplay();
        return;
      }

      // Wrap or negate the last number segment
      const lastNumMatch = this.expression.match(/(\(?-?\d+\.?\d*\)?)$/);
      if (lastNumMatch) {
        const target = lastNumMatch[0];
        let replacement;
        if (target.startsWith('(-') && target.endsWith(')')) {
          replacement = target.slice(2, -1);
        } else if (target.startsWith('-')) {
          replacement = target.slice(1);
        } else {
          replacement = `(-${target})`;
        }
        this.expression = this.expression.slice(0, -target.length) + replacement;
      } else {
        this.expression += '-';
      }
      this.updateDisplay();
    }

    clearAll() {
      this.expression = '';
      this.lastResult = null;
      this.isCalculated = false;
      if (this.dom.resultDisplay) {
        this.dom.resultDisplay.classList.remove('error');
        this.dom.resultDisplay.textContent = '0';
      }
      if (this.dom.exprDisplay) {
        this.dom.exprDisplay.textContent = '';
      }
      if (this.dom.livePreview) {
        this.dom.livePreview.textContent = '';
      }
    }

    deleteLast() {
      if (this.isCalculated) {
        this.clearAll();
        return;
      }

      if (!this.expression) return;

      // Handle function words (e.g. "sin(", "sqrt(")
      const fnMatches = ['asin(', 'acos(', 'atan(', 'sinh(', 'cosh(', 'tanh(', 'cbrt(', 'sqrt(', 'sin(', 'cos(', 'tan(', 'log(', 'ln(', 'exp(', 'abs('];
      for (const fn of fnMatches) {
        if (this.expression.endsWith(fn)) {
          this.expression = this.expression.slice(0, -fn.length);
          this.updateDisplay();
          return;
        }
      }

      this.expression = this.expression.slice(0, -1);
      this.updateDisplay();
    }

    // --- Calculation Execution ---

    calculate() {
      if (!this.expression || !this.expression.trim()) return;

      const rawExpr = this.expression;
      try {
        const resultVal = MathEngine.evaluate(rawExpr, { angleMode: this.angleMode });
        const formatted = MathEngine.formatNumber(resultVal);

        // Update displays
        if (this.dom.exprDisplay) {
          this.dom.exprDisplay.textContent = rawExpr + ' =';
        }
        if (this.dom.resultDisplay) {
          this.dom.resultDisplay.classList.remove('error');
          this.dom.resultDisplay.textContent = formatted;
        }
        if (this.dom.livePreview) {
          this.dom.livePreview.textContent = '';
        }

        this.lastResult = resultVal;
        this.isCalculated = true;

        // Save into calculation history
        this.addHistoryRecord(rawExpr, formatted);
      } catch (err) {
        if (this.dom.resultDisplay) {
          this.dom.resultDisplay.classList.add('error');
          this.dom.resultDisplay.textContent = err.message || 'Syntax Error';
        }
      }
    }

    updateDisplay() {
      if (this.dom.resultDisplay) {
        this.dom.resultDisplay.classList.remove('error');
        this.dom.resultDisplay.textContent = this.expression || '0';
      }
      if (this.dom.exprDisplay && !this.isCalculated) {
        this.dom.exprDisplay.textContent = '';
      }

      this.updateLivePreview();
    }

    updateLivePreview() {
      if (!this.dom.livePreview) return;

      if (!this.expression || this.isCalculated || this.expression.length < 2) {
        this.dom.livePreview.textContent = '';
        return;
      }

      try {
        const preview = MathEngine.evaluate(this.expression, { angleMode: this.angleMode });
        if (typeof preview === 'number' && !isNaN(preview) && isFinite(preview)) {
          const formatted = MathEngine.formatNumber(preview);
          this.dom.livePreview.textContent = '= ' + formatted;
          return;
        }
      } catch (e) {
        // Silent catch during preview typing
      }

      this.dom.livePreview.textContent = '';
    }

    // --- Angle Mode & 2nd Function ---

    toggleAngleMode() {
      this.angleMode = this.angleMode === 'DEG' ? 'RAD' : 'DEG';
      localStorage.setItem('calc_angle_mode', this.angleMode);
      this.updateAngleModeDisplay();
      this.updateLivePreview();
    }

    updateAngleModeDisplay() {
      if (this.dom.degRadBadge) {
        this.dom.degRadBadge.textContent = this.angleMode;
      }
      const angleToggleBtn = document.getElementById('angleToggle');
      if (angleToggleBtn) {
        angleToggleBtn.textContent = this.angleMode;
      }
    }

    toggle2nd() {
      this.is2ndActive = !this.is2ndActive;
      if (this.dom.secondBadge) {
        this.dom.secondBadge.style.display = this.is2ndActive ? 'inline-block' : 'none';
      }
      const btn = document.getElementById('btn2ndToggle');
      if (btn) {
        btn.classList.toggle('active', this.is2ndActive);
      }

      // Update keypad labels for secondary functions
      const labelMap = {
        sin: this.is2ndActive ? 'sin⁻¹' : 'sin',
        cos: this.is2ndActive ? 'cos⁻¹' : 'cos',
        tan: this.is2ndActive ? 'tan⁻¹' : 'tan',
        ln: this.is2ndActive ? 'eˣ' : 'ln',
        log: this.is2ndActive ? '10ˣ' : 'log',
        sqrt: this.is2ndActive ? '∛x' : '√x',
        pow2: this.is2ndActive ? 'x³' : 'x²',
      };

      Object.entries(labelMap).forEach(([fnKey, label]) => {
        const element = document.querySelector(`[data-function-key="${fnKey}"]`);
        if (element) {
          element.innerHTML = label;
        }
      });
    }

    // --- Memory Operations ---

    memoryClear() {
      this.memoryValue = 0;
      localStorage.removeItem('calc_memory');
      this.updateMemoryDisplay();
      this.flashStatus('Memory Cleared (MC)');
    }

    memoryRecall() {
      if (this.memoryValue === 0) return;
      if (this.isCalculated) {
        this.expression = '';
        this.isCalculated = false;
      }
      this.expression += String(this.memoryValue);
      this.updateDisplay();
      this.flashStatus(`Recalled M: ${this.memoryValue}`);
    }

    memoryAdd() {
      const currentVal = this.getCurrentOrCalculatedValue();
      if (currentVal !== null) {
        this.memoryValue += currentVal;
        localStorage.setItem('calc_memory', this.memoryValue);
        this.updateMemoryDisplay();
        this.flashStatus(`M+ (${this.memoryValue})`);
      }
    }

    memorySubtract() {
      const currentVal = this.getCurrentOrCalculatedValue();
      if (currentVal !== null) {
        this.memoryValue -= currentVal;
        localStorage.setItem('calc_memory', this.memoryValue);
        this.updateMemoryDisplay();
        this.flashStatus(`M- (${this.memoryValue})`);
      }
    }

    memoryStore() {
      const currentVal = this.getCurrentOrCalculatedValue();
      if (currentVal !== null) {
        this.memoryValue = currentVal;
        localStorage.setItem('calc_memory', this.memoryValue);
        this.updateMemoryDisplay();
        this.flashStatus(`Stored M: ${this.memoryValue}`);
      }
    }

    getCurrentOrCalculatedValue() {
      if (this.isCalculated && this.lastResult !== null) {
        return this.lastResult;
      }
      if (this.expression) {
        try {
          return MathEngine.evaluate(this.expression, { angleMode: this.angleMode });
        } catch (e) {
          return null;
        }
      }
      return null;
    }

    updateMemoryDisplay() {
      if (this.dom.memoryBadge) {
        if (this.memoryValue !== 0) {
          this.dom.memoryBadge.style.display = 'inline-block';
          this.dom.memoryBadge.title = `Current Memory: ${this.memoryValue}`;
        } else {
          this.dom.memoryBadge.style.display = 'none';
        }
      }
    }

    flashStatus(msg) {
      if (this.dom.livePreview) {
        const orig = this.dom.livePreview.textContent;
        this.dom.livePreview.textContent = msg;
        setTimeout(() => {
          if (this.dom.livePreview.textContent === msg) {
            this.dom.livePreview.textContent = orig;
          }
        }, 1200);
      }
    }

    // --- History Management ---

    loadHistory() {
      try {
        const stored = localStorage.getItem('calc_history');
        return stored ? JSON.parse(stored) : [];
      } catch (e) {
        return [];
      }
    }

    saveHistory() {
      try {
        localStorage.setItem('calc_history', JSON.stringify(this.history));
      } catch (e) {
        // LocalStorage quota handling
      }
    }

    addHistoryRecord(expression, result) {
      const record = {
        id: Date.now().toString(36) + Math.random().toString(36).substr(2, 4),
        expression,
        result,
        angleMode: this.angleMode,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };

      this.history.unshift(record);
      if (this.history.length > 50) {
        this.history.pop();
      }
      this.saveHistory();
      this.renderHistory();
    }

    renderHistory() {
      if (!this.dom.historyList) return;

      if (this.history.length === 0) {
        this.dom.historyList.innerHTML = `
          <div class="history-empty">
            <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
              <circle cx="12" cy="12" r="10"></circle>
              <polyline points="12 6 12 12 16 14"></polyline>
            </svg>
            <p>No calculations yet.</p>
            <span>Your computation history will appear here.</span>
          </div>
        `;
        return;
      }

      this.dom.historyList.innerHTML = this.history
        .map(
          (item) => `
          <div class="history-item" data-id="${item.id}">
            <div class="history-meta">
              <span class="history-time">${item.timestamp}</span>
              <span class="history-mode">${item.angleMode}</span>
            </div>
            <div class="history-expr" title="Click to reload expression" data-action="load-expr" data-val="${item.expression}">
              ${item.expression} =
            </div>
            <div class="history-result" title="Click to insert result" data-action="insert-res" data-val="${item.result}">
              ${item.result}
            </div>
          </div>
        `
        )
        .join('');

      // Bind replay clicks
      this.dom.historyList.querySelectorAll('[data-action="load-expr"]').forEach((el) => {
        el.addEventListener('click', (e) => {
          this.expression = e.currentTarget.dataset.val;
          this.isCalculated = false;
          this.updateDisplay();
          this.toggleHistory(false);
        });
      });

      this.dom.historyList.querySelectorAll('[data-action="insert-res"]').forEach((el) => {
        el.addEventListener('click', (e) => {
          if (this.isCalculated) {
            this.expression = '';
            this.isCalculated = false;
          }
          this.expression += e.currentTarget.dataset.val;
          this.updateDisplay();
          this.toggleHistory(false);
        });
      });
    }

    clearHistory() {
      this.history = [];
      localStorage.removeItem('calc_history');
      this.renderHistory();
    }

    toggleHistory(open) {
      if (!this.dom.historyDrawer) return;
      if (open) {
        this.dom.historyDrawer.classList.add('open');
        if (this.dom.historyOverlay) this.dom.historyOverlay.classList.add('visible');
      } else {
        this.dom.historyDrawer.classList.remove('open');
        if (this.dom.historyOverlay) this.dom.historyOverlay.classList.remove('visible');
      }
    }

    toggleShortcuts(open) {
      if (!this.dom.shortcutsModal) return;
      if (open) {
        this.dom.shortcutsModal.classList.add('visible');
        if (this.dom.shortcutsOverlay) this.dom.shortcutsOverlay.classList.add('visible');
      } else {
        this.dom.shortcutsModal.classList.remove('visible');
        if (this.dom.shortcutsOverlay) this.dom.shortcutsOverlay.classList.remove('visible');
      }
    }

    // --- Theme Controller ---

    setTheme(themeName) {
      this.theme = themeName;
      localStorage.setItem('calc_theme', themeName);
      this.applyTheme(themeName);
    }

    applyTheme(themeName) {
      document.documentElement.setAttribute('data-theme', themeName);
      if (this.dom.themeSelect) {
        this.dom.themeSelect.value = themeName;
      }
    }

    // --- Keyboard Shortcuts & Visual Feedback ---

    handleKeyboard(e) {
      // Don't intercept if focus is inside a form control or modal
      if (e.target.tagName === 'SELECT' || e.target.tagName === 'INPUT') {
        return;
      }

      const key = e.key;

      // Modal / Drawer toggle shortcuts
      if (key === '?' || (e.shiftKey && key === '/')) {
        e.preventDefault();
        const isOpen = this.dom.shortcutsModal && this.dom.shortcutsModal.classList.contains('visible');
        this.toggleShortcuts(!isOpen);
        return;
      }

      if (key === 'Escape') {
        e.preventDefault();
        // If modal or history is open, close them
        if (this.dom.shortcutsModal && this.dom.shortcutsModal.classList.contains('visible')) {
          this.toggleShortcuts(false);
          return;
        }
        if (this.dom.historyDrawer && this.dom.historyDrawer.classList.contains('open')) {
          this.toggleHistory(false);
          return;
        }
        this.clearAll();
        this.highlightButton('action', 'clear');
        return;
      }

      if (key === 'h' || key === 'H') {
        e.preventDefault();
        const isOpen = this.dom.historyDrawer && this.dom.historyDrawer.classList.contains('open');
        this.toggleHistory(!isOpen);
        return;
      }

      if (key === 'd' || key === 'D') {
        e.preventDefault();
        this.toggleAngleMode();
        return;
      }

      // Digits & basic operators
      if (/\d/.test(key)) {
        e.preventDefault();
        this.appendDigit(key);
        this.highlightButton('value', key);
        return;
      }

      if (key === '.') {
        e.preventDefault();
        this.appendDigit('.');
        this.highlightButton('value', '.');
        return;
      }

      if (['+', '-', '*', '/'].includes(key)) {
        e.preventDefault();
        this.appendOperator(key);
        this.highlightButton('value', key);
        return;
      }

      if (key === '^') {
        e.preventDefault();
        this.appendOperator('^');
        this.highlightButton('value', '^');
        return;
      }

      if (key === '%') {
        e.preventDefault();
        this.appendFunction('percent');
        this.highlightButton('value', 'percent');
        return;
      }

      if (key === '!') {
        e.preventDefault();
        this.appendFunction('factorial');
        this.highlightButton('value', 'factorial');
        return;
      }

      if (key === '(' || key === ')') {
        e.preventDefault();
        this.appendParen(key);
        this.highlightButton('value', key);
        return;
      }

      if (key === 'Enter' || key === '=') {
        e.preventDefault();
        this.calculate();
        this.highlightButton('action', 'equals');
        return;
      }

      if (key === 'Backspace') {
        e.preventDefault();
        this.deleteLast();
        this.highlightButton('action', 'delete');
        return;
      }

      // Scientific shortcuts
      const lowerKey = key.toLowerCase();
      if (lowerKey === 's') {
        e.preventDefault();
        this.appendFunction('sin');
        this.highlightButton('value', 'sin');
      } else if (lowerKey === 'c') {
        e.preventDefault();
        this.appendFunction('cos');
        this.highlightButton('value', 'cos');
      } else if (lowerKey === 't') {
        e.preventDefault();
        this.appendFunction('tan');
        this.highlightButton('value', 'tan');
      } else if (lowerKey === 'l') {
        e.preventDefault();
        this.appendFunction('log');
        this.highlightButton('value', 'log');
      } else if (lowerKey === 'n') {
        e.preventDefault();
        this.appendFunction('ln');
        this.highlightButton('value', 'ln');
      } else if (lowerKey === 'r') {
        e.preventDefault();
        this.appendFunction('sqrt');
        this.highlightButton('value', 'sqrt');
      } else if (lowerKey === 'p') {
        e.preventDefault();
        this.appendConstant('π');
        this.highlightButton('value', 'π');
      } else if (lowerKey === 'e') {
        e.preventDefault();
        this.appendConstant('e');
        this.highlightButton('value', 'e');
      }
    }

    highlightButton(attr, val) {
      const btn = document.querySelector(`button[data-${attr}="${val}"]`);
      if (btn) {
        btn.classList.add('keyboard-active');
        setTimeout(() => btn.classList.remove('keyboard-active'), 150);
      }
    }

    triggerButtonRipple(btn) {
      btn.classList.remove('btn-pressed');
      void btn.offsetWidth; // Reflow
      btn.classList.add('btn-pressed');
      setTimeout(() => btn.classList.remove('btn-pressed'), 180);
    }
  }

  // Initialize on DOMContentLoaded
  document.addEventListener('DOMContentLoaded', () => {
    global.calculator = new CalculatorController();
    global.calculator.init();
  });
})(typeof window !== 'undefined' ? window : globalThis);
