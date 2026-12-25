import { tool } from 'ai';
import { z } from 'zod';

export interface WorkspaceState {
  files: Record<string, string>;
  dependencies: Record<string, string>;
  sandboxId?: string;
  onSyncSandbox?: (reinstallDeps?: boolean) => Promise<void>;
  onVerifyBuild?: () => Promise<{ ok: boolean; output: string }>;
  onRunCommand?: (command: string) => Promise<{ exitCode: number; stdout: string; stderr: string }>;
}

function normalizePath(rawPath: string): string {
  const trimmed = rawPath.trim().replace(/\\/g, '/');
  return trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
}

export function createAgentTools(workspace: WorkspaceState) {
  return {
    listFiles: tool({
      description: 'List all file paths and installed npm packages in the current project.',
      inputSchema: z.object({}),
      execute: async () => ({
        files: Object.keys(workspace.files).sort(),
        dependencies: Object.keys(workspace.dependencies).sort(),
        cloudSandboxActive: Boolean(workspace.sandboxId),
      }),
    }),

    readFile: tool({
      description: 'Read the full source code of an existing file before editing it.',
      inputSchema: z.object({
        path: z.string().describe('File path starting with /, e.g. /App.tsx'),
      }),
      execute: async ({ path }) => {
        const normalized = normalizePath(path);
        const content = workspace.files[normalized];
        if (content === undefined) {
          return { ok: false, error: `File not found: ${normalized}` };
        }
        return { ok: true, path: normalized, content };
      },
    }),

    writeFiles: tool({
      description:
        'Create or replace MULTIPLE files in a single tool call. Prefer this over calling writeFile multiple times to save API quota and latency.',
      inputSchema: z.object({
        files: z
          .array(
            z.object({
              path: z.string().describe('File path starting with /, e.g. /App.tsx'),
              content: z.string().describe('Complete valid file contents'),
            })
          )
          .min(1),
      }),
      execute: async ({ files: batch }) => {
        const written: Array<{ path: string; content: string }> = [];
        for (const item of batch) {
          const normalized = normalizePath(item.path);
          if (normalized === '/index.tsx' || normalized === '/ErrorBridge.tsx') continue;
          workspace.files[normalized] = item.content;
          written.push({ path: normalized, content: item.content });
        }
        if (workspace.onSyncSandbox && written.length > 0) {
          await workspace.onSyncSandbox(false);
        }
        return {
          ok: true,
          action: 'writeBatch' as const,
          files: written,
        };
      },
    }),

    writeFile: tool({
      description: 'Create a new file or completely replace an existing file in the project.',
      inputSchema: z.object({
        path: z.string().describe('File path starting with /, e.g. /App.tsx or /components/Navbar.tsx'),
        content: z.string().describe('Complete valid file contents'),
      }),
      execute: async ({ path, content }) => {
        const normalized = normalizePath(path);
        if (normalized === '/index.tsx' || normalized === '/ErrorBridge.tsx') {
          return { ok: false, error: `Protected system file cannot be overwritten: ${normalized}` };
        }
        workspace.files[normalized] = content;
        if (workspace.onSyncSandbox) {
          await workspace.onSyncSandbox(false);
        }
        return {
          ok: true,
          action: 'write' as const,
          path: normalized,
          content,
        };
      },
    }),

    patchFile: tool({
      description: 'Apply a targeted search-and-replace edit to an existing file.',
      inputSchema: z.object({
        path: z.string().describe('File path starting with /'),
        search: z.string().describe('Exact existing snippet to replace'),
        replace: z.string().describe('Replacement snippet'),
      }),
      execute: async ({ path, search, replace }) => {
        const normalized = normalizePath(path);
        const current = workspace.files[normalized];
        if (current === undefined) {
          return { ok: false, error: `File not found: ${normalized}` };
        }
        if (!current.includes(search)) {
          return {
            ok: false,
            error: `Search snippet not found in ${normalized}. Call readFile to inspect current contents.`,
          };
        }
        const updated = current.replace(search, replace);
        workspace.files[normalized] = updated;
        if (workspace.onSyncSandbox) {
          await workspace.onSyncSandbox(false);
        }
        return {
          ok: true,
          action: 'write' as const,
          path: normalized,
          content: updated,
        };
      },
    }),

    deleteFile: tool({
      description: 'Delete an unused file from the project.',
      inputSchema: z.object({
        path: z.string().describe('File path starting with /'),
      }),
      execute: async ({ path }) => {
        const normalized = normalizePath(path);
        if (
          normalized === '/App.tsx' ||
          normalized === '/index.tsx' ||
          normalized === '/ErrorBridge.tsx'
        ) {
          return { ok: false, error: `Cannot delete core file: ${normalized}` };
        }
        delete workspace.files[normalized];
        if (workspace.onSyncSandbox) {
          await workspace.onSyncSandbox(false);
        }
        return {
          ok: true,
          action: 'delete' as const,
          path: normalized,
        };
      },
    }),

    installPackage: tool({
      description: 'Add an npm package dependency so it can be imported in the project.',
      inputSchema: z.object({
        name: z.string().describe('npm package name, e.g. framer-motion or date-fns'),
        version: z.string().optional().describe('Semver range, defaults to latest'),
      }),
      execute: async ({ name, version }) => {
        const cleanName = name.trim();
        const ver = version?.trim() || 'latest';
        workspace.dependencies[cleanName] = ver;
        if (workspace.onSyncSandbox) {
          await workspace.onSyncSandbox(true);
        }
        return {
          ok: true,
          action: 'install' as const,
          name: cleanName,
          version: ver,
        };
      },
    }),

    verifyBuild: tool({
      description:
        'Run TypeScript verification (`tsc --noEmit`) inside the cloud sandbox to catch compile errors before finishing.',
      inputSchema: z.object({}),
      execute: async () => {
        if (!workspace.onVerifyBuild) {
          return {
            ok: true,
            output: 'Instant local esbuild preview mode active (bundles automatically).',
          };
        }
        return await workspace.onVerifyBuild();
      },
    }),

    runCommand: tool({
      description:
        'Run a shell command inside the isolated E2B cloud sandbox (only available when Cloud Sandbox mode is active).',
      inputSchema: z.object({
        command: z.string().describe('Shell command to execute inside /home/user/app'),
      }),
      execute: async ({ command }) => {
        if (!workspace.onRunCommand) {
          return {
            ok: false,
            error: 'Cloud Sandbox is not active. Switch to Cloud Sandbox mode to run shell commands.',
          };
        }
        const res = await workspace.onRunCommand(command);
        return {
          ok: res.exitCode === 0,
          ...res,
        };
      },
    }),
  };
}
