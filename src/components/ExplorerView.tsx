import { useMemo, useState } from 'react';
import { FileCode2, FileText, Search, Terminal, Settings2 } from 'lucide-react';
import { FILE_GROUPS, PROJECT_FILES, type ProjectFile } from '../data/projectFiles';
import { CodeViewer } from './CodeViewer';

function groupIcon(group: ProjectFile['group']) {
  switch (group) {
    case 'Source':
    case 'Tests':
      return <FileCode2 className="h-3.5 w-3.5 shrink-0 text-slate-400" />;
    case 'Configuration':
      return <Settings2 className="h-3.5 w-3.5 shrink-0 text-slate-400" />;
    case 'Tooling & CI':
      return <Terminal className="h-3.5 w-3.5 shrink-0 text-slate-400" />;
    default:
      return <FileText className="h-3.5 w-3.5 shrink-0 text-slate-400" />;
  }
}

export function ExplorerView() {
  const [selectedPath, setSelectedPath] = useState<string>(PROJECT_FILES[0].path);
  const [filterText, setFilterText] = useState('');

  const filteredFiles = useMemo(() => {
    const q = filterText.trim().toLowerCase();
    if (!q) return PROJECT_FILES;
    return PROJECT_FILES.filter(
      (f) => f.path.toLowerCase().includes(q) || f.summary.toLowerCase().includes(q)
    );
  }, [filterText]);

  const activeFile = useMemo(
    () => PROJECT_FILES.find((f) => f.path === selectedPath) ?? PROJECT_FILES[0],
    [selectedPath]
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 border-b border-slate-200 pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900 text-balance">
            Java 21 Maven project explorer
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Browse every source, test, configuration, IntelliJ IDEA, and CI file included in the downloadable archive.
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs text-slate-500 whitespace-nowrap shrink-0 tabular-nums">
          <span>20 files</span>
          <span aria-hidden="true">·</span>
          <span>JDK 21 LTS</span>
          <span aria-hidden="true">·</span>
          <span>Zero runtime dependencies</span>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[276px_minmax(0,1fr)] lg:items-start">
        <aside className="overflow-hidden rounded-lg border border-slate-200 bg-white">
          <div className="border-b border-slate-200 p-3">
            <label className="relative block">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={filterText}
                onChange={(e) => setFilterText(e.target.value)}
                placeholder="Filter files..."
                aria-label="Filter project files"
                className="w-full rounded-md border border-slate-200 bg-slate-50 py-1.5 pl-8 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:bg-white focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600/20"
              />
            </label>
          </div>

          <div className="max-h-[580px] overflow-y-auto p-2">
            {filteredFiles.length === 0 ? (
              <div className="px-3 py-8 text-center text-xs text-slate-500">
                No files match &ldquo;{filterText}&rdquo;.
              </div>
            ) : (
              FILE_GROUPS.map((group) => {
                const items = filteredFiles.filter((f) => f.group === group);
                if (items.length === 0) return null;
                return (
                  <div key={group} className="mb-3 last:mb-0">
                    <div className="px-2.5 py-1 text-[11px] font-medium text-slate-500">
                      {group}
                    </div>
                    <ul className="space-y-0.5">
                      {items.map((file) => {
                        const isActive = file.path === activeFile.path;
                        return (
                          <li key={file.path}>
                            <button
                              type="button"
                              onClick={() => setSelectedPath(file.path)}
                              className={`flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-left text-xs transition-colors ${
                                isActive
                                  ? 'bg-blue-50 font-medium text-blue-800'
                                  : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
                              }`}
                            >
                              {groupIcon(file.group)}
                              <span className="truncate font-mono text-[12px]">{file.name}</span>
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                );
              })
            )}
          </div>
        </aside>

        <div className="min-w-0">
          <CodeViewer
            filename={activeFile.path}
            language={activeFile.language}
            content={activeFile.content}
            subtitle={activeFile.summary}
            maxHeightClass="max-h-[640px]"
          />
        </div>
      </div>
    </div>
  );
}
