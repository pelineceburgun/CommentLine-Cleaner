// State-machine tokenizer — safe for strings, template literals, and URLs.
// Supported languages: JavaScript, TypeScript, Python, Java, C/C++.
// Known limitation: comments inside `${ }` template-literal expressions are
// not removed (would require a full recursive parser).

export type Language =
  | 'javascript'
  | 'typescript'
  | 'python'
  | 'java'
  | 'cpp'
  | 'unknown';

interface LangConfig {
  lineComment: '//' | '#' | null;
  hasBlockComment: boolean;     // /* ... */
  hasTemplateLiterals: boolean; // ` ... ` (JS/TS)
  hasPythonTripleStrings: boolean; // """ ... """ and ''' ... '''
}

const CONFIGS: Record<Language, LangConfig> = {
  javascript: { lineComment: '//', hasBlockComment: true,  hasTemplateLiterals: true,  hasPythonTripleStrings: false },
  typescript: { lineComment: '//', hasBlockComment: true,  hasTemplateLiterals: true,  hasPythonTripleStrings: false },
  python:     { lineComment: '#',  hasBlockComment: false, hasTemplateLiterals: false, hasPythonTripleStrings: true  },
  java:       { lineComment: '//', hasBlockComment: true,  hasTemplateLiterals: false, hasPythonTripleStrings: false },
  cpp:        { lineComment: '//', hasBlockComment: true,  hasTemplateLiterals: false, hasPythonTripleStrings: false },
  unknown:    { lineComment: '//', hasBlockComment: true,  hasTemplateLiterals: false, hasPythonTripleStrings: false },
};

export function detectLanguage(languageId: string): Language {
  switch (languageId) {
    case 'javascript':
    case 'javascriptreact': return 'javascript';
    case 'typescript':
    case 'typescriptreact': return 'typescript';
    case 'python': return 'python';
    case 'java':   return 'java';
    case 'cpp':
    case 'c':      return 'cpp';
    default:       return 'unknown';
  }
}

type State =
  | 'normal'
  | 'lineComment'
  | 'blockComment'
  | 'stringSingle'       // '...'
  | 'stringDouble'       // "..."
  | 'templateLiteral'   // `...`
  | 'tripleDouble'      // """..."""  (Python)
  | 'tripleSingle';     // '''...'''  (Python)

export function removeComments(source: string, language: Language): string {
  const cfg = CONFIGS[language];
  const len = source.length;
  const out: string[] = [];
  let i = 0;
  let state: State = 'normal';

  const ch  = ()  => source[i];
  const pk  = (n: number) => (i + n < len ? source[i + n] : '');
  const eat = ()  => { out.push(source[i++]); };
  const skip = () => { i++; };

  while (i < len) {
    switch (state) {

      // ── normal code ──────────────────────────────────────────────────────
      case 'normal': {
        // Python triple strings — must be checked before single/double
        if (cfg.hasPythonTripleStrings) {
          if (ch() === '"' && pk(1) === '"' && pk(2) === '"') {
            state = 'tripleDouble'; out.push('"""'); i += 3; break;
          }
          if (ch() === "'" && pk(1) === "'" && pk(2) === "'") {
            state = 'tripleSingle'; out.push("'''"); i += 3; break;
          }
        }

        // Block comment  /* ... */
        if (cfg.hasBlockComment && ch() === '/' && pk(1) === '*') {
          state = 'blockComment'; i += 2; break;
        }

        // Line comment  //  or  #
        if (cfg.lineComment === '//' && ch() === '/' && pk(1) === '/') {
          state = 'lineComment'; i += 2; break;
        }
        if (cfg.lineComment === '#' && ch() === '#') {
          state = 'lineComment'; i += 1; break;
        }

        // String literals
        if (ch() === '"') { state = 'stringDouble'; eat(); break; }
        if (ch() === "'") { state = 'stringSingle'; eat(); break; }
        if (cfg.hasTemplateLiterals && ch() === '`') {
          state = 'templateLiteral'; eat(); break;
        }

        eat();
        break;
      }

      // ── // or # comment — skip until end of line ─────────────────────────
      case 'lineComment': {
        if (ch() === '\n') { state = 'normal'; eat(); }
        else               { skip(); }
        break;
      }

      // ── /* ... */ comment — skip, but preserve newlines for line count ───
      case 'blockComment': {
        if (ch() === '*' && pk(1) === '/') {
          state = 'normal'; i += 2;
        } else {
          if (ch() === '\n') out.push('\n'); // preserve line structure
          skip();
        }
        break;
      }

      // ── "..." string ──────────────────────────────────────────────────────
      case 'stringDouble': {
        if (ch() === '\\') {
          eat(); if (i < len) eat(); // consume escape sequence
        } else if (ch() === '"') {
          eat(); state = 'normal';
        } else {
          eat();
        }
        break;
      }

      // ── '...' string ──────────────────────────────────────────────────────
      case 'stringSingle': {
        if (ch() === '\\') {
          eat(); if (i < len) eat();
        } else if (ch() === "'") {
          eat(); state = 'normal';
        } else {
          eat();
        }
        break;
      }

      // ── `...` template literal ────────────────────────────────────────────
      // Treated as opaque: ${...} inner expressions are NOT parsed, so
      // comments inside ${} will NOT be removed (safe, not broken).
      case 'templateLiteral': {
        if (ch() === '\\') {
          eat(); if (i < len) eat();
        } else if (ch() === '`') {
          eat(); state = 'normal';
        } else {
          eat();
        }
        break;
      }

      // ── """...""" (Python) ─────────────────────────────────────────────────
      case 'tripleDouble': {
        if (ch() === '"' && pk(1) === '"' && pk(2) === '"') {
          out.push('"""'); i += 3; state = 'normal';
        } else {
          eat();
        }
        break;
      }

      // ── '''...''' (Python) ─────────────────────────────────────────────────
      case 'tripleSingle': {
        if (ch() === "'" && pk(1) === "'" && pk(2) === "'") {
          out.push("'''"); i += 3; state = 'normal';
        } else {
          eat();
        }
        break;
      }
    }
  }

  return postProcess(out.join(''));
}

// Trim trailing whitespace per line and collapse consecutive blank lines to 1.
function postProcess(src: string): string {
  const lines = src.split('\n');
  const result: string[] = [];
  let blankRun = 0;

  for (const raw of lines) {
    const line = raw.trimEnd();
    if (line.length === 0) {
      blankRun++;
      if (blankRun <= 1) result.push('');
    } else {
      blankRun = 0;
      result.push(line);
    }
  }

  // Strip leading / trailing blank lines added by the cleanup
  while (result.length > 0 && result[0] === '') result.shift();
  while (result.length > 0 && result[result.length - 1] === '') result.pop();

  return result.join('\n');
}
