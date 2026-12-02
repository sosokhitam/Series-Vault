import { execSync } from 'node:child_process';
import { resolve } from 'node:path';

export default async function globalTeardown() {
  if (process.env.QA_AUTO_CLEANUP !== 'yes') {
    return;
  }

  const backendDir = resolve(process.cwd(), '..', 'backend');
  execSync('npm run cleanup:qa', {
    cwd: backendDir,
    env: {
      ...process.env,
      QA_CLEANUP_CONFIRM: 'yes'
    },
    shell: true,
    stdio: 'inherit'
  });
}
