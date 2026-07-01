export interface AuditIssue {
  type: 'critical' | 'warning' | 'pass';
  title: string;
  description: string;
  category: 'security' | 'performance' | 'seo' | 'accessibility';
}

export interface AuditScore {
  security: number;
  performance: number;
  seo: number;
  accessibility: number;
}

export interface AuditResult {
  url: string;
  scores: AuditScore;
  issues: AuditIssue[];
  scannedAt: string;
}