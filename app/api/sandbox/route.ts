import {
  createCloudSandbox,
  killCloudSandbox,
  runSandboxTypecheck,
  syncFilesToSandbox,
} from '@/lib/sandbox/e2b-manager';

export const maxDuration = 180;

export async function GET() {
  return Response.json({
    e2bConfigured: Boolean(process.env.E2B_API_KEY),
    vercelConfigured: Boolean(process.env.VERCEL_TOKEN),
    githubConfigured: Boolean(process.env.GITHUB_TOKEN),
  });
}

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as {
      action: 'create' | 'sync' | 'verify' | 'kill';
      sandboxId?: string;
      files?: Record<string, string>;
      dependencies?: Record<string, string>;
      reinstallDeps?: boolean;
    };

    switch (body.action) {
      case 'create': {
        if (!body.files || !body.dependencies) {
          return Response.json({ error: 'files and dependencies are required' }, { status: 400 });
        }
        const created = await createCloudSandbox(body.files, body.dependencies);
        return Response.json(created);
      }

      case 'sync': {
        if (!body.sandboxId || !body.files || !body.dependencies) {
          return Response.json(
            { error: 'sandboxId, files, and dependencies are required' },
            { status: 400 }
          );
        }
        const synced = await syncFilesToSandbox(
          body.sandboxId,
          body.files,
          body.dependencies,
          Boolean(body.reinstallDeps)
        );
        return Response.json(synced);
      }

      case 'verify': {
        if (!body.sandboxId) {
          return Response.json({ error: 'sandboxId is required' }, { status: 400 });
        }
        const result = await runSandboxTypecheck(body.sandboxId);
        return Response.json(result);
      }

      case 'kill': {
        if (!body.sandboxId) {
          return Response.json({ error: 'sandboxId is required' }, { status: 400 });
        }
        await killCloudSandbox(body.sandboxId);
        return Response.json({ ok: true });
      }

      default:
        return Response.json({ error: 'Unsupported action' }, { status: 400 });
    }
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Sandbox error';
    return Response.json({ error: message }, { status: 500 });
  }
}
