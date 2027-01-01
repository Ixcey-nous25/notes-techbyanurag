// Update keys and metadata here. Set PUBLIC_PDF_CDN_URL or PUBLIC_R2_BASE_URL
// to a credential-free HTTPS origin; the URL builder will prefer PUBLIC_PDF_CDN_URL.
export interface PdfAsset {
  key: string;
  title: string;
  category: 'Web' | 'Infrastructure' | 'Workflow';
  tags: string[];
  description: string;
  pages: number;
  size: string;
  placeholder?: boolean;
}

export const pdfs: PdfAsset[] = [
  { key: 'xss-dom-auditing-cheatsheet.pdf', title: 'DOM XSS Auditing Cheatsheet', category: 'Web', tags: ['DOM XSS', 'CSP', 'DOMPurify'], description: 'Source-to-sink auditing, CSP constraints, and safe rendering defenses.', pages: 1, size: '2.8 KB' },
  { key: 'sqli-testing-field-guide.pdf', title: 'SQL Injection Field Guide', category: 'Web', tags: ['SQLi', 'Blind', 'Parameterized'], description: 'UNION, boolean/time-blind methodology, and parameterization patterns.', pages: 1, size: '2.8 KB' },
  { key: 'linux-privesc-checklist.pdf', title: 'Linux Privilege Escalation Checklist', category: 'Infrastructure', tags: ['SUID', 'Capabilities', 'Cron'], description: 'Repeatable SUID, capability, cron, and PATH review checklist.', pages: 1, size: '2.8 KB' },
  { key: 'burp-suite-appsec-workflow.pdf', title: 'Burp Suite AppSec Workflow', category: 'Workflow', tags: ['Burp', 'Repeater', 'Collaborator'], description: 'Proxy, Repeater, Intruder, Collaborator, and DOM Invader workflow.', pages: 1, size: '2.8 KB' },
  { key: 'ssrf-auth-bypass-playbook.pdf', title: 'SSRF & Cloud Metadata Playbook', category: 'Web', tags: ['SSRF', 'IMDSv2', 'DNS Rebinding'], description: 'Cloud metadata, allowlist, redirect, and rebinding defenses.', pages: 1, size: '2.8 KB' },
  { key: 'owasp-api-security-reference.pdf', title: 'OWASP API Security Reference', category: 'Infrastructure', tags: ['OWASP API', 'BOLA', 'Mass Assignment'], description: 'API threat checklist and server-side authorization remediation.', pages: 1, size: '2.8 KB' },
];
