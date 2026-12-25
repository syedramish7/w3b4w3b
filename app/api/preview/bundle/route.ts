import * as esbuild from 'esbuild';
import path from 'node:path';

function normalizeVfsPath(p: string): string {
  const clean = p.replace(/\\/g, '/');
  return clean.startsWith('/') ? clean : `/${clean}`;
}

function resolveVfsFile(files: Record<string, string>, target: string): string | null {
  const normalized = normalizeVfsPath(target);
  const candidates = [
    normalized,
    `${normalized}.tsx`,
    `${normalized}.ts`,
    `${normalized}.jsx`,
    `${normalized}.js`,
    `${normalized}.css`,
    `${normalized}/index.tsx`,
    `${normalized}/index.ts`,
    `${normalized}/index.jsx`,
    `${normalized}/index.js`,
  ];
  for (const c of candidates) {
    if (Object.prototype.hasOwnProperty.call(files, c)) {
      return c;
    }
  }
  return null;
}

function getPackageRoot(specifier: string): string {
  if (specifier.startsWith('@')) {
    const parts = specifier.split('/');
    return parts.length >= 2 ? `${parts[0]}/${parts[1]}` : specifier;
  }
  return specifier.split('/')[0];
}

function buildImportMap(
  externalSpecs: Set<string>,
  dependencies: Record<string, string>
): Record<string, string> {
  const reactVer = (dependencies.react || '18.3.1').replace(/^[\^~]/, '');
  const reactDomVer = (dependencies['react-dom'] || reactVer).replace(/^[\^~]/, '');

  const imports: Record<string, string> = {
    react: `https://esm.sh/react@${reactVer}`,
    'react/': `https://esm.sh/react@${reactVer}/`,
    'react/jsx-runtime': `https://esm.sh/react@${reactVer}/jsx-runtime`,
    'react/jsx-dev-runtime': `https://esm.sh/react@${reactVer}/jsx-runtime`,
    'react-dom': `https://esm.sh/react-dom@${reactDomVer}?deps=react@${reactVer}`,
    'react-dom/client': `https://esm.sh/react-dom@${reactDomVer}/client?deps=react@${reactVer}`,
    'react-dom/': `https://esm.sh/react-dom@${reactDomVer}/?deps=react@${reactVer}`,
  };

  for (const spec of externalSpecs) {
    if (spec in imports) continue;
    const pkgRoot = getPackageRoot(spec);
    const subpath = spec.slice(pkgRoot.length); // '' or '/subpath'
    const rawVer = dependencies[pkgRoot];
    const verSuffix = rawVer && rawVer !== 'latest' ? `@${rawVer.replace(/^[\^~]/, '')}` : '';
    imports[spec] = `https://esm.sh/${pkgRoot}${verSuffix}${subpath}?deps=react@${reactVer},react-dom@${reactDomVer}`;
  }

  return imports;
}

function escapeInlineScript(code: string): string {
  return code.replace(/<\/script/gi, '<\\/script');
}

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as {
      files?: Record<string, string>;
      dependencies?: Record<string, string>;
    };

    const rawFiles = body.files ?? {};
    const dependencies = body.dependencies ?? {};

    const files: Record<string, string> = {};
    for (const [k, v] of Object.entries(rawFiles)) {
      files[normalizeVfsPath(k)] = v;
    }

    const entryPath = resolveVfsFile(files, '/index.tsx') || resolveVfsFile(files, '/App.tsx');
    if (!entryPath) {
      return Response.json(
        { ok: false, error: 'Missing /index.tsx or /App.tsx entry file.' },
        { status: 400 }
      );
    }

    const collectedCss: string[] = [];
    const externalSpecs = new Set<string>();

    const virtualPlugin: esbuild.Plugin = {
      name: 'virtual-vfs',
      setup(build) {
        build.onResolve({ filter: /.*/ }, (args) => {
          if (args.kind === 'entry-point') {
            return { path: entryPath, namespace: 'vfs' };
          }

          // Handle relative, root (/...), or alias (@/...) imports inside VFS
          if (
            args.path.startsWith('.') ||
            args.path.startsWith('/') ||
            args.path.startsWith('@/')
          ) {
            let target = args.path;
            if (target.startsWith('@/')) {
              target = '/' + target.slice(2);
            } else if (target.startsWith('.')) {
              const importerDir = path.posix.dirname(args.importer || '/');
              target = path.posix.resolve(importerDir, target);
            }

            const resolved = resolveVfsFile(files, target);
            if (!resolved) {
              return {
                errors: [
                  {
                    text: `Cannot find module "${args.path}" imported from "${args.importer}"`,
                  },
                ],
              };
            }
            return { path: resolved, namespace: 'vfs' };
          }

          // Bare npm specifier -> external ESM import via importmap
          externalSpecs.add(args.path);
          return { path: args.path, external: true };
        });

        build.onLoad({ filter: /.*/, namespace: 'vfs' }, (args) => {
          const contents = files[args.path] ?? '';
          if (args.path.endsWith('.css')) {
            // Strip Tailwind v3 directives since Tailwind CDN handles utilities
            const cleaned = contents.replace(/@tailwind\s+[^;]+;/g, '');
            collectedCss.push(cleaned);
            return { contents: '', loader: 'js' };
          }
          if (args.path.endsWith('.json')) {
            return { contents, loader: 'json' };
          }
          const loader: esbuild.Loader = args.path.endsWith('.ts')
            ? 'ts'
            : args.path.endsWith('.jsx')
              ? 'jsx'
              : args.path.endsWith('.js')
                ? 'js'
                : 'tsx';
          return { contents, loader };
        });
      },
    };

    const result = await esbuild.build({
      entryPoints: [entryPath],
      bundle: true,
      write: false,
      format: 'esm',
      jsx: 'automatic',
      target: ['es2020'],
      plugins: [virtualPlugin],
    });

    const jsCode = result.outputFiles[0]?.text ?? '';
    const importMap = buildImportMap(externalSpecs, dependencies);

    const html = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <script src="https://cdn.tailwindcss.com"></script>
    <style>
      html, body, #root { min-height: 100%; margin: 0; }
      ${collectedCss.join('\n')}
    </style>
    <script type="importmap">
      ${JSON.stringify({ imports: importMap }, null, 2)}
    </script>
    <script>
      (function () {
        const post = (payload) => {
          try { window.parent.postMessage(payload, '*'); } catch {}
        };
        ['log', 'warn', 'error'].forEach((level) => {
          const orig = console[level];
          console[level] = function (...args) {
            orig.apply(console, args);
            post({
              type: 'V0_PREVIEW_CONSOLE',
              level,
              message: args.map((a) => {
                if (typeof a === 'string') return a;
                try { return JSON.stringify(a); } catch { return String(a); }
              }).join(' '),
            });
          };
        });
        window.addEventListener('error', (e) => {
          post({
            type: 'V0_PREVIEW_ERROR',
            message: e.message || 'Runtime error',
            stack: e.error && e.error.stack ? e.error.stack : '',
          });
        });
        window.addEventListener('unhandledrejection', (e) => {
          post({
            type: 'V0_PREVIEW_ERROR',
            message: String(e.reason || 'Unhandled promise rejection'),
            stack: '',
          });
        });
      })();
    </script>
  </head>
  <body>
    <div id="root"></div>
    <script type="module">
${escapeInlineScript(jsCode)}
    </script>
  </body>
</html>`;

    return Response.json({ ok: true, html });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to bundle preview';
    return Response.json({ ok: false, error: message }, { status: 200 });
  }
}
