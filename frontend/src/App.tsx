// frontend/src/App.tsx
import { useState } from 'react';
import axios from 'axios';

const API = 'http://localhost:3000';

const ScoreCard = ({ label, score }: { label: string; score: number }) => {
  const color = score >= 80 ? 'text-green-600' : score >= 60 ? 'text-amber-600' : 'text-red-600';
  const barColor = score >= 80 ? 'bg-green-500' : score >= 60 ? 'bg-amber-500' : 'bg-red-500';
  return (
    <div className="bg-white border border-gray-200 rounded-xl p-4">
      <p className="text-xs text-gray-500 mb-1">{label}</p>
      <p className={`text-2xl font-medium ${color}`}>{score}</p>
      <div className="h-1 bg-gray-100 rounded mt-2">
        <div className={`h-1 rounded ${barColor}`} style={{ width: `${score}%` }} />
      </div>
    </div>
  );
};

const IssueItem = ({ issue }: { issue: any }) => {
  const styles: any = {
    critical: { border: 'border-red-400', badge: 'bg-red-100 text-red-700', icon: '⛔' },
    warning:  { border: 'border-amber-400', badge: 'bg-amber-100 text-amber-700', icon: '⚠️' },
    pass:     { border: 'border-green-400', badge: 'bg-green-100 text-green-700', icon: '✅' },
  };
  const s = styles[issue.type];
  return (
    <div className={`flex gap-3 p-3 bg-white rounded-lg border-l-4 ${s.border}`}>
      <span className="text-base mt-0.5">{s.icon}</span>
      <div className="flex-1">
        <div className="flex items-center gap-2 flex-wrap">
          <p className="text-sm font-medium text-gray-800">{issue.title}</p>
          <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${s.badge}`}>
            {issue.type.toUpperCase()}
          </span>
        </div>
        <p className="text-xs text-gray-500 mt-0.5">{issue.description}</p>
      </div>
    </div>
  );
};

// Group: Security | Performance & SEO (combined) | Accessibility
const SECTIONS = [
  { label: 'Security Checks', cats: ['security'] },
  { label: 'Performance & SEO', cats: ['performance', 'seo'] },
  { label: 'Accessibility', cats: ['accessibility'] },
];

export default function App() {
  const [url, setUrl] = useState('https://example.com');
  const [result, setResult] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const runAudit = async () => {
    if (!url) return;
    setLoading(true); setError(''); setResult(null);
    try {
      const res = await axios.post(`${API}/audit`, { url });
      setResult(res.data);
    } catch {
      setError('Gagal mengaudit URL. Pastikan backend sudah berjalan di port 3000.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-2xl mx-auto">

        {/* Header */}
        <h1 className="text-xl font-medium text-gray-800 mb-1">Website Audit Tool</h1>
        <p className="text-sm text-gray-500 mb-4">
          Masukkan URL website untuk menganalisis metrik performa dan keamanan.
        </p>

        {/* Input */}
        <div className="flex gap-2 mb-6">
          <input
            value={url}
            onChange={e => setUrl(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && runAudit()}
            placeholder="https://example.com"
            className="flex-1 border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-gray-500"
          />
          <button
            onClick={runAudit}
            disabled={loading}
            className="bg-gray-900 text-white px-4 py-2 rounded-lg text-sm disabled:opacity-50 hover:bg-gray-700 transition-colors"
          >
            {loading ? 'Scanning...' : 'Run Audit'}
          </button>
        </div>

        {/* Error */}
        {error && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-3 mb-4">
            <p className="text-red-600 text-sm">{error}</p>
          </div>
        )}

        {/* Loading */}
        {loading && (
          <div className="text-center py-8">
            <p className="text-sm text-gray-500 animate-pulse">Sedang menganalisis website...</p>
          </div>
        )}

        {/* Results */}
        {result && (
          <div>
            {/* Score Cards */}
            <div className="grid grid-cols-4 gap-3 mb-6">
              <ScoreCard label="Security" score={result.scores.security} />
              <ScoreCard label="Performance" score={result.scores.performance} />
              <ScoreCard label="SEO" score={result.scores.seo} />
              <ScoreCard label="Accessibility" score={result.scores.accessibility} />
            </div>

            {/* Issues grouped by section */}
            {SECTIONS.map(section => {
              const sectionIssues = result.issues.filter((i: any) =>
                section.cats.includes(i.category)
              );
              if (sectionIssues.length === 0) return null;
              return (
                <div key={section.label} className="mb-6">
                  <h2 className="text-sm font-semibold text-gray-700 mb-3">
                    {section.label}
                  </h2>
                  <div className="flex flex-col gap-2">
                    {sectionIssues.map((issue: any, i: number) => (
                      <IssueItem key={i} issue={issue} />
                    ))}
                  </div>
                </div>
              );
            })}

            {/* Footer */}
            <p className="text-xs text-gray-400 mt-4">
              Scanned: {new URL(result.url).hostname} — {new Date(result.scannedAt).toLocaleString('id-ID')}
            </p>
          </div>
        )}

      </div>
    </div>
  );
}
