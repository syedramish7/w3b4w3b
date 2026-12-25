import { convertToModelMessages, isStepCount, streamText, type UIMessage } from 'ai';
import { google } from '@ai-sdk/google';
import { buildSystemPrompt } from '@/lib/ai/system-prompt';
import { createAgentTools, type WorkspaceState } from '@/lib/ai/tools';
import { STARTER_DEPENDENCIES, STARTER_FILES } from '@/lib/template/starter-files';
import {
  runSandboxCommand,
  runSandboxTypecheck,
  syncFilesToSandbox,
} from '@/lib/sandbox/e2b-manager';

export const maxDuration = 120;

const ALLOWED_MODELS = new Set([
  'gemini-3.5-flash-lite',
  'gemini-3.1-flash-lite',
  'gemini-3-flash-preview',
  'gemini-flash-lite-latest',
  'gemini-3.5-flash',
  'gemini-flash-latest',
]);

export async function POST(req: Request) {
  try {
    const apiKey = process.env.GOOGLE_GENERATIVE_AI_API_KEY?.trim();
    if (!apiKey || apiKey === 'your_gemini_api_key_here') {
      return Response.json(
        {
          error:
            'Missing GOOGLE_GENERATIVE_AI_API_KEY. Add your real Gemini API key to w3b4w3b/.env and restart the dev server.',
        },
        { status: 500 }
      );
    }

    const body = (await req.json()) as {
      messages?: UIMessage[];
      files?: Record<string, string>;
      dependencies?: Record<string, string>;
      model?: string;
      sandboxId?: string | null;
    };

    const uiMessages = body.messages ?? [];
    const selectedModel =
      body.model && ALLOWED_MODELS.has(body.model) ? body.model : 'gemini-3.5-flash-lite';
    const sandboxId =
      body.sandboxId && process.env.E2B_API_KEY ? body.sandboxId : undefined;

    const workspace: WorkspaceState = {
      files: { ...(body.files ?? STARTER_FILES) },
      dependencies: { ...(body.dependencies ?? STARTER_DEPENDENCIES) },
      sandboxId,
    };

    if (sandboxId) {
      workspace.onSyncSandbox = async (reinstallDeps = false) => {
        await syncFilesToSandbox(
          sandboxId,
          workspace.files,
          workspace.dependencies,
          reinstallDeps
        );
      };
      workspace.onVerifyBuild = async () => runSandboxTypecheck(sandboxId);
      workspace.onRunCommand = async (command: string) =>
        runSandboxCommand(sandboxId, command);
    }

    const system = buildSystemPrompt({
      fileTree: Object.keys(workspace.files).sort(),
      installedPackages: Object.keys(workspace.dependencies).sort(),
      cloudSandboxActive: Boolean(sandboxId),
    });

    const modelMessages = await convertToModelMessages(uiMessages);

    const result = streamText({
      model: google(selectedModel),
      system,
      messages: modelMessages,
      tools: createAgentTools(workspace),
      stopWhen: isStepCount(8),
      maxRetries: 1,
    });

    return result.toUIMessageStreamResponse({
      onError: (error) => {
        const msg =
          error instanceof Error
            ? error.message
            : typeof error === 'string'
              ? error
              : 'Unexpected AI streaming error.';
        if (msg.includes('quota') || msg.includes('429') || msg.includes('rate-limit')) {
          return `Quota limit reached for ${selectedModel}. Switch to another model in the top-left dropdown (e.g. gemini-3.5-flash-lite, gemini-3.1-flash-lite, or gemini-3-flash-preview) and try again.`;
        }
        return msg;
      },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unexpected server error';
    return Response.json({ error: message }, { status: 500 });
  }
}
