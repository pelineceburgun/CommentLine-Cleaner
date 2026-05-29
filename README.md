# CommentLine Cleaner

> Strip every comment from AI-generated code in one keystroke — without touching a single string, URL, or template literal.

![VS Code](https://img.shields.io/badge/VS%20Code-1.85%2B-blue?logo=visualstudiocode&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5.x-blue?logo=typescript&logoColor=white)
![License](https://img.shields.io/badge/license-MIT-brightgreen)
![Tests](https://img.shields.io/badge/tests-24%20passing-brightgreen)

---

## The Problem

AI coding assistants love explaining themselves:

```js
// Initialize the counter variable to track iterations
let counter = 0;

// Loop through each item in the array using a for loop
for (let i = 0; i < items.length; i++) {
  // Increment counter for each processed item
  counter++; // update counter
}
```

**CommentLine Cleaner removes all of that noise in one command**, leaving clean, readable code.

```js
let counter = 0;

for (let i = 0; i < items.length; i++) {
  counter++;
}
```

---

## Features

- **One command, one shortcut** — works on a selection or the entire file
- **State-machine tokenizer** — not a regex hack; correctly tracks string and comment context
- **URL-safe** — `"https://example.com"` is never touched
- **String-safe** — `#`, `//`, and `/* */` inside string literals are fully preserved
- **Cleans up blank lines** — comment-only lines collapse instead of leaving gaps
- **Works on 5 languages** out of the box

---

## Supported Languages

| Language | Line comment | Block comment |
|---|---|---|
| JavaScript / JSX | `//` | `/* */` |
| TypeScript / TSX | `//` | `/* */` |
| Python | `#` | — (triple strings preserved) |
| Java | `//` | `/* */` |
| C / C++ | `//` | `/* */` |

---

## Installation

### From the .vsix (local)

```bash
code --install-extension commentline-cleaner-0.1.0.vsix
```

Or: **Extensions** panel → `···` → **Install from VSIX…**

### From source

```bash
git clone https://github.com/pelineceburgun/CommentLine-Cleaner.git
cd CommentLine-Cleaner
npm install
npm run package          # produces commentline-cleaner-0.1.0.vsix
code --install-extension commentline-cleaner-0.1.0.vsix
```

---

## Usage

| Method | Action |
|---|---|
| **Keyboard** | `Ctrl+Alt+/` · `Cmd+Alt+/` on Mac |
| **Command palette** | `Ctrl+Shift+P` → `Clean AI Comments` |
| **Selection** | Highlight code first to clean only that block |

No selection → cleans the whole file. With selection → cleans only what's highlighted.

---

## Before / After Examples

### JavaScript — inline and block comments

**Before**
```js
/**
 * Fetches user data from the API.
 * @param {string} id - The user ID
 */
async function getUser(id) {
  // Build the request URL
  const url = "https://api.example.com/users/" + id; // endpoint

  /* Send the HTTP GET request and await the response */
  const response = await fetch(url);
  return response.json(); // parse JSON
}
```

**After**
```js
async function getUser(id) {
  const url = "https://api.example.com/users/" + id;

  const response = await fetch(url);
  return response.json();
}
```

---

### Python — hash comments, triple strings untouched

**Before**
```python
# Connect to the database
def connect(host, port):
    # Build the connection string
    dsn = f"postgresql://{host}:{port}/db"  # DSN format
    return create_engine(dsn)
```

**After**
```python
def connect(host, port):
    dsn = f"postgresql://{host}:{port}/db"
    return create_engine(dsn)
```

---

### Edge case — URLs and strings are never broken

**Before**
```js
// Redirect the user to the login page
const loginUrl = "https://auth.example.com/login"; // keep this
fetch("https://api.example.com"); /* call the API */
```

**After**
```js
const loginUrl = "https://auth.example.com/login";
fetch("https://api.example.com");
```

The `https://` inside strings is **never treated as a comment delimiter**.

---

## How It Works

The core is a character-level state machine with 8 states:

```
normal ──"──> stringDouble ──"──> normal
       ──'──> stringSingle ──'──> normal
       ──`──> templateLiteral ──`──> normal   (JS/TS only)
       ──"""──> tripleDouble ──"""──> normal  (Python only)
       ──'''──> tripleSingle ──'''──> normal  (Python only)
       ──//──> lineComment ──\n──> normal
       ──#──> lineComment ──\n──> normal      (Python only)
       ──/*──> blockComment ──*/──> normal
```

Comment-detection logic is **only active in `normal` state**. The moment a string delimiter is entered, `//`, `#`, and `/*` become invisible to the tokenizer — making the URL and string guarantees airtight.

After the pass, a post-processor trims trailing whitespace and collapses runs of blank lines left behind by removed comments.

---

## Known Limitations

| Situation | Behavior |
|---|---|
| Comments inside `${ }` of a template literal | **Not removed** (safe — code stays valid) |
| JS regex literals containing `//` e.g. `/https?:\/\//` | Extremely rare; may misparse |
| TypeScript `/// <reference />` directives | Treated as line comments and removed |
| Python docstrings (`"""..."""` as standalone expressions) | Preserved — they're string literals, not comment syntax |

---

## Development

```bash
# Compile
npm run compile

# Watch mode
npm run watch

# Run unit tests (no VS Code needed)
npm test

# Package into .vsix
npm run package
```

The test suite covers all languages and critical edge cases (24 tests, zero dependencies on VS Code APIs).

---

## License

MIT
