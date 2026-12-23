import { useState, type ReactNode } from 'react';
import { Check, Copy } from 'lucide-react';
import type { FileLanguage } from '../data/projectFiles';

interface CodeViewerProps {
  filename: string;
  language: FileLanguage;
  content: string;
  subtitle?: string;
  maxHeightClass?: string;
}

const JAVA_KEYWORDS = new Set([
  'package', 'import', 'public', 'private', 'protected', 'final', 'static', 'class',
  'record', 'enum', 'interface', 'extends', 'implements', 'new', 'return', 'if',
  'else', 'for', 'while', 'switch', 'case', 'default', 'break', 'continue', 'try',
  'catch', 'throw', 'throws', 'void', 'int', 'long', 'double', 'boolean', 'char',
  'null', 'true', 'false', 'this', 'super', 'var', 'abstract',
]);

function highlightJavaLine(line: string, lineIndex: number): ReactNode {
  const trimmed = line.trimStart();
  if (trimmed.startsWith('//') || trimmed.startsWith('/*') || trimmed.startsWith('*') || trimmed.startsWith('*/')) {
    return <span className="text-slate-500">{line}</span>;
  }

  const tokens = line.split(/(\s+|[(){}[\].,;<>:=!?&|+\-*/]|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|@[A-Za-z0-9_]+)/);
  return tokens.map((token, idx) => {
    const key = `${lineIndex}-${idx}`;
    if (!token) return null;
    if (token.startsWith('"') || token.startsWith("'")) {
      return <span key={key} className="text-emerald-700">{token}</span>;
    }
    if (token.startsWith('@')) {
      return <span key={key} className="text-amber-700">{token}</span>;
    }
    if (JAVA_KEYWORDS.has(token)) {
      return <span key={key} className="font-medium text-blue-700">{token}</span>;
    }
    if (/^\d[\d_]*(\.\d+)?[LlDdFf]?$/.test(token)) {
      return <span key={key} className="text-indigo-700">{token}</span>;
    }
    return <span key={key}>{token}</span>;
  });
}

function highlightLine(line: string, language: FileLanguage, lineIndex: number): ReactNode {
  if (language === 'java') {
    return highlightJavaLine(line, lineIndex);
  }
  if (language === 'properties' || language === 'bash' || language === 'plain' || language === 'yaml') {
    const trimmed = line.trimStart();
    if (trimmed.startsWith('#')) {
      return <span className="text-slate-500">{line}</span>;
    }
    if (language === 'properties' && line.includes('=')) {
      const eq = line.indexOf('=');
      return (
        <>
          <span className="font-medium text-blue-700">{line.slice(0, eq)}</span>
          <span className="text-slate-500">=</span>
          <span className="text-emerald-700">{line.slice(eq + 1)}</span>
        </>
      );
    }
    if (language === 'yaml' && /^(\s*[A-Za-z0-9_-]+)(:)/.test(line)) {
      const colon = line.indexOf(':');
      return (
        <>
          <span className="font-medium text-blue-700">{line.slice(0, colon)}</span>
          <span className="text-slate-500">:</span>
          <span className="text-slate-800">{line.slice(colon + 1)}</span>
        </>
      );
    }
  }
  if (language === 'xml') {
    const trimmed = line.trimStart();
    if (trimmed.startsWith('<!--')) {
      return <span className="text-slate-500">{line}</span>;
    }
    const parts = line.split(/(<\/?[A-Za-z0-9_.:-]+|\/?>)/);
    return parts.map((part, idx) => {
      if (/^<\/?[A-Za-z0-9_.:-]+$/.test(part) || part === '>' || part === '/>') {
        return <span key={`${lineIndex}-${idx}`} className="text-blue-700">{part}</span>;
      }
      return <span key={`${lineIndex}-${idx}`}>{part}</span>;
    });
  }
  return line;
}

export function CodeViewer({
  filename,
  language,
  content,
  subtitle,
  maxHeightClass = 'max-h-[640px]',
}: CodeViewerProps) {
  const [copied, setCopied] = useState(false);
  const lines = content.replace(/\n$/, '').split('\n');

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(content);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
      <div className="flex items-center justify-between gap-4 border-b border-slate-200 bg-slate-50 px-4 py-2.5">
        <div className="min-w-0">
          <div className="truncate font-mono text-xs font-medium text-slate-900">{filename}</div>
          {subtitle && (
            <div className="truncate text-xs text-slate-500">{subtitle}</div>
          )}
        </div>
        <div className="flex shrink-0 items-center gap-3">
          <span className="hidden font-mono text-xs text-slate-500 tabular-nums sm:inline">
            {lines.length} lines
          </span>
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 whitespace-nowrap"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-emerald-700" /> : <Copy className="h-3.5 w-3.5" />}
            <span>{copied ? 'Copied' : 'Copy'}</span>
          </button>
        </div>
      </div>

      <div className={`overflow-auto bg-white ${maxHeightClass}`}>
        <table className="w-full border-collapse font-mono text-[12.5px] leading-[1.6] text-slate-800">
          <tbody>
            {lines.map((line, index) => (
              <tr key={index} className="hover:bg-slate-50/80">
                <td className="w-12 select-none border-r border-slate-100 bg-slate-50/50 px-3 py-0 text-right text-[11px] text-slate-400 tabular-nums align-top">
                  {index + 1}
                </td>
                <td className="whitespace-pre px-4 py-0 align-top">
                  {line === '' ? ' ' : highlightLine(line, language, index)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
