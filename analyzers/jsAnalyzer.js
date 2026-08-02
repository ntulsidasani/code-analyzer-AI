const { ESLint } = require('eslint');

/**
 * Runs ESLint on a JS code string and returns normalized issues.
 * Uses a self-contained rule set (no project .eslintrc needed) so it
 * works on arbitrary pasted snippets.
 */
async function analyzeJS(code) {
  const eslint = new ESLint({
    useEslintrc: false,
    overrideConfig: {
      parserOptions: {
        ecmaVersion: 2021,
        sourceType: 'module',
      },
      env: {
        browser: true,
        node: true,
        es2021: true,
      },
      rules: {
        // Correctness — things that are very likely actual bugs
        'no-undef': 'error',
        'no-unused-vars': 'warn',
        'no-unreachable': 'error',
        'no-dupe-keys': 'error',
        'no-dupe-args': 'error',
        'no-const-assign': 'error',
        'no-fallthrough': 'warn',
        'no-func-assign': 'error',
        'use-isnan': 'error',
        'valid-typeof': 'error',
        // Style / maintainability
        eqeqeq: 'warn',
        'no-var': 'warn',
        'prefer-const': 'warn',
        semi: ['warn', 'always'],
      },
    },
  });

  let results;
  try {
    results = await eslint.lintText(code, { filePath: 'snippet.js' });
  } catch (err) {
    // ESLint throws on unparseable code — treat that as a single syntax error
    return [
      {
        line: err.lineNumber || 1,
        column: err.column || 1,
        severity: 'error',
        type: 'syntax-error',
        message: err.message,
      },
    ];
  }

  const issues = [];
  for (const fileResult of results) {
    for (const msg of fileResult.messages) {
      issues.push({
        line: msg.line || 1,
        column: msg.column || 1,
        severity: msg.severity === 2 ? 'error' : 'warning',
        type: msg.ruleId || 'syntax-error',
        message: msg.message,
      });
    }
  }
  return issues;
}

module.exports = { analyzeJS };
