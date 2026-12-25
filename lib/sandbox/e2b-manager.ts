import { Sandbox } from 'e2b';
import { buildRunnableViteFiles } from '@/lib/sandbox/project-builder';

const APP_DIR = '/home/user/app';
const DEV_PORT = 5173;

function requireE2BKey() {
  if (!process.env.E2B_API_KEY) {
    throw new Error(
      'Missing E2B_API_KEY. Get a free key at https://e2b.dev/dashboard and add E2B_API_KEY to w3b4w3b/.env'
    );
  }
}

export async function createCloudSandbox(
  files: Record<string, string>,
  dependencies: Record<string, string>
): Promise<{ sandboxId: string; previewUrl: string }> {
  requireE2BKey();

  const template = process.env.E2B_TEMPLATE_ID || undefined;
  const sandbox = template
    ? await Sandbox.create(template, { timeoutMs: 15 * 60 * 1000 })
    : await Sandbox.create({ timeoutMs: 15 * 60 * 1000 });

  await sandbox.commands.run(`mkdir -p ${APP_DIR}/src`);

  const projectFiles = buildRunnableViteFiles(files, dependencies);
  await sandbox.files.write(
    Object.entries(projectFiles).map(([relPath, data]) => ({
      path: `${APP_DIR}/${relPath}`,
      data,
    }))
  );

  // Install dependencies if not already pre-baked in template
  const hasNodeModules = await sandbox.commands.run(
    `test -d ${APP_DIR}/node_modules && echo yes || echo no`
  );
  if (hasNodeModules.stdout.trim() !== 'yes') {
    const install = await sandbox.commands.run('npm install --no-audit --no-fund', {
      cwd: APP_DIR,
      timeoutMs: 180_000,
    });
    if (install.exitCode !== 0) {
      throw new Error(`Sandbox npm install failed: ${install.stderr || install.stdout}`);
    }
  }

  // Launch Vite dev server in background
  await sandbox.commands.run('npx vite --host 0.0.0.0 --port 5173', {
    cwd: APP_DIR,
    background: true,
  });

  // Wait briefly for Vite to listen on port 5173
  await sandbox.commands.run(
    `for i in $(seq 1 20); do curl -s http://127.0.0.1:${DEV_PORT} >/dev/null && break; sleep 0.5; done`
  );

  const host = sandbox.getHost(DEV_PORT);
  return {
    sandboxId: sandbox.sandboxId,
    previewUrl: `https://${host}`,
  };
}

export async function syncFilesToSandbox(
  sandboxId: string,
  files: Record<string, string>,
  dependencies: Record<string, string>,
  reinstallDeps = false
): Promise<{ sandboxId: string; previewUrl: string }> {
  requireE2BKey();

  const sandbox = await Sandbox.connect(sandboxId);
  const projectFiles = buildRunnableViteFiles(files, dependencies);

  await sandbox.files.write(
    Object.entries(projectFiles).map(([relPath, data]) => ({
      path: `${APP_DIR}/${relPath}`,
      data,
    }))
  );

  if (reinstallDeps) {
    await sandbox.commands.run('npm install --no-audit --no-fund', {
      cwd: APP_DIR,
      timeoutMs: 120_000,
    });
  }

  const host = sandbox.getHost(DEV_PORT);
  return {
    sandboxId: sandbox.sandboxId,
    previewUrl: `https://${host}`,
  };
}

export async function runSandboxTypecheck(
  sandboxId: string
): Promise<{ ok: boolean; output: string }> {
  requireE2BKey();

  const sandbox = await Sandbox.connect(sandboxId);
  const res = await sandbox.commands.run('npx tsc --noEmit', {
    cwd: APP_DIR,
    timeoutMs: 60_000,
  });

  return {
    ok: res.exitCode === 0,
    output: [res.stdout, res.stderr].filter(Boolean).join('\n').trim() || 'No TypeScript errors.',
  };
}

export async function runSandboxCommand(
  sandboxId: string,
  command: string
): Promise<{ exitCode: number; stdout: string; stderr: string }> {
  requireE2BKey();

  const sandbox = await Sandbox.connect(sandboxId);
  const res = await sandbox.commands.run(command, {
    cwd: APP_DIR,
    timeoutMs: 60_000,
  });

  return {
    exitCode: res.exitCode,
    stdout: res.stdout,
    stderr: res.stderr,
  };
}

export async function killCloudSandbox(sandboxId: string): Promise<void> {
  requireE2BKey();
  const sandbox = await Sandbox.connect(sandboxId);
  await sandbox.kill();
}
