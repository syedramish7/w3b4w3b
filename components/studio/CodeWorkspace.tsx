'use client';

import React from 'react';
import Editor from '@monaco-editor/react';
import { FileCode2 } from 'lucide-react';

interface CodeWorkspaceProps {
  files: Record<string, string>;
  activeFile: string;
  onSelectFile: (path: string) => void;
  onChangeFile: (path: string, content: string) => void;
}

function getLanguage(path: string): string {
  if (path.endsWith('.tsx') || path.endsWith('.ts')) return 'typescript';
  if (path.endsWith('.jsx') || path.endsWith('.js')) return 'javascript';
  if (path.endsWith('.css')) return 'css';
  if (path.endsWith('.json')) return 'json';
  if (path.endsWith('.html')) return 'html';
  return 'plaintext';
}

export function CodeWorkspace({
  files,
  activeFile,
  onSelectFile,
  onChangeFile,
}: CodeWorkspaceProps) {
  const filePaths = Object.keys(files).sort();
  const currentPath = files[activeFile] !== undefined ? activeFile : filePaths[0] || '/App.tsx';

  return (
    <div className="flex flex-col md:flex-row h-full bg-zinc-950">
      {/* Horizontal scrollable file strip on mobile; sidebar on tablet/desktop */}
      <aside className="md:w-52 shrink-0 border-b md:border-b-0 md:border-r border-zinc-800 bg-zinc-950/90 overflow-x-auto md:overflow-y-auto p-2 flex md:flex-col gap-1 md:space-y-0.5">
        <div className="hidden md:block px-2 py-1.5 text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
          Files ({filePaths.length})
        </div>
        {filePaths.map((path) => {
          const isActive = path === currentPath;
          return (
            <button
              key={path}
              type="button"
              onClick={() => onSelectFile(path)}
              className={`shrink-0 md:w-full flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-left text-xs font-mono transition-colors ${
                isActive
                  ? 'bg-indigo-500/15 text-indigo-300 border border-indigo-500/30'
                  : 'text-zinc-400 hover:text-zinc-200 hover:bg-zinc-900 border border-transparent'
              }`}
            >
              <FileCode2 className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{path}</span>
            </button>
          );
        })}
      </aside>

      <div className="flex-1 min-w-0 min-h-0 flex flex-col">
        <div className="px-3 py-1.5 border-b border-zinc-800 bg-zinc-900/60 text-xs font-mono text-zinc-300 truncate">
          {currentPath}
        </div>
        <div className="flex-1 min-h-0">
          <Editor
            height="100%"
            theme="vs-dark"
            path={currentPath}
            language={getLanguage(currentPath)}
            value={files[currentPath] ?? ''}
            onChange={(value) => {
              if (value !== undefined) {
                onChangeFile(currentPath, value);
              }
            }}
            options={{
              minimap: { enabled: false },
              fontSize: 13,
              tabSize: 2,
              wordWrap: 'on',
              scrollBeyondLastLine: false,
              automaticLayout: true,
            }}
          />
        </div>
      </div>
    </div>
  );
}
