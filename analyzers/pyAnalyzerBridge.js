const { spawn } = require('child_process');
const path = require('path');

const SCRIPT_PATH = path.join(__dirname, 'pyAnalyzer.py');

/**
 * Runs the Python analyzer script as a subprocess, piping `code` in via
 * stdin and reading the JSON issue list back from stdout.
 */
function analyzePython(code) {
  return new Promise((resolve, reject) => {
    const proc = spawn('python3', [SCRIPT_PATH]);

    let stdout = '';
    let stderr = '';

    proc.stdout.on('data', (chunk) => {
      stdout += chunk;
    });
    proc.stderr.on('data', (chunk) => {
      stderr += chunk;
    });

    proc.on('error', (err) => {
      // e.g. python3 not found on PATH
      reject(new Error(`Failed to start Python analyzer: ${err.message}`));
    });

    proc.on('close', (exitCode) => {
      if (exitCode !== 0 && !stdout) {
        reject(new Error(`Python analyzer exited with code ${exitCode}: ${stderr}`));
        return;
      }
      try {
        resolve(JSON.parse(stdout || '[]'));
      } catch (err) {
        reject(new Error(`Could not parse analyzer output: ${err.message}`));
      }
    });

    proc.stdin.write(code);
    proc.stdin.end();
  });
}

module.exports = { analyzePython };
