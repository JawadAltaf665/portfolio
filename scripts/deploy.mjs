// Publishes dist/portfolio/browser to the gh-pages branch, which GitHub Pages serves.
// That branch only ever holds build output, so each deploy replaces it.
import { execFileSync } from 'node:child_process';
import { rmSync, writeFileSync } from 'node:fs';

const site = 'dist/portfolio/browser';
const run = (args, cwd) => execFileSync('git', args, { cwd, encoding: 'utf8' }).trim();

const remote = run(['remote', 'get-url', 'origin']);
const source = run(['rev-parse', '--short', 'HEAD']);

rmSync(`${site}/.git`, { recursive: true, force: true });
writeFileSync(`${site}/.nojekyll`, '');
run(['init', '-q', '-b', 'gh-pages'], site);
run(['config', 'core.autocrlf', 'false'], site);
run(['add', '-A'], site);
run(['commit', '-q', '-m', `Deploy ${source}`], site);
run(['push', '-q', '--force', remote, 'gh-pages'], site);
rmSync(`${site}/.git`, { recursive: true, force: true });
console.log(`Deployed ${source}. GitHub Pages updates in a minute or two.`);
