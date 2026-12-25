import { buildRunnableViteFiles } from '@/lib/sandbox/project-builder';

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as {
      projectName?: string;
      files?: Record<string, string>;
      dependencies?: Record<string, string>;
      token?: string;
    };

    const vercelToken = body.token?.trim() || process.env.VERCEL_TOKEN;
    if (!vercelToken) {
      return Response.json(
        {
          error:
            'Missing VERCEL_TOKEN. Add VERCEL_TOKEN to w3b4w3b/.env or paste a token from https://vercel.com/account/tokens',
        },
        { status: 400 }
      );
    }

    if (!body.files || !body.dependencies) {
      return Response.json({ error: 'files and dependencies are required' }, { status: 400 });
    }

    const safeName =
      (body.projectName || 'w3b4w3b-app')
        .toLowerCase()
        .replace(/[^a-z0-9-]/g, '-')
        .replace(/-+/g, '-')
        .replace(/^-|-$/g, '') || 'w3b4w3b-app';

    const viteFiles = buildRunnableViteFiles(body.files, body.dependencies, safeName);

    const payload = {
      name: safeName,
      files: Object.entries(viteFiles).map(([file, data]) => ({
        file,
        data,
      })),
      projectSettings: {
        framework: 'vite',
        buildCommand: 'npm run build',
        outputDirectory: 'dist',
        installCommand: 'npm install',
      },
      target: 'production',
    };

    const res = await fetch('https://api.vercel.com/v13/deployments', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${vercelToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });

    const data = (await res.json()) as {
      id?: string;
      url?: string;
      inspectorUrl?: string;
      readyState?: string;
      error?: { message?: string };
    };

    if (!res.ok) {
      return Response.json(
        { error: data.error?.message || `Vercel API error (${res.status})` },
        { status: res.status }
      );
    }

    return Response.json({
      id: data.id,
      url: data.url ? `https://${data.url}` : null,
      inspectorUrl: data.inspectorUrl || null,
      readyState: data.readyState || 'BUILDING',
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Vercel deploy failed';
    return Response.json({ error: message }, { status: 500 });
  }
}
