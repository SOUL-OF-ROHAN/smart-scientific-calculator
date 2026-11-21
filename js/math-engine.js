/**
 * Smart Scientific Calculator - Mathematical Engine
 * Pure Vanilla JavaScript implementation of a robust tokenizer,
 * Dijkstra's Shunting-Yard infix-to-RPN parser, and RPN stack evaluator.
 *
 * STRICT SECURITY: Zero eval(), zero new Function().
 * Handles operator precedence, right-associative powers, unary minus/plus,
 * implicit multiplication, trigonometric degree/radian modes, logarithms,
 * percentages, factorials, floating-point precision normalization,
 * and comprehensive mathematical error boundaries.
 */

(function (global) {
  'use strict';

  // Constants
  const CONSTANTS = {
    pi: Math.PI,
    π: Math.PI,
    PI: Math.PI,
    e: Math.E,
    E: Math.E,
  };

  // Supported unary/binary operators with precedence and associativity
  // Precedence levels:
  // 1: +, - (binary)
  // 2: *, /, % (modulo)
  // 3: unary -, unary +
  // 4: ^ (exponentiation, right-associative)
  // 5: !, % (postfix)
  const OPERATORS = {
    '+': { precedence: 1, associativity: 'LEFT', arity: 2 },
    '-': { precedence: 1, associativity: 'LEFT', arity: 2 },
    '*': { precedence: 2, associativity: 'LEFT', arity: 2 },
    '/': { precedence: 2, associativity: 'LEFT', arity: 2 },
    'mod': { precedence: 2, associativity: 'LEFT', arity: 2 },
    '^': { precedence: 4, associativity: 'RIGHT', arity: 2 },
    'u-': { precedence: 3, associativity: 'RIGHT', arity: 1 }, // Unary minus
    'u+': { precedence: 3, associativity: 'RIGHT', arity: 1 }, // Unary plus
    '!': { precedence: 5, associativity: 'LEFT', arity: 1, postfix: true },
    '%': { precedence: 5, associativity: 'LEFT', arity: 1, postfix: true },
  };

  // Supported built-in functions
  const FUNCTION_NAMES = new Set([
    'sin', 'cos', 'tan',
    'asin', 'acos', 'atan',
    'sinh', 'cosh', 'tanh',
    'asinh', 'acosh', 'atanh',
    'log', 'log10', 'ln',
    'sqrt', 'cbrt',
    'abs', 'exp', 'floor', 'ceil', 'round',
    'fact', 'pow', 'root'
  ]);

  /**
   * Helper: Degree/Radian unit conversions & trig normalization
   */
  const EPSILON = 1e-12;

  function degToRad(deg) {
    return deg * (Math.PI / 180);
  }

  function radToDeg(rad) {
    return rad * (180 / Math.PI);
  }

  function normalizeZero(val) {
    return Math.abs(val) < EPSILON ? 0 : val;
  }

  /**
   * Safe Factorial computation
   */
  function factorial(n) {
    if (n < 0 || !Number.isInteger(n)) {
      throw new Error('Factorial requires a non-negative integer');
    }
    if (n > 170) {
      throw new Error('Overflow: Factorial result exceeds maximum finite number');
    }
    let res = 1;
    for (let i = 2; i <= n; i++) {
      res *= i;
    }
    return res;
  }

  /**
   * Safe trigonometric functions with exact angle handling in DEG mode
   */
  function computeSin(val, isDeg) {
    if (isDeg) {
      // Normalize angle to [0, 360)
      let mod = ((val % 360) + 360) % 360;
      if (Math.abs(mod) < EPSILON || Math.abs(mod - 180) < EPSILON || Math.abs(mod - 360) < EPSILON) return 0;
      if (Math.abs(mod - 90) < EPSILON) return 1;
      if (Math.abs(mod - 270) < EPSILON) return -1;
      return normalizeZero(Math.sin(degToRad(val)));
    }
    return normalizeZero(Math.sin(val));
  }

  function computeCos(val, isDeg) {
    if (isDeg) {
      let mod = ((val % 360) + 360) % 360;
      if (Math.abs(mod - 90) < EPSILON || Math.abs(mod - 270) < EPSILON) return 0;
      if (Math.abs(mod) < EPSILON || Math.abs(mod - 360) < EPSILON) return 1;
      if (Math.abs(mod - 180) < EPSILON) return -1;
      return normalizeZero(Math.cos(degToRad(val)));
    }
    return normalizeZero(Math.cos(val));
  }

  function computeTan(val, isDeg) {
    if (isDeg) {
      let mod = ((val % 180) + 180) % 180;
      if (Math.abs(mod - 90) < EPSILON) {
        throw new Error('Math Error: tan is undefined at 90° + k·180°');
      }
      if (Math.abs(mod) < EPSILON || Math.abs(mod - 180) < EPSILON) return 0;
      if (Math.abs(mod - 45) < EPSILON) return 1;
      if (Math.abs(mod - 135) < EPSILON) return -1;
      return normalizeZero(Math.tan(degToRad(val)));
    }
    const cosVal = Math.cos(val);
    if (Math.abs(cosVal) < EPSILON) {
      throw new Error('Math Error: tan is undefined (division by zero cos)');
    }
    return normalizeZero(Math.tan(val));
  }

  function computeAsin(val, isDeg) {
    if (val < -1 - EPSILON || val > 1 + EPSILON) {
      throw new Error('Math Error: Domain for asin is [-1, 1]');
    }
    // Clamp minor float inaccuracies
    const clamped = Math.max(-1, Math.min(1, val));
    const rad = Math.asin(clamped);
    return isDeg ? radToDeg(rad) : rad;
  }

  function computeAcos(val, isDeg) {
    if (val < -1 - EPSILON || val > 1 + EPSILON) {
      throw new Error('Math Error: Domain for acos is [-1, 1]');
    }
    const clamped = Math.max(-1, Math.min(1, val));
    const rad = Math.acos(clamped);
    return isDeg ? radToDeg(rad) : rad;
  }

  function computeAtan(val, isDeg) {
    const rad = Math.atan(val);
    return isDeg ? radToDeg(rad) : rad;
  }

  /**
   * Tokenizer
   * Converts raw expression string into an array of typed tokens.
   */
  function tokenize(expression) {
    if (typeof expression !== 'string') {
      throw new Error('Expression must be a string');
    }

    const cleanExpr = expression
      .replace(/×/g, '*')
      .replace(/÷/g, '/')
      .replace(/−/g, '-')
      .replace(/√/g, 'sqrt')
      .replace(/∛/g, 'cbrt')
      .replace(/π/g, 'pi');

    const tokens = [];
    let i = 0;
    const len = cleanExpr.length;

    while (i < len) {
      const char = cleanExpr[i];

      // Skip whitespace
      if (/\s/.test(char)) {
        i++;
        continue;
      }

      // Numbers (including decimals and scientific notation like 1e-5 or 2.5e3)
      if (/\d/.test(char) || (char === '.' && i + 1 < len && /\d/.test(cleanExpr[i + 1]))) {
        let numStr = '';
        let hasDot = false;
        let hasExp = false;

        while (i < len) {
          const c = cleanExpr[i];
          if (/\d/.test(c)) {
            numStr += c;
            i++;
          } else if (c === '.') {
            if (hasDot || hasExp) {
              throw new Error(`Invalid number format: multiple decimal points`);
            }
            hasDot = true;
            numStr += c;
            i++;
          } else if (c === 'e' || c === 'E') {
            if (hasExp) {
              throw new Error(`Invalid number format: multiple exponents`);
            }
            hasExp = true;
            numStr += c;
            i++;
            if (i < len && (cleanExpr[i] === '+' || cleanExpr[i] === '-')) {
              numStr += cleanExpr[i];
              i++;
            }
          } else {
            break;
          }
        }

        const parsed = Number(numStr);
        if (isNaN(parsed)) {
          throw new Error(`Invalid number format: "${numStr}"`);
        }
        tokens.push({ type: 'NUMBER', value: parsed, raw: numStr });
        continue;
      }

      // Identifiers (functions or constants)
      if (/[a-zA-Z_]/.test(char)) {
        let ident = '';
        while (i < len && /[a-zA-Z0-9_]/.test(cleanExpr[i])) {
          ident += cleanExpr[i];
          i++;
        }

        const lowerIdent = ident.toLowerCase();
        if (CONSTANTS.hasOwnProperty(lowerIdent)) {
          tokens.push({ type: 'CONSTANT', name: lowerIdent, value: CONSTANTS[lowerIdent] });
        } else if (FUNCTION_NAMES.has(lowerIdent)) {
          tokens.push({ type: 'FUNCTION', name: lowerIdent });
        } else if (lowerIdent === 'mod') {
          tokens.push({ type: 'OPERATOR', value: 'mod' });
        } else {
          throw new Error(`Unknown function or identifier: "${ident}"`);
        }
        continue;
      }

      // Parentheses
      if (char === '(') {
        tokens.push({ type: 'LPAREN', value: '(' });
        i++;
        continue;
      }

      if (char === ')') {
        tokens.push({ type: 'RPAREN', value: ')' });
        i++;
        continue;
      }

      // Comma (argument separator for multi-arg functions)
      if (char === ',') {
        tokens.push({ type: 'COMMA', value: ',' });
        i++;
        continue;
      }

      // Operators (+, -, *, /, ^, !, %)
      if (['+', '-', '*', '/', '^', '!', '%'].includes(char)) {
        tokens.push({ type: 'OPERATOR', value: char });
        i++;
        continue;
      }

      throw new Error(`Unexpected character: "${char}" at index ${i}`);
    }

    // Step 2: Disambiguate unary vs binary operators & insert implicit multiplication
    return processTokens(tokens);
  }

  /**
   * Process tokens to:
   * 1. Detect unary '+' and unary '-'
   * 2. Insert implicit multiplication tokens (e.g. 2(3), (2)(3), 2pi, 5sin(30), 5! 2)
   */
  function processTokens(rawTokens) {
    const processed = [];

    for (let i = 0; i < rawTokens.length; i++) {
      const token = rawTokens[i];
      const prev = processed.length > 0 ? processed[processed.length - 1] : null;

      // Handle Unary + and -
      if (token.type === 'OPERATOR' && (token.value === '+' || token.value === '-')) {
        const isUnary = !prev ||
          (prev.type === 'OPERATOR' && prev.value !== '!' && prev.value !== '%') ||
          prev.type === 'LPAREN' ||
          prev.type === 'COMMA';

        if (isUnary) {
          if (token.value === '-') {
            processed.push({ type: 'OPERATOR', value: 'u-' });
            continue;
          } else if (token.value === '+') {
            processed.push({ type: 'OPERATOR', value: 'u+' });
            continue;
          }
        }
      }

      // Insert implicit multiplication:
      // Condition: prev can be multiplied (NUMBER, CONSTANT, RPAREN, or postfix !, %)
      // AND token can receive multiplication (LPAREN, FUNCTION, CONSTANT, or NUMBER after RPAREN/postfix/constant)
      if (prev) {
        const prevCanMultiply =
          prev.type === 'NUMBER' ||
          prev.type === 'CONSTANT' ||
          prev.type === 'RPAREN' ||
          (prev.type === 'OPERATOR' && (prev.value === '!' || prev.value === '%'));

        const currRequiresMultiply =
          token.type === 'LPAREN' ||
          token.type === 'FUNCTION' ||
          token.type === 'CONSTANT' ||
          ((prev.type === 'RPAREN' || prev.type === 'CONSTANT' || (prev.type === 'OPERATOR' && (prev.value === '!' || prev.value === '%'))) && token.type === 'NUMBER');

        if (prevCanMultiply && currRequiresMultiply) {
          processed.push({ type: 'OPERATOR', value: '*' });
        }
      }

      processed.push(token);
    }

    return processed;
  }

  /**
   * Dijkstra's Shunting-Yard Algorithm:
   * Converts infix tokens into Reverse Polish Notation (RPN).
   */
  function parseToRPN(tokens) {
    if (!tokens || tokens.length === 0) {
      throw new Error('Expression is empty');
    }

    const outputQueue = [];
    const operatorStack = [];
    let parenDepth = 0;

    for (let i = 0; i < tokens.length; i++) {
      const token = tokens[i];

      if (token.type === 'NUMBER' || token.type === 'CONSTANT') {
        outputQueue.push(token);
      } else if (token.type === 'FUNCTION') {
        operatorStack.push(token);
      } else if (token.type === 'COMMA') {
        // Pop until we find LPAREN
        while (operatorStack.length > 0 && operatorStack[operatorStack.length - 1].type !== 'LPAREN') {
          outputQueue.push(operatorStack.pop());
        }
        if (operatorStack.length === 0) {
          throw new Error('Misplaced comma outside function arguments');
        }
      } else if (token.type === 'OPERATOR') {
        const op1 = token.value;
        const op1Info = OPERATORS[op1];

        if (!op1Info) {
          throw new Error(`Unsupported operator: "${op1}"`);
        }

        // Postfix operators (!, %) attach immediately to the preceding operand
        if (op1Info.postfix) {
          outputQueue.push(token);
          continue;
        }

        // Prefix unary operators (u-, u+) never pop preceding operators from stack
        if (op1 === 'u-' || op1 === 'u+') {
          operatorStack.push(token);
          continue;
        }

        while (operatorStack.length > 0) {
          const top = operatorStack[operatorStack.length - 1];

          if (top.type === 'OPERATOR') {
            const op2 = top.value;
            const op2Info = OPERATORS[op2];

            const higherPrecedence = op2Info.precedence > op1Info.precedence;
            const equalPrecedenceAndLeftAssoc =
              op2Info.precedence === op1Info.precedence && op1Info.associativity === 'LEFT';

            if (higherPrecedence || equalPrecedenceAndLeftAssoc) {
              outputQueue.push(operatorStack.pop());
              continue;
            }
          }
          break;
        }

        operatorStack.push(token);
      } else if (token.type === 'LPAREN') {
        parenDepth++;
        operatorStack.push(token);
      } else if (token.type === 'RPAREN') {
        parenDepth--;
        if (parenDepth < 0) {
          throw new Error('Mismatched parentheses: unexpected closing ")"');
        }

        let foundMatchingLParen = false;
        while (operatorStack.length > 0) {
          const top = operatorStack.pop();
          if (top.type === 'LPAREN') {
            foundMatchingLParen = true;
            break;
          }
          outputQueue.push(top);
        }

        if (!foundMatchingLParen) {
          throw new Error('Mismatched parentheses');
        }

        // If top of stack is now a function, pop it to output
        if (operatorStack.length > 0 && operatorStack[operatorStack.length - 1].type === 'FUNCTION') {
          outputQueue.push(operatorStack.pop());
        }
      }
    }

    if (parenDepth !== 0) {
      throw new Error(`Mismatched parentheses: ${parenDepth} unclosed "("`);
    }

    while (operatorStack.length > 0) {
      const top = operatorStack.pop();
      if (top.type === 'LPAREN' || top.type === 'RPAREN') {
        throw new Error('Mismatched parentheses in expression');
      }
      outputQueue.push(top);
    }

    return outputQueue;
  }

  /**
   * RPN Evaluator
   * Evaluates Reverse Polish Notation token stream using a numerical stack.
   */
  function evaluateRPN(rpnTokens, options = {}) {
    const angleMode = (options.angleMode || 'DEG').toUpperCase();
    const isDeg = angleMode === 'DEG';
    const evalStack = [];

    for (let i = 0; i < rpnTokens.length; i++) {
      const token = rpnTokens[i];

      if (token.type === 'NUMBER') {
        evalStack.push(token.value);
      } else if (token.type === 'CONSTANT') {
        evalStack.push(token.value);
      } else if (token.type === 'OPERATOR') {
        const op = token.value;
        const opInfo = OPERATORS[op];

        if (opInfo.arity === 1) {
          if (evalStack.length < 1) {
            throw new Error(`Operator "${op}" missing operand`);
          }
          const val = evalStack.pop();

          if (op === 'u-') {
            evalStack.push(-val);
          } else if (op === 'u+') {
            evalStack.push(+val);
          } else if (op === '!') {
            evalStack.push(factorial(val));
          } else if (op === '%') {
            evalStack.push(val / 100);
          }
        } else if (opInfo.arity === 2) {
          if (evalStack.length < 2) {
            throw new Error(`Operator "${op}" missing operand`);
          }
          const b = evalStack.pop();
          const a = evalStack.pop();

          let res;
          switch (op) {
            case '+':
              res = a + b;
              break;
            case '-':
              res = a - b;
              break;
            case '*':
              res = a * b;
              break;
            case '/':
              if (b === 0) {
                if (a === 0) throw new Error('Math Error: 0 ÷ 0 is undefined');
                throw new Error('Cannot divide by zero');
              }
              res = a / b;
              break;
            case 'mod':
              if (b === 0) throw new Error('Cannot modulo by zero');
              res = a % b;
              break;
            case '^':
              if (a < 0 && !Number.isInteger(b)) {
                throw new Error('Math Error: Non-real result from negative base with fractional exponent');
              }
              res = Math.pow(a, b);
              break;
            default:
              throw new Error(`Unknown binary operator "${op}"`);
          }
          evalStack.push(res);
        }
      } else if (token.type === 'FUNCTION') {
        const fnName = token.name;

        // Two-argument functions
        if (fnName === 'pow' || fnName === 'root') {
          if (evalStack.length < 2) {
            throw new Error(`Function "${fnName}" requires two arguments`);
          }
          const b = evalStack.pop();
          const a = evalStack.pop();
          if (fnName === 'pow') {
            if (a < 0 && !Number.isInteger(b)) {
              throw new Error('Math Error: Non-real root');
            }
            evalStack.push(Math.pow(a, b));
          } else if (fnName === 'root') {
            // b-th root of a
            if (b === 0) throw new Error('Cannot compute 0th root');
            if (a < 0 && b % 2 === 0) throw new Error('Math Error: Even root of negative number');
            const sign = a < 0 ? -1 : 1;
            evalStack.push(sign * Math.pow(Math.abs(a), 1 / b));
          }
          continue;
        }

        // Single-argument functions
        if (evalStack.length < 1) {
          throw new Error(`Function "${fnName}" missing argument`);
        }
        const val = evalStack.pop();
        let res;

        switch (fnName) {
          case 'sin':
            res = computeSin(val, isDeg);
            break;
          case 'cos':
            res = computeCos(val, isDeg);
            break;
          case 'tan':
            res = computeTan(val, isDeg);
            break;
          case 'asin':
            res = computeAsin(val, isDeg);
            break;
          case 'acos':
            res = computeAcos(val, isDeg);
            break;
          case 'atan':
            res = computeAtan(val, isDeg);
            break;
          case 'sinh':
            res = Math.sinh(val);
            break;
          case 'cosh':
            res = Math.cosh(val);
            break;
          case 'tanh':
            res = Math.tanh(val);
            break;
          case 'asinh':
            res = Math.asinh(val);
            break;
          case 'acosh':
            if (val < 1) throw new Error('Math Error: Domain for acosh is [1, ∞)');
            res = Math.acosh(val);
            break;
          case 'atanh':
            if (val <= -1 || val >= 1) throw new Error('Math Error: Domain for atanh is (-1, 1)');
            res = Math.atanh(val);
            break;
          case 'log':
          case 'log10':
            if (val <= 0) throw new Error('Math Error: Domain for log must be > 0');
            res = Math.log10(val);
            break;
          case 'ln':
            if (val <= 0) throw new Error('Math Error: Domain for ln must be > 0');
            res = Math.log(val);
            break;
          case 'sqrt':
            if (val < 0) throw new Error('Math Error: Square root of negative number');
            res = Math.sqrt(val);
            break;
          case 'cbrt':
            res = Math.cbrt(val);
            break;
          case 'abs':
            res = Math.abs(val);
            break;
          case 'exp':
            res = Math.exp(val);
            break;
          case 'floor':
            res = Math.floor(val);
            break;
          case 'ceil':
            res = Math.ceil(val);
            break;
          case 'round':
            res = Math.round(val);
            break;
          case 'fact':
            res = factorial(val);
            break;
          default:
            throw new Error(`Unhandled function "${fnName}"`);
        }

        evalStack.push(res);
      }
    }

    if (evalStack.length !== 1) {
      throw new Error('Syntax Error: Malformed expression');
    }

    const finalResult = evalStack[0];
    if (typeof finalResult !== 'number' || isNaN(finalResult)) {
      throw new Error('Math Error: Calculation resulted in NaN');
    }

    return finalResult;
  }

  /**
   * High Precision Number Formatter
   * Eliminates IEEE 754 precision artifacts (e.g. 0.1 + 0.2 = 0.3)
   * while preserving scientific notation for very large / tiny magnitudes.
   */
  function formatNumber(value, maxDigits = 12) {
    if (typeof value !== 'number' || isNaN(value)) {
      return 'Error';
    }
    if (!isFinite(value)) {
      return value > 0 ? 'Infinity' : '-Infinity';
    }
    if (Math.abs(value) < 1e-14 && value !== 0) {
      return '0';
    }

    // Clean floating-point noise using significant digits
    let cleaned = parseFloat(value.toPrecision(maxDigits));

    // Near integer snap
    if (Math.abs(cleaned - Math.round(cleaned)) < 1e-11) {
      cleaned = Math.round(cleaned);
    }

    const absVal = Math.abs(cleaned);
    // Exponential notation for extreme numbers
    if (absVal >= 1e14 || (absVal > 0 && absVal < 1e-6)) {
      return cleaned.toExponential(7).replace(/\.?0+e/, 'e');
    }

    // String representation, trimming trailing float artifacts
    const str = cleaned.toString();
    return str;
  }

  /**
   * Main evaluation entry point
   * Evaluates infix expression string safely.
   */
  function evaluate(expression, options = {}) {
    if (!expression || !expression.trim()) {
      return 0;
    }
    const tokens = tokenize(expression.trim());
    const rpn = parseToRPN(tokens);
    const result = evaluateRPN(rpn, options);
    return result;
  }

  // Export engine
  const MathEngine = {
    CONSTANTS,
    OPERATORS,
    FUNCTION_NAMES,
    tokenize,
    parseToRPN,
    evaluateRPN,
    evaluate,
    formatNumber,
    degToRad,
    radToDeg,
    factorial,
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = MathEngine;
  } else {
    global.MathEngine = MathEngine;
  }
})(typeof window !== 'undefined' ? window : globalThis);
