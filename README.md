# 🔬 Smart Scientific Calculator

## 🌐 Live Demo

[![Live on Netlify](https://img.shields.io/badge/Live%20Demo-Netlify-00C7B7?style=for-the-badge&logo=netlify&logoColor=white)](https://rohan-scientific-calculator.netlify.app)

**Live URL:** [https://rohan-scientific-calculator.netlify.app](https://rohan-scientific-calculator.netlify.app)

---

## 📸 Screenshots

### Scientific Calculator Interface
![Scientific Calculator Interface](./docs/screenshots/calculator-ui.png)

A modern, responsive, high-precision scientific calculator built with **HTML5, CSS3, and Vanilla JavaScript**. Designed with zero external dependencies, enterprise-grade input sanitization, and a mathematically rigorous expression parser.

> **Strict Security Guarantee:** Zero `eval()`, zero `new Function()`, zero dynamic string execution. Fully resilient against script injection and malformed expressions.

---

## 🌟 Key Features

| Category | Features Included |
| :--- | :--- |
| **Arithmetic & Operations** | Addition (`+`), Subtraction (`−`), Multiplication (`×`), Division (`÷`), Modulo (`mod`), Percentage (`%`), Factorial (`!`) |
| **Powers & Roots** | Square (`x²`), Cube (`x³`), Arbitrary Power (`xʸ`), Square Root (`√x`), Cube Root (`∛x`), Arbitrary Root (`root(x, y)`) |
| **Trigonometry** | Sine (`sin`), Cosine (`cos`), Tangent (`tan`), Inverse Trig (`sin⁻¹`, `cos⁻¹`, `tan⁻¹`), Hyperbolic (`sinh`, `cosh`, `tanh`) |
| **Angle Modes** | Instant **DEG** (Degrees) and **RAD** (Radians) switching with exact float boundary corrections (e.g. `sin(180°) = 0`, `cos(90°) = 0`) |
| **Logarithms & Constants** | Natural Logarithm (`ln`), Base-10 Logarithm (`log`), Euler's Number ($e \approx 2.71828$), Pi ($\pi \approx 3.14159$) |
| **Operator Precedence** | Full **BODMAS / PEMDAS** support, right-associative exponentiation (`2^3^2 = 512`), implicit multiplication (`2(3+4) = 14`, `2π`, `5sin(30)`) |
| **Memory Registers** | Full 5-button memory system: **MC** (Clear), **MR** (Recall), **M+** (Add), **M−** (Subtract), **MS** (Store), with visual status badge |
| **History & Replay** | Slide-out history drawer tracking every calculation with timestamps. Click any expression to reload it, or click any result to insert it |
| **Live Result Preview** | Non-intrusive, real-time preview of the result as you type before hitting `=` |
| **Themes** | 4 custom themes: **Dark** (Obsidian), **Light** (Clean), **Neon** (Cyberpunk matrix glow), and **Retro LCD** (Vintage Casio-style) |
| **Accessibility & Keyboard** | Complete keyboard shortcuts for all numeric and scientific keys, visual keypress feedback, ARIA attributes, and touch-optimized targets ($\ge 44\text{px}$) |

---

## 🏗️ Architectural Design & Safety

```
[ Raw User Expression ]
          │
          ▼
   ┌──────────────┐
   │  Tokenizer   │  Lexical scanner: regex cleanup, number parsing (decimals & sci notation),
   │              │  implicit multiplication insertion, unary plus/minus disambiguation
   └──────┬───────┘
          │ (Token Stream)
          ▼
   ┌──────────────┐
   │ Shunting-    │  Dijkstra's Shunting-Yard Algorithm: converts infix notation
   │ Yard Parser  │  to Reverse Polish Notation (RPN), resolving operator precedence,
   └──────┬───────┘  associativity, parentheses nesting, and postfix operators (!, %)
          │ (RPN Queue)
          ▼
   ┌──────────────┐
   │ RPN Stack    │  Stack-based evaluator: deterministic execution with zero eval().
   │ Evaluator    │  Safely checks division by zero, domain errors, and trigonometric modes.
   └──────┬───────┘
          │ (Raw Float)
          ▼
   ┌──────────────┐
   │  Precision   │  Eliminates IEEE 754 precision artifacts (0.1 + 0.2 -> "0.3"),
   │  Formatter   │  near-integer snapping, and auto-formats large numbers into scientific notation
   └──────────────┘
```

### Why Zero `eval()` Matters
Using `eval()` or `new Function()` in web applications introduces critical security vulnerabilities:
1. **Arbitrary Code Execution (XSS):** If user-supplied input or pasted expressions contain malicious JavaScript statements, `eval()` executes them in the context of the user's session.
2. **Global Scope Pollution:** Code executed inside `eval()` can mutate `window` globals or tamper with application state.
3. **Difficult Error Diagnostics:** `eval()` obscures syntax errors and stack traces.

### How Our Parser Operates:
- **Lexical Analysis (`tokenize`)**: Scans numbers, identifiers, operators, and parentheses. Inserts implicit multiplication tokens where standard math implies it (e.g., `2(3)` $\to$ `2 * (3)`, `2pi` $\to$ `2 * pi`, `5! 2` $\to$ `5! * 2`).
- **Unary Disambiguation**: Differentiates between subtraction (`5 - 3`) and unary negation (`-5`, `5 * -3`, `10 ^ -2`) without ambiguity. Prefix unary operators do not erroneously pop preceding operators from the stack.
- **Shunting-Yard (`parseToRPN`)**: Employs an operator stack and output queue. Respects right-associativity for powers (`^`), postfix properties for `!` and `%`, and validates balanced parentheses.
- **RPN Stack Evaluator (`evaluateRPN`)**: Employs an evaluation stack. Verifies arity, traps zero division (`x / 0` $\to$ `"Cannot divide by zero"`), domain violations (`sqrt(-4)` $\to$ `"Square root of negative number"`), and undefined trigonometric values (`tan(90°)`).
- **Precision Normalizer (`formatNumber`)**: Strips IEEE 754 floating-point rounding noise (e.g., `0.1 + 0.2` formatted as `"0.3"`, `1 - 0.9` as `"0.1"`).

---

## ⌨️ Keyboard Shortcuts Reference

| Key(s) | Function | Key(s) | Function |
| :--- | :--- | :--- | :--- |
| `0` - `9`, `.` | Input numbers and decimal point | `s` | `sin(` |
| `+`, `-`, `*`, `/` | Basic arithmetic (`+`, `−`, `×`, `÷`) | `c` | `cos(` |
| `^` | Exponentiation / Power ($x^y$) | `t` | `tan(` |
| `(` and `)` | Parentheses | `l` | `log(` (base 10) |
| `%` | Percentage ($x / 100$) | `n` | `ln(` (natural log) |
| `!` | Factorial ($x!$) | `r` | `sqrt(` (Square root) |
| `Enter` or `=` | Calculate result | `p` | Constant $\pi$ |
| `Backspace` | Delete last character or function | `e` | Constant $e$ |
| `Escape` | Clear All (**AC**) / Close modal | `d` | Toggle **DEG** / **RAD** mode |
| `h` | Toggle History Drawer | `?` | Open Keyboard Shortcuts Help |

---

## 🧪 Unit-Style Test Suite

The project includes an automated test suite containing **89 comprehensive test assertions** covering:
- Basic arithmetic & float calculations
- Operator precedence (BODMAS / PEMDAS) & nested parentheses
- Right-associative powers (`2^3^2 = 512`)
- Unary operators & negative exponents (`10^-2 = 0.01`, `-2^2 = -4`, `(-2)^2 = 4`)
- Implicit multiplication (`2(3+4)`, `2pi`, `(2+3)(4+5)`)
- Factorials (`0! = 1`, `5! = 120`, `3! + 4! = 30`)
- Trigonometry in both **DEG** and **RAD** modes
- Exact angle normalization (`sin(180°) = 0`, `cos(90°) = 0`, `tan(45°) = 1`)
- Inverse & hyperbolic trigonometric functions
- Logarithms, roots, and scientific notation
- Division by zero and domain error trapping

### Method 1: In the Browser (Visual Test Runner)
Simply open `test.html` in any modern web browser, or click the **🧪 Tests** button in the calculator header. It displays:
- Real-time pass/fail counters and total execution duration (typically $< 5\text{ ms}$)
- Collapsible test suites with individual status badges
- Detailed error trace inspection for any failing assertion
- An instant "Re-run Tests" trigger

### Method 2: Command Line (Headless Execution)
You can run the suite directly from PowerShell or Bash using Python and headless Edge/Chrome:
```powershell
python smart-scientific-calculator/run_tests.py
```
**Sample Output:**
```text
totalCount: 89
passedCount: 89
failedCount: 0
duration: 3.70 ms
Total failures: 0
```

---

## 📋 Manual Testing Verification Steps

Follow these steps to manually verify all calculator functions:

1. **Basic Arithmetic & Order of Operations:**
   - Type `2 + 3 * 4` and press `=`. Output must be `14` (not `20`).
   - Type `(2 + 3) * 4` and press `=`. Output must be `20`.
   - Type `0.1 + 0.2` and press `=`. Output must be `0.3` (clean float, no `.30000000000000004`).

2. **Powers & Associativity:**
   - Type `2 ^ 3 ^ 2` and press `=`. Output must be `512` ($2^9$, verifying right-associativity).
   - Type `10 ^ -2` and press `=`. Output must be `0.01`.

3. **Implicit Multiplication:**
   - Type `2(3+4)` and press `=`. Output must be `14`.
   - Type `2π` and press `=`. Output must be `6.28318530718`.

4. **Trigonometry & Degree/Radian Modes:**
   - Ensure the mode is set to **DEG**.
   - Type `sin(90)` and press `=`. Output must be `1`.
   - Type `cos(90)` and press `=`. Output must be `0`.
   - Type `tan(45)` and press `=`. Output must be `1`.
   - Type `tan(90)` and press `=`. Calculator must display `Math Error: tan is undefined at 90°`.
   - Click the **DEG** button to toggle to **RAD**.
   - Type `sin(π / 2)` and press `=`. Output must be `1`.

5. **Factorial & Percentage:**
   - Type `5!` and press `=`. Output must be `120`.
   - Type `200 * 15%` and press `=`. Output must be `30`.

6. **Error Boundaries:**
   - Type `10 / 0` and press `=`. Output must be `Cannot divide by zero`.
   - Type `sqrt(-4)` and press `=`. Output must be `Math Error: Square root of negative number`.
   - Type `(2 + 3` (unclosed parenthesis) and press `=`. Output must display `Mismatched parentheses`.

7. **Memory Operations:**
   - Type `50`, click **MS**. Notice the **M** indicator badge appears on the screen.
   - Click **C** to clear the screen.
   - Click **MR**. `50` appears on screen.
   - Type `+ 25 =` (screen shows `75`), click **M+**. Memory now holds `125`.
   - Click **MC**. The **M** indicator badge disappears.

8. **History Replay:**
   - Click the **History** button to slide out the history drawer.
   - Verify previous calculations are logged with timestamps.
   - Click on an expression to reload it into the calculator.
   - Click on a result to insert it at the cursor position.

9. **Themes & Responsiveness:**
   - Change the theme selector to **Light**, **Neon**, and **Retro LCD**. Observe instant style transition.
   - Resize your browser window down to mobile width ($360\text{px}$). Verify that buttons remain accessible, text does not overflow, and touch targets are comfortable.

---

## 🚀 Deployment Instructions

Because this project uses pure HTML5, CSS3, and standard Vanilla JavaScript with **zero build steps and zero dependencies**, deployment is instantaneous on any static web host.

### 1. Direct Local File Usage
No web server required. Simply double-click `index.html` to open and run the calculator directly in your web browser.

### 2. Local Python Server (Optional)
If you wish to test through HTTP:
```bash
cd smart-scientific-calculator
python -m http.server 8000
```
Then visit `http://localhost:8000` in your browser.

### 3. GitHub Pages
1. Push the `smart-scientific-calculator` folder contents to a GitHub repository.
2. Go to **Settings** $\to$ **Pages**.
3. Under **Branch**, select `main` (or `master`) and `/ (root)` folder.
4. Click **Save**. Your calculator will be live at `https://<your-username>.github.io/<repo-name>/`.

### 4. Vercel
```bash
npm i -g vercel   # If you use the Vercel CLI
cd smart-scientific-calculator
vercel deploy --prod
```
Or simply drag-and-drop the directory into the [Vercel Dashboard](https://vercel.com).

### 5. Netlify
1. Log in to [Netlify](https://app.netlify.com/).
2. Drag and drop the `smart-scientific-calculator` folder into the Netlify Drop area.
3. Your site is deployed immediately with free SSL.

---

## 📁 Project File Structure

```
smart-scientific-calculator/
├── index.html           # Semantic HTML5 calculator app shell & accessible layout
├── style.css            # Responsive CSS3 styling & 4 distinct custom themes
├── js/
│   ├── math-engine.js   # Safe tokenizer, Shunting-Yard parser & RPN evaluator
│   ├── calculator.js    # UI state, keyboard handler, memory registers & history
│   └── test-suite.js    # 89 automated unit test assertions
├── test.html            # Standalone visual test runner dashboard
├── run_tests.py         # Headless test runner script for CLI automated checks
└── README.md            # Complete documentation, manual testing steps & deployment
```

---

## 📄 License
MIT License. Free to use, modify, and distribute.
