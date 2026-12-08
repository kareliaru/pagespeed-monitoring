import 'dotenv/config';
import { execSync } from 'node:child_process';
import { getProjectUrl } from '../utils/projects.mjs';

const project = process.argv[2] || process.env.PROJECT;

if (!project) {
  console.error('Не передан проект. Пример: npm run pagespeed -- example');
  process.exit(1);
}

const url = getProjectUrl(project);

process.env.PAGE_SPEED_PROJECT = project;
process.env.PAGE_SPEED_URL = url;
process.env.TZ = process.env.TZ || 'Europe/Amsterdam';

try {
  execSync(
    'npx playwright test tests/pagespeed.spec.mjs --reporter=line',
    {
      stdio: 'inherit',
      env: process.env,
      shell: true
    }
  );
} catch (error) {
  process.exit(error.status || 1);
}