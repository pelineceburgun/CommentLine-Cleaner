import * as assert from 'assert';
import { removeComments } from '../cleaner';

let passed = 0;
let failed = 0;

function test(name: string, fn: () => void): void {
  try {
    fn();
    console.log(`  ✓ ${name}`);
    passed++;
  } catch (e: any) {
    console.error(`  ✗ ${name}`);
    console.error(`    ${e.message}`);
    failed++;
  }
}

function eq(actual: string, expected: string): void {
  assert.strictEqual(actual, expected,
    `\nExpected: ${JSON.stringify(expected)}\nActual:   ${JSON.stringify(actual)}`);
}

// ── JavaScript / TypeScript ───────────────────────────────────────────────────

console.log('\nJavaScript / TypeScript');

test('removes inline line comment', () => {
  eq(removeComments('const x = 1; // set x', 'javascript'), 'const x = 1;');
});

test('removes full-line comment', () => {
  eq(removeComments('// this is useless\nconst x = 1;', 'javascript'), 'const x = 1;');
});

test('removes block comment', () => {
  eq(removeComments('const x = /* inline */ 42;', 'javascript'), 'const x =  42;');
});

test('removes multi-line block comment', () => {
  const src = '/* header\n   comment */\nconst x = 1;';
  eq(removeComments(src, 'javascript'), 'const x = 1;');
});

test('preserves URL inside double-quoted string', () => {
  eq(removeComments('const u = "https://example.com";', 'javascript'),
                    'const u = "https://example.com";');
});

test('preserves URL inside single-quoted string', () => {
  eq(removeComments("const u = 'https://example.com';", 'javascript'),
                    "const u = 'https://example.com';");
});

test('preserves // inside template literal', () => {
  eq(removeComments('const u = `https://example.com`;', 'typescript'),
                    'const u = `https://example.com`;');
});

test('preserves escaped quote inside string', () => {
  eq(removeComments('const s = "say \\"hi\\""; // greet', 'javascript'),
                    'const s = "say \\"hi\\"";');
});

test('removes comment after string containing //', () => {
  eq(removeComments('fetch("https://api.com"); // call', 'javascript'),
                    'fetch("https://api.com");');
});

test('removes JSDoc block comment', () => {
  const src = '/**\n * @param x\n */\nfunction f(x) {}';
  eq(removeComments(src, 'javascript'), 'function f(x) {}');
});

test('collapses multiple comment-only lines into none', () => {
  const src = '// a\n// b\n// c\nconst x = 1;';
  eq(removeComments(src, 'javascript'), 'const x = 1;');
});

test('preserves intentional blank line between code blocks', () => {
  const src = 'const a = 1;\n\nconst b = 2;';
  eq(removeComments(src, 'javascript'), 'const a = 1;\n\nconst b = 2;');
});

// ── Python ────────────────────────────────────────────────────────────────────

console.log('\nPython');

test('removes # comment', () => {
  eq(removeComments('x = 1  # set x', 'python'), 'x = 1');
});

test('removes full-line # comment', () => {
  eq(removeComments('# header\nx = 1', 'python'), 'x = 1');
});

test('preserves # inside double-quoted string', () => {
  eq(removeComments('s = "hello #world"', 'python'), 's = "hello #world"');
});

test('preserves # inside single-quoted string', () => {
  eq(removeComments("s = 'hello #world'", 'python'), "s = 'hello #world'");
});

test('preserves triple-double-quoted string', () => {
  const src = 'x = """hello\nworld"""';
  eq(removeComments(src, 'python'), src);
});

test('preserves triple-single-quoted string', () => {
  const src = "x = '''hello\nworld'''";
  eq(removeComments(src, 'python'), src);
});

test('removes # comment after triple-quoted string', () => {
  eq(removeComments('x = """val""" # note', 'python'), 'x = """val"""');
});

test('does NOT treat # inside triple string as comment', () => {
  eq(removeComments('x = """a # not a comment"""', 'python'),
                    'x = """a # not a comment"""');
});

// ── Java ──────────────────────────────────────────────────────────────────────

console.log('\nJava');

test('removes // comment', () => {
  eq(removeComments('int x = 1; // declare', 'java'), 'int x = 1;');
});

test('removes /* */ comment', () => {
  eq(removeComments('/* license */\npublic class Foo {}', 'java'), 'public class Foo {}');
});

// ── C++ ───────────────────────────────────────────────────────────────────────

console.log('\nC++');

test('removes // comment', () => {
  eq(removeComments('int x = 1; // init', 'cpp'), 'int x = 1;');
});

test('removes /* */ comment', () => {
  eq(removeComments('int x = /* default */ 0;', 'cpp'), 'int x =  0;');
});

// ── Summary ───────────────────────────────────────────────────────────────────

console.log(`\n${passed + failed} tests: ${passed} passed, ${failed} failed\n`);
if (failed > 0) process.exit(1);
