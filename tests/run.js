// node tests/run.js                 every test, a few at a time
// node tests/run.js mapping photo   only these
const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');

const AT_ONCE = +process.env.AT_ONCE || 3;
const names = process.argv.slice(2).length
  ? process.argv.slice(2)
  : fs
      .readdirSync(__dirname)
      .filter(f => f.endsWith('.js') && !['lib.js', 'run.js'].includes(f))
      .map(f => f.slice(0, -3));

if (!fs.existsSync(path.join(__dirname, '..', 'dist', 'index.html'))) {
  console.log('dist/index.html is missing. Run build.py first.');
  process.exit(1);
}

function run(name) {
  return new Promise(done => {
    let out = '';
    const p = spawn(process.execPath, [path.join(__dirname, name + '.js')]);
    p.stdout.on('data', d => (out += d));
    p.stderr.on('data', d => (out += d));
    p.on('close', code => {
      const lines = out.trim().split('\n');
      console.log((code ? 'FAIL  ' : 'ok    ') + name.padEnd(14) + lines[lines.length - 1]);
      if (code)
        console.log(
          lines
            .slice(0, -1)
            .filter(l => !l.startsWith('  ok'))
            .join('\n'),
        );
      done(!code);
    });
  });
}

(async () => {
  const todo = [...names],
    results = [];
  await Promise.all(
    Array.from({ length: AT_ONCE }, async () => {
      while (todo.length) results.push(await run(todo.shift()));
    }),
  );
  const failed = results.filter(r => !r).length;
  console.log(failed ? `${failed} of ${results.length} tests failed` : `all ${results.length} tests passed`);
  process.exit(failed ? 1 : 0);
})();
