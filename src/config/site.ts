export const site = {
  name: 'Anurag Notes',
  tagline: 'Cybersecurity notes & methodology',
  description: 'Structured cybersecurity study notes and methodology by Anurag.',
  url: 'https://notes.techbyanurag.me',
  activeSection: 'notes',
  modules: {
    home: 'https://techbyanurag.me/',
    architecture: 'https://techbyanurag.me/architecture',
    visualizations: 'https://visualize.techbyanurag.me/',
    notes: 'https://notes.techbyanurag.me/',
  },
} as const;

export function isOwnDomain(href: string): boolean {
  try {
    const hostname = new URL(href, site.url).hostname.toLowerCase();
    return hostname === 'techbyanurag.me' || hostname.endsWith('.techbyanurag.me');
  } catch {
    return false;
  }
}
