import { buildRunnableViteFiles } from '@/lib/sandbox/project-builder';

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as {
      repoName?: string;
      isPrivate?: boolean;
      files?: Record<string, string>;
      dependencies?: Record<string, string>;
      token?: string;
    };

    const githubToken = body.token?.trim() || process.env.GITHUB_TOKEN;
    if (!githubToken) {
      return Response.json(
        {
          error:
            'Missing GITHUB_TOKEN. Add GITHUB_TOKEN to w3b4w3b/.env or paste a GitHub Personal Access Token (repo scope).',
        },
        { status: 400 }
      );
    }

    if (!body.files || !body.dependencies) {
      return Response.json({ error: 'files and dependencies are required' }, { status: 400 });
    }

    const repoName =
      (body.repoName || 'w3b4w3b-app')
        .toLowerCase()
        .replace(/[^a-z0-9-_]/g, '-')
        .replace(/-+/g, '-')
        .replace(/^-|-$/g, '') || 'w3b4w3b-app';

    const headers = {
      Authorization: `Bearer ${githubToken}`,
      Accept: 'application/vnd.github+json',
      'Content-Type': 'application/json',
      'X-GitHub-Api-Version': '2022-11-28',
    };

    // 1. Create repository
    const createRes = await fetch('https://api.github.com/user/repos', {
      method: 'POST',
      headers,
      body: JSON.stringify({
        name: repoName,
        private: Boolean(body.isPrivate),
        auto_init: true,
        description: 'Generated with AI UI Builder',
      }),
    });

    const repoData = (await createRes.json()) as {
      full_name?: string;
      html_url?: string;
      default_branch?: string;
      message?: string;
    };

    if (!createRes.ok || !repoData.full_name) {
      return Response.json(
        { error: repoData.message || `GitHub repo creation failed (${createRes.status})` },
        { status: createRes.status }
      );
    }

    const viteFiles = buildRunnableViteFiles(body.files, body.dependencies, repoName);

    // 2. Push each file cleanly via GitHub Contents API
    for (const [filePath, content] of Object.entries(viteFiles)) {
      const encoded = Buffer.from(content, 'utf-8').toString('base64');
      const putRes = await fetch(
        `https://api.github.com/repos/${repoData.full_name}/contents/${filePath}`,
        {
          method: 'PUT',
          headers,
          body: JSON.stringify({
            message: `Add ${filePath}`,
            content: encoded,
            branch: repoData.default_branch || 'main',
          }),
        }
      );

      if (!putRes.ok) {
        const errBody = (await putRes.json()) as { message?: string };
        return Response.json(
          { error: `Failed to push ${filePath}: ${errBody.message || putRes.status}` },
          { status: putRes.status }
        );
      }
    }

    return Response.json({
      repoUrl: repoData.html_url,
      fullName: repoData.full_name,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'GitHub push failed';
    return Response.json({ error: message }, { status: 500 });
  }
}
