'use client';

import { Github } from 'lucide-react';

const GITHUB_URL = 'https://github.com/k1nz/splendor';

export default function GitHubButton() {
  return (
    <a
      href={GITHUB_URL}
      target="_blank"
      rel="noopener noreferrer"
      className="w-10 h-10 md:w-12 md:h-12 rounded-full bg-white dark:bg-slate-800 shadow-lg border border-slate-200 dark:border-slate-700 flex items-center justify-center hover:bg-slate-50 dark:hover:bg-slate-700 transition-all active:scale-95 cursor-pointer"
      aria-label="GitHub"
    >
      <Github className="w-5 h-5 text-slate-600 dark:text-slate-300" />
    </a>
  );
}
