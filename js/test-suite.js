/**
 * Smart Scientific Calculator - Automated Test Suite
 * Zero-dependency unit-style test suite verifying all parser, tokenizer,
 * evaluation, precision, trigonometric, and error-handling behaviors.
 */

(function (global) {
  'use strict';

  const isNode = typeof module !== 'undefined' && module.exports;
  const MathEngine = isNode ? require('./math-engine') : global.MathEngine;

  const testResults = {
    total: 0,
    passed: 0,
    failed: 0,
    suites: [],
  };

  let currentSuite = null;

  function suite(name, fn) {
    const s = { name, tests: [], passed: 0, failed: 0 };
    testResults.suites.push(s);
    currentSuite = s;
    fn();
    currentSuite = null;
  }

  function test(name, fn) {
    testResults.total++;
    const testRecord = { name, passed: false, error: null, duration: 0 };
    const start = performance.now();
    try {
      fn();
      testRecord.passed = true;
      testResults.passed++;
      if (currentSuite) currentSuite.passed++;
    } catch (err) {
      testRecord.passed = false;
      testRecord.error = err.message || String(err);
      testResults.failed++;
      if (currentSuite) currentSuite.failed++;
    } finally {
      testRecord.duration = performance.now() - start;
      if (currentSuite) currentSuite.tests.push(testRecord);
    }
  }

  function assertClose(actual, expected, tolerance = 1e-9, msg = '') {
    if (Math.abs(actual - expected) > tolerance) {
      throw new Error(
        `${msg} Expected ~${expected}, got ${actual} (diff: ${Math.abs(actual - expected)} > tol ${tolerance})`
      );
    }
  }

  function assertEqual(actual, expected, msg = '') {
    if (actual !== expected) {
      throw new Error(`${msg} Expected "${expected}", got "${actual}"`);
    }
  }

  function assertThrows(fn, expectedSubstr = '') {
    let threw = false;
    let errorMsg = '';
    try {
      fn();
    } catch (err) {
      threw = true;
      errorMsg = err.message || String(err);
    }
    if (!threw) {
      throw new Error(`Expected error containing "${expectedSubstr}", but no error was thrown.`);
    }
    if (expectedSubstr && !errorMsg.toLowerCase().includes(expectedSubstr.toLowerCase())) {
      throw new Error(`Expected error containing "${expectedSubstr}", got "${errorMsg}"`);
    }
  }

  function runAllTests() {
    testResults.total = 0;
    testResults.passed = 0;
    testResults.failed = 0;
    testResults.suites = [];

    // --- Suite 1: Basic Arithmetic ---
    suite('1. Basic Arithmetic', () => {
      test('Addition: 1 + 1 = 2', () => {
        assertEqual(MathEngine.evaluate('1 + 1'), 2);
      });

      test('Subtraction: 10 - 4 = 6', () => {
        assertEqual(MathEngine.evaluate('10 - 4'), 6);
      });

      test('Multiplication: 6 * 7 = 42', () => {
        assertEqual(MathEngine.evaluate('6 * 7'), 42);
      });

      test('Multiplication with symbol: 6 × 7 = 42', () => {
        assertEqual(MathEngine.evaluate('6 × 7'), 42);
      });

      test('Division: 20 / 4 = 5', () => {
        assertEqual(MathEngine.evaluate('20 / 4'), 5);
      });

      test('Division with symbol: 20 ÷ 4 = 5', () => {
        assertEqual(MathEngine.evaluate('20 ÷ 4'), 5);
      });

      test('Decimal addition: 1.25 + 2.75 = 4', () => {
        assertEqual(MathEngine.evaluate('1.25 + 2.75'), 4);
      });

      test('Modulo operator: 17 mod 5 = 2', () => {
        assertEqual(MathEngine.evaluate('17 mod 5'), 2);
      });
    });

    // --- Suite 2: Operator Precedence & Parentheses (BODMAS / PEMDAS) ---
    suite('2. Operator Precedence & Parentheses', () => {
      test('Multiplication before addition: 2 + 3 * 4 = 14', () => {
        assertEqual(MathEngine.evaluate('2 + 3 * 4'), 14);
      });

      test('Parentheses override precedence: (2 + 3) * 4 = 20', () => {
        assertEqual(MathEngine.evaluate('(2 + 3) * 4'), 20);
      });

      test('Complex chaining: 10 - 2 * 3 + 4 / 2 = 6', () => {
        assertEqual(MathEngine.evaluate('10 - 2 * 3 + 4 / 2'), 6);
      });

      test('Nested parentheses: ((2 + 3) * (4 - 1)) / 5 = 3', () => {
        assertEqual(MathEngine.evaluate('((2 + 3) * (4 - 1)) / 5'), 3);
      });

      test('Power precedence: 2 * 3 ^ 2 = 18', () => {
        assertEqual(MathEngine.evaluate('2 * 3 ^ 2'), 18);
      });

      test('Parenthesized power: (2 * 3) ^ 2 = 36', () => {
        assertEqual(MathEngine.evaluate('(2 * 3) ^ 2'), 36);
      });
    });

    // --- Suite 3: Powers & Exponentiation Associativity ---
    suite('3. Powers & Exponentiation', () => {
      test('Standard power: 2 ^ 3 = 8', () => {
        assertEqual(MathEngine.evaluate('2 ^ 3'), 8);
      });

      test('Right-associative power: 2 ^ 3 ^ 2 = 512 (2^(3^2))', () => {
        assertEqual(MathEngine.evaluate('2 ^ 3 ^ 2'), 512);
      });

      test('Fractional power: 9 ^ 0.5 = 3', () => {
        assertEqual(MathEngine.evaluate('9 ^ 0.5'), 3);
      });

      test('Negative exponent: 10 ^ -2 = 0.01', () => {
        assertClose(MathEngine.evaluate('10 ^ -2'), 0.01);
      });
    });

    // --- Suite 4: Unary Operators & Negative Numbers ---
    suite('4. Unary Operators & Negative Numbers', () => {
      test('Leading negative: -5 + 10 = 5', () => {
        assertEqual(MathEngine.evaluate('-5 + 10'), 5);
      });

      test('Negative after operator: 10 + -3 = 7', () => {
        assertEqual(MathEngine.evaluate('10 + -3'), 7);
      });

      test('Negative multiplication: 5 * -4 = -20', () => {
        assertEqual(MathEngine.evaluate('5 * -4'), -20);
      });

      test('Unary minus precedence vs power: -2 ^ 2 = -4', () => {
        assertEqual(MathEngine.evaluate('-2 ^ 2'), -4);
      });

      test('Parenthesized negative power: (-2) ^ 2 = 4', () => {
        assertEqual(MathEngine.evaluate('(-2) ^ 2'), 4);
      });

      test('Double negative: -(-5) = 5', () => {
        assertEqual(MathEngine.evaluate('-(-5)'), 5);
      });

      test('Unary plus: +7 * 2 = 14', () => {
        assertEqual(MathEngine.evaluate('+7 * 2'), 14);
      });
    });

    // --- Suite 5: Implicit Multiplication ---
    suite('5. Implicit Multiplication', () => {
      test('Number before paren: 2(3 + 4) = 14', () => {
        assertEqual(MathEngine.evaluate('2(3 + 4)'), 14);
      });

      test('Paren before paren: (2 + 1)(3 + 1) = 12', () => {
        assertEqual(MathEngine.evaluate('(2 + 1)(3 + 1)'), 12);
      });

      test('Paren before number: (4)5 = 20', () => {
        assertEqual(MathEngine.evaluate('(4)5'), 20);
      });

      test('Number before constant: 2pi = 2 * Math.PI', () => {
        assertClose(MathEngine.evaluate('2pi'), 2 * Math.PI);
      });

      test('Number before function: 5sin(90) = 5 in DEG mode', () => {
        assertEqual(MathEngine.evaluate('5sin(90)', { angleMode: 'DEG' }), 5);
      });

      test('Number before sqrt: 3sqrt(16) = 12', () => {
        assertEqual(MathEngine.evaluate('3sqrt(16)'), 12);
      });

      test('Factorial before number: 5! 2 = 240', () => {
        assertEqual(MathEngine.evaluate('5! 2'), 240);
      });
    });

    // --- Suite 6: Factorials & Percentages ---
    suite('6. Factorials & Percentages', () => {
      test('0! = 1', () => {
        assertEqual(MathEngine.evaluate('0!'), 1);
      });

      test('1! = 1', () => {
        assertEqual(MathEngine.evaluate('1!'), 1);
      });

      test('5! = 120', () => {
        assertEqual(MathEngine.evaluate('5!'), 120);
      });

      test('Factorial in expression: 3! + 4! = 30', () => {
        assertEqual(MathEngine.evaluate('3! + 4!'), 30);
      });

      test('Percentage standalone: 50% = 0.5', () => {
        assertEqual(MathEngine.evaluate('50%'), 0.5);
      });

      test('Percentage multiplication: 200 * 15% = 30', () => {
        assertEqual(MathEngine.evaluate('200 * 15%'), 30);
      });

      test('Percentage sum: 10% + 20% = 0.3', () => {
        assertClose(MathEngine.evaluate('10% + 20%'), 0.3);
      });
    });

    // --- Suite 7: Trigonometry in DEG Mode ---
    suite('7. Trigonometry (DEG Mode)', () => {
      test('sin(0) = 0', () => {
        assertEqual(MathEngine.evaluate('sin(0)', { angleMode: 'DEG' }), 0);
      });

      test('sin(30) = 0.5', () => {
        assertClose(MathEngine.evaluate('sin(30)', { angleMode: 'DEG' }), 0.5);
      });

      test('sin(90) = 1', () => {
        assertEqual(MathEngine.evaluate('sin(90)', { angleMode: 'DEG' }), 1);
      });

      test('sin(180) = 0', () => {
        assertEqual(MathEngine.evaluate('sin(180)', { angleMode: 'DEG' }), 0);
      });

      test('cos(0) = 1', () => {
        assertEqual(MathEngine.evaluate('cos(0)', { angleMode: 'DEG' }), 1);
      });

      test('cos(60) = 0.5', () => {
        assertClose(MathEngine.evaluate('cos(60)', { angleMode: 'DEG' }), 0.5);
      });

      test('cos(90) = 0', () => {
        assertEqual(MathEngine.evaluate('cos(90)', { angleMode: 'DEG' }), 0);
      });

      test('tan(45) = 1', () => {
        assertClose(MathEngine.evaluate('tan(45)', { angleMode: 'DEG' }), 1);
      });

      test('asin(0.5) = 30°', () => {
        assertClose(MathEngine.evaluate('asin(0.5)', { angleMode: 'DEG' }), 30);
      });

      test('acos(0.5) = 60°', () => {
        assertClose(MathEngine.evaluate('acos(0.5)', { angleMode: 'DEG' }), 60);
      });

      test('atan(1) = 45°', () => {
        assertClose(MathEngine.evaluate('atan(1)', { angleMode: 'DEG' }), 45);
      });
    });

    // --- Suite 8: Trigonometry in RAD Mode ---
    suite('8. Trigonometry (RAD Mode)', () => {
      test('sin(pi / 2) = 1', () => {
        assertEqual(MathEngine.evaluate('sin(pi / 2)', { angleMode: 'RAD' }), 1);
      });

      test('cos(pi) = -1', () => {
        assertEqual(MathEngine.evaluate('cos(pi)', { angleMode: 'RAD' }), -1);
      });

      test('tan(pi / 4) = 1', () => {
        assertClose(MathEngine.evaluate('tan(pi / 4)', { angleMode: 'RAD' }), 1);
      });

      test('asin(1) = pi / 2', () => {
        assertClose(MathEngine.evaluate('asin(1)', { angleMode: 'RAD' }), Math.PI / 2);
      });
    });

    // --- Suite 9: Logarithms & Roots ---
    suite('9. Logarithms & Roots', () => {
      test('log(10) = 1', () => {
        assertEqual(MathEngine.evaluate('log(10)'), 1);
      });

      test('log(1000) = 3', () => {
        assertEqual(MathEngine.evaluate('log(1000)'), 3);
      });

      test('ln(e) = 1', () => {
        assertClose(MathEngine.evaluate('ln(e)'), 1);
      });

      test('sqrt(144) = 12', () => {
        assertEqual(MathEngine.evaluate('sqrt(144)'), 12);
      });

      test('cbrt(125) = 5', () => {
        assertClose(MathEngine.evaluate('cbrt(125)'), 5);
      });

      test('cbrt(-27) = -3', () => {
        assertClose(MathEngine.evaluate('cbrt(-27)'), -3);
      });

      test('Multi-arg root: root(81, 4) = 3', () => {
        assertClose(MathEngine.evaluate('root(81, 4)'), 3);
      });
    });

    // --- Suite 10: Precision & Formatting ---
    suite('10. Precision & Formatting', () => {
      test('Float artifact 0.1 + 0.2 formats to "0.3"', () => {
        const raw = MathEngine.evaluate('0.1 + 0.2');
        const formatted = MathEngine.formatNumber(raw);
        assertEqual(formatted, '0.3');
      });

      test('Float artifact 1 - 0.9 formats to "0.1"', () => {
        const raw = MathEngine.evaluate('1 - 0.9');
        const formatted = MathEngine.formatNumber(raw);
        assertEqual(formatted, '0.1');
      });

      test('Float artifact 0.3 - 0.2 formats to "0.1"', () => {
        const raw = MathEngine.evaluate('0.3 - 0.2');
        const formatted = MathEngine.formatNumber(raw);
        assertEqual(formatted, '0.1');
      });

      test('Large number formats to scientific notation', () => {
        const formatted = MathEngine.formatNumber(1e15);
        assertEqual(formatted.includes('e+15'), true);
      });

      test('Small number formats to scientific notation', () => {
        const formatted = MathEngine.formatNumber(1e-8);
        assertEqual(formatted.includes('e-8'), true);
      });
    });

    // --- Suite 11: Scientific Functions & Constants ---
    suite('11. Scientific Functions & Constants', () => {
      test('Scientific notation input: 1e3 + 2.5e2 = 1250', () => {
        assertEqual(MathEngine.evaluate('1e3 + 2.5e2'), 1250);
      });

      test('Scientific notation with negative exp: 5e-2 = 0.05', () => {
        assertClose(MathEngine.evaluate('5e-2'), 0.05);
      });

      test('Euler constant exp: exp(0) = 1', () => {
        assertEqual(MathEngine.evaluate('exp(0)'), 1);
      });

      test('Euler constant exp: exp(1) = Math.E', () => {
        assertClose(MathEngine.evaluate('exp(1)'), Math.E);
      });

      test('Absolute value: abs(-42) = 42', () => {
        assertEqual(MathEngine.evaluate('abs(-42)'), 42);
      });

      test('Floor and ceil: floor(3.7) + ceil(3.2) = 7', () => {
        assertEqual(MathEngine.evaluate('floor(3.7) + ceil(3.2)'), 7);
      });

      test('Round function: round(3.5) = 4', () => {
        assertEqual(MathEngine.evaluate('round(3.5)'), 4);
      });

      test('Hyperbolic sinh: sinh(0) = 0', () => {
        assertEqual(MathEngine.evaluate('sinh(0)'), 0);
      });

      test('Hyperbolic cosh: cosh(0) = 1', () => {
        assertEqual(MathEngine.evaluate('cosh(0)'), 1);
      });

      test('Hyperbolic tanh: tanh(0) = 0', () => {
        assertEqual(MathEngine.evaluate('tanh(0)'), 0);
      });

      test('Deeply nested implicit multiplication: (2+3)(4+5) = 45', () => {
        assertEqual(MathEngine.evaluate('(2+3)(4+5)'), 45);
      });

      test('Constant implicit chaining: 3pi = 3 * Math.PI', () => {
        assertClose(MathEngine.evaluate('3pi'), 3 * Math.PI);
      });
    });

    // --- Suite 12: Error Boundaries & Input Validation ---
    suite('12. Error Boundaries & Validation', () => {
      test('Division by zero throws error', () => {
        assertThrows(() => MathEngine.evaluate('10 / 0'), 'Cannot divide by zero');
      });

      test('0 / 0 throws undefined error', () => {
        assertThrows(() => MathEngine.evaluate('0 / 0'), '0 ÷ 0 is undefined');
      });

      test('Square root of negative throws error', () => {
        assertThrows(() => MathEngine.evaluate('sqrt(-4)'), 'Square root of negative');
      });

      test('log of zero throws error', () => {
        assertThrows(() => MathEngine.evaluate('log(0)'), 'Domain for log must be > 0');
      });

      test('asin out of domain throws error', () => {
        assertThrows(() => MathEngine.evaluate('asin(1.5)'), 'Domain for asin');
      });

      test('tan(90) in DEG mode throws error', () => {
        assertThrows(() => MathEngine.evaluate('tan(90)', { angleMode: 'DEG' }), 'undefined at 90°');
      });

      test('Factorial of negative throws error', () => {
        assertThrows(() => MathEngine.evaluate('(-5)!'), 'non-negative integer');
      });

      test('Mismatched opening parenthesis throws error', () => {
        assertThrows(() => MathEngine.evaluate('(2 + 3 * 4'), 'Mismatched parentheses');
      });

      test('Mismatched closing parenthesis throws error', () => {
        assertThrows(() => MathEngine.evaluate('2 + 3) * 4'), 'Mismatched parentheses');
      });

      test('Invalid number syntax 1.2.3 throws error', () => {
        assertThrows(() => MathEngine.evaluate('1.2.3 + 4'), 'Invalid number format');
      });

      test('Empty expression safely returns 0', () => {
        assertEqual(MathEngine.evaluate(''), 0);
      });
    });

    return testResults;
  }

  const TestSuite = {
    runAllTests,
    testResults,
  };

  if (isNode) {
    module.exports = TestSuite;
  } else {
    global.TestSuite = TestSuite;
  }
})(typeof window !== 'undefined' ? window : globalThis);
