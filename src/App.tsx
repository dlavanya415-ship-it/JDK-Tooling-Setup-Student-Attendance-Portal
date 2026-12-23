import { useState } from 'react';
import { Download } from 'lucide-react';
import { downloadProjectZip } from './data/projectFiles';
import { ExplorerView } from './components/ExplorerView';
import { SimulatorView } from './components/SimulatorView';
import { TestSuiteView } from './components/TestSuiteView';
import { ArchitectureView } from './components/ArchitectureView';

type TabKey = 'explorer' | 'simulator' | 'tests' | 'architecture';

const NAV_ITEMS: Array<{ key: TabKey; label: string }> = [
  { key: 'explorer', label: 'Explorer' },
  { key: 'simulator', label: 'Simulator' },
  { key: 'tests', label: 'Test Suite' },
  { key: 'architecture', label: 'Architecture' },
];

export default function App() {
  const [activeTab, setActiveTab] = useState<TabKey>('explorer');
  const [downloading, setDownloading] = useState(false);

  const handleDownloadZip = async () => {
    setDownloading(true);
    try {
      await downloadProjectZip();
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900">
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/95 backdrop-blur-sm">
        <div className="mx-auto flex h-14 max-w-[1320px] items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
          <button
            type="button"
            onClick={() => setActiveTab('explorer')}
            className="text-base font-semibold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            Attendance Portal
          </button>

          <nav aria-label="Primary navigation" className="hidden items-center gap-6 md:flex">
            {NAV_ITEMS.map((item) => {
              const isActive = activeTab === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => setActiveTab(item.key)}
                  className={`border-b-2 py-4 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                    isActive
                      ? 'border-blue-700 text-slate-900'
                      : 'border-transparent text-slate-600 hover:border-slate-300 hover:text-slate-900'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={handleDownloadZip}
              disabled={downloading}
              className="inline-flex items-center gap-2 rounded-md bg-blue-700 px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-blue-800 disabled:opacity-60 whitespace-nowrap shrink-0"
            >
              <Download className="h-3.5 w-3.5" />
              <span>{downloading ? 'Packaging...' : 'Download ZIP'}</span>
            </button>
          </div>
        </div>

        <nav aria-label="Mobile navigation" className="flex items-center gap-1 overflow-x-auto border-t border-slate-100 px-4 py-2 md:hidden">
          {NAV_ITEMS.map((item) => {
            const isActive = activeTab === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => setActiveTab(item.key)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  isActive
                    ? 'bg-blue-50 text-blue-800'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>
      </header>

      <main className="mx-auto w-full max-w-[1320px] flex-1 px-4 py-8 sm:px-6 lg:px-8">
        {activeTab === 'explorer' && <ExplorerView />}
        {activeTab === 'simulator' && <SimulatorView />}
        {activeTab === 'tests' && <TestSuiteView />}
        {activeTab === 'architecture' && <ArchitectureView />}
      </main>

      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-[1320px] flex-col gap-2 px-4 py-4 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <div>Student Attendance Portal · Java 21 LTS &amp; Maven 3.9+</div>
          <div>Use ./run.sh inside the ZIP to run JUnit 5 tests and measure real System.nanoTime() timings.</div>
        </div>
      </footer>
    </div>
  );
}
