import { useState } from 'react';
import axios from 'axios';

const API = 'http://localhost:3000';

// 1. Definisikan Interface Secara Eksplisit (Standar Senior Lead)
interface ScoreCardProps {
  label: string;
  score: number;
}

interface Issue {
  type: 'critical' | 'warning' | 'pass';
  title: string;
  description: string;
}

interface AuditResult {
  scores: {
    security: number;
    performance: number;
    seo: number;
    accessibility: number;
  };
  issues: Issue[];
}

const ScoreCard = ({ label, score }: ScoreCardProps) => {
  // Clamp score antara 0 - 100 agar UI tidak rusak jika backend mengirim angka aneh
  const safeScore = Math.max(0, Math.min(100, score));

  const color = safeScore >= 80 ? 'text-green-600' : safeScore >= 60 ? 'text-amber-600' : 'text-red-600';
  const barColor = safeScore >= 80 ? 'bg-green-500' : safeScore >= 60 ? 'bg-amber-500' : 'bg-red-500';

  return (
    <div className="bg-white border border-gray-200 rounded-xl p-4 shadow-xs">
      <p className="text-xs text-gray-500 mb-1">{label}</p>
      <p className={`text-2xl font-semibold tracking-tight ${color}`}>{safeScore}</p>
      <div className="h-1.5 bg-gray-100 rounded-full mt-2 overflow-hidden">
        <div
          className={`h-full rounded-full transition-all duration-500 ${barColor}`}
          style={{ width: `${safeScore}%` }}
        />
      </div>
    </div>
  );
};

const IssueItem = ({ issue }: { issue: Issue }) => {
  // 2. Defensive Coding: Berikan fallback style agar aplikasi tidak crash jika tipe dari backend salah
  const config = {
    critical: { border: 'border-red-400', badge: 'bg-red-50 text-red-700 ring-red-600/10', icon: '⛔' },
    warning: { border: 'border-amber-400', badge: 'bg-amber-50 text-amber-700 ring-amber-600/10', icon: '⚠️' },
    pass: { border: 'border-green-400', badge: 'bg-green-50 text-green-700 ring-green-600/10', icon: '✅' },
  };

  const styles = config[issue.type] || config.pass;

  return (
    <div className={`flex gap-3 p-4 bg-white rounded-xl border-l-4 shadow-xs transition hover:shadow-sm ${styles.border}`}>
      <span className="text-base select-none">{styles.icon}</span>
      <div className="flex-1">
        <div className="flex items-center gap-2 flex-wrap">
          <p className="text-sm font-semibold text-gray-800">{issue.title}</p>
          <span className={`text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-md ring-1 ring-inset ${styles.badge}`}>
            {issue.type}
          </span>
        </div>
        <p className="text-xs text-gray-500 mt-1 leading-relaxed">{issue.description}</p>
      </div>
    </div>
  );
};

export default function App() {
  const [url, setUrl] = useState('https://example.com');
  const [result, setResult] = useState<AuditResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const runAudit = async (e: React.FormEvent) => {
    e.preventDefault(); // Menggunakan form submit handler jauh lebih profesional daripada onClick biasa
    if (!url) return;

    // 3. Frontend Validation Guard
    try {
      new URL(url);
    } catch {
      setError('Silakan masukkan format URL yang valid (e.g., https://example.com).');
      return;
    }

    setLoading(true);
    setError('');
    setResult(null);

    try {
      const res = await axios.post<AuditResult>(`${API}/audit`, { url });
      setResult(res.data);
    } catch (err: any) {
      const serverMessage = err.response?.data?.message || 'Gagal mengaudit URL. Pastikan backend sudah berjalan.';
      setError(serverMessage);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50/50 py-12 px-4 sm:px-6 antialiased">
      <div className="max-w-3xl mx-auto">
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-gray-900 tracking-tight">Website Audit Tool</h1>
          <p className="text-sm text-gray-500 mt-1">Masukkan URL website untuk menganalisis metrik performa dan keamanan.</p>
        </div>

        {/* Mengubah Div menjadi Form agar user bisa langsung tekan 'Enter' di keyboard */}
        <form onSubmit={runAudit} className="flex gap-3 mb-8">
          <input
            type="text"
            value={url}
            onChange={e => setUrl(e.target.value)}
            placeholder="https://example.com"
            className="flex-1 border border-gray-300 bg-white rounded-xl px-4 py-3 text-sm shadow-xs transition duration-200 focus:border-gray-900 focus:outline-hidden focus:ring-4 focus:ring-gray-900/5"
          />
          <button
            type="submit"
            disabled={loading}
            className="bg-gray-900 hover:bg-gray-800 text-white font-medium px-6 py-3 rounded-xl text-sm shadow-md disabled:opacity-50 transition active:scale-98 cursor-pointer"
          >
            {loading ? 'Scanning...' : 'Run Audit'}
          </button>
        </form>

        {error && (
          <div className="p-4 mb-6 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">
            {error}
          </div>
        )}

        {result && (
          <div className="space-y-6">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <ScoreCard label="Security" score={result.scores.security} />
              <ScoreCard label="Performance" score={result.scores.performance} />
              <ScoreCard label="SEO" score={result.scores.seo} />
              <ScoreCard label="Accessibility" score={result.scores.accessibility} />
            </div>

            <div className="space-y-3">
              <h3 className="text-sm font-semibold text-gray-900 px-1">Audit Findings ({result.issues.length})</h3>
              {['security', 'seo', 'performance', 'accessibility'].map(cat => {
                const catIssues = result.issues.filter((i: any) => i.category === cat);
                if (catIssues.length === 0) return null;
                return (
                  <div key={cat} className="mb-6">
                    <h2 className="text-sm font-medium text-gray-700 capitalize mb-2">
                      {cat === 'seo' ? 'SEO' : cat.charAt(0).toUpperCase() + cat.slice(1)} Checks
                    </h2>
                    <div className="flex flex-col gap-2">
                      {catIssues.map((issue: any, i: number) =>
                        <IssueItem key={i} issue={issue} />
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}