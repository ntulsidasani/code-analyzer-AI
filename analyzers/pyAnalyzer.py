"""
Static analyzer for Python snippets.
Reads source code from stdin, writes a JSON array of issues to stdout.

Uses:
  - ast.parse()  -> catches syntax errors (always available, no install needed)
  - pyflakes     -> catches undefined names, unused imports/vars, etc.
                    (pip install pyflakes; script degrades gracefully if missing)
"""
import ast
import json
import sys


def check_syntax(code):
    """Returns a list with a single issue dict if there's a syntax error, else []."""
    try:
        ast.parse(code)
        return []
    except SyntaxError as e:
        return [{
            "line": e.lineno or 1,
            "column": (e.offset or 1),
            "severity": "error",
            "type": "syntax-error",
            "message": str(e.msg),
        }]


def check_pyflakes(code):
    """Runs pyflakes if available. Returns [] if the package isn't installed
    or if there's already a syntax error (pyflakes can't run on broken code)."""
    try:
        from pyflakes.api import check
        from pyflakes.reporter import Reporter
    except ImportError:
        return []

    import io
    out = io.StringIO()
    err = io.StringIO()
    reporter = Reporter(out, err)

    try:
        check(code, "snippet.py", reporter)
    except Exception:
        return []

    issues = []
    for line in out.getvalue().splitlines():
        # pyflakes format: "snippet.py:LINE:COL: message"
        parts = line.split(":", 3)
        if len(parts) < 4:
            continue
        _, lineno, col, message = parts
        try:
            issues.append({
                "line": int(lineno),
                "column": int(col),
                "severity": "warning",
                "type": "pyflakes",
                "message": message.strip(),
            })
        except ValueError:
            continue
    return issues


def main():
    code = sys.stdin.read()

    syntax_issues = check_syntax(code)
    if syntax_issues:
        # No point running further checks on code that doesn't parse
        print(json.dumps(syntax_issues))
        return

    issues = check_pyflakes(code)
    print(json.dumps(issues))


if __name__ == "__main__":
    main()
