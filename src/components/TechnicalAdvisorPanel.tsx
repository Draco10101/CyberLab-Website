import { useState, type FormEvent } from 'react';
import { Check, Copy, HardDrive, Send } from 'lucide-react';
import { validateAdvisorPrompt, type SiteId } from '../utils/portalLogic';
import type { DriveDraftPreset } from './GoogleDriveDrawer';

interface TechnicalAdvisorPanelProps {
  site: SiteId;
  variant: 'light' | 'dark';
  onSaveToDrive?: (draft: DriveDraftPreset) => void;
}

const SITE_PRESETS: Record<SiteId, { title: string; subtitle: string; prompts: string[]; placeholder: string }> = {
  rocks: {
    title: 'Interactive IT & Hardware Advisor',
    subtitle:
      'Describe a workstation fault, upgrade goal, or office network requirement for tailored technical guidance.',
    prompts: [
      'A desktop shows Blue Screen of Death errors on boot—what checks should be run?',
      'Recommend custom PC specs for a 10-seat small business office.',
      'What is included in Rocks Computers 24-hour Managed IT monitoring?',
    ],
    placeholder: 'Ask about BSOD troubleshooting, RAM/SSD upgrades, networking, or Managed IT...',
  },
  draco: {
    title: 'Lab & Engineering Q&A',
    subtitle:
      'Ask technical questions about Draco Cyber Lab repositories, Vite/TypeScript setups, or general AI & security concepts.',
    prompts: [
      'Explain how AI works in a few words',
      'Compare Draco-Cyber-Lab-App and Github-Dracos-Version workflows.',
      'Checklist for cloning and running a TypeScript Vite security lab locally.',
    ],
    placeholder: 'Ask a technical question (e.g. Explain how AI works in a few words)...',
  },
};

export function TechnicalAdvisorPanel({
  site,
  variant,
  onSaveToDrive,
}: TechnicalAdvisorPanelProps) {
  const isDark = variant === 'dark';
  const config = SITE_PRESETS[site];

  const [prompt, setPrompt] = useState('');
  const [answer, setAnswer] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  const submitPrompt = async (textToSend: string) => {
    const validationError = validateAdvisorPrompt(textToSend);
    if (validationError) {
      setErrorMsg(validationError);
      return;
    }

    setErrorMsg(null);
    setIsLoading(true);
    setCopied(false);

    try {
      const response = await fetch('/api/advisor', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: textToSend.trim(), site }),
      });

      const payload = (await response.json()) as { text?: string; error?: string };
      if (!response.ok || !payload.text) {
        setAnswer(null);
        setErrorMsg(
          payload.error || `Request failed with status ${response.status}. Please try again.`
        );
        return;
      }

      setAnswer(payload.text);
    } catch {
      setAnswer(null);
      setErrorMsg('Unable to reach the advisor endpoint. Please verify the server is running.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void submitPrompt(prompt);
  };

  const handleCopyAnswer = async () => {
    if (!answer) return;
    try {
      await navigator.clipboard.writeText(answer);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div
      className={`rounded-xl border p-6 sm:p-8 ${
        isDark
          ? 'border-slate-800 bg-slate-900 text-slate-100'
          : 'border-slate-200 bg-white text-slate-900'
      }`}
    >
      <div className="max-w-2xl">
        <p
          className={`text-xs font-semibold tracking-wider uppercase ${
            isDark ? 'text-sky-400' : 'text-blue-700'
          }`}
        >
          Technical Advisor
        </p>
        <h3 className="mt-1.5 text-xl font-bold sm:text-2xl">{config.title}</h3>
        <p className={`mt-2 text-sm ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
          {config.subtitle}
        </p>
      </div>

      {/* Suggested Prompts */}
      <div className="mt-5 flex flex-wrap gap-2">
        {config.prompts.map((sample) => (
          <button
            key={sample}
            type="button"
            onClick={() => {
              setPrompt(sample);
              setErrorMsg(null);
            }}
            className={`rounded-lg border px-3 py-1.5 text-left text-xs font-medium transition-colors ${
              isDark
                ? 'border-slate-700 bg-slate-950 text-slate-300 hover:border-slate-500 hover:text-white'
                : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-slate-300 hover:bg-slate-100'
            }`}
          >
            {sample}
          </button>
        ))}
      </div>

      <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-3">
        <label
          htmlFor={`advisor-input-${site}`}
          className={`block text-xs font-semibold ${isDark ? 'text-slate-300' : 'text-slate-700'}`}
        >
          Your Question or Diagnostic Prompt
        </label>
        <textarea
          id={`advisor-input-${site}`}
          rows={3}
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          placeholder={config.placeholder}
          className={`w-full rounded-lg border px-3.5 py-2.5 text-sm focus:outline-none ${
            isDark
              ? 'border-slate-700 bg-slate-950 text-white placeholder:text-slate-500 focus:border-sky-500'
              : 'border-slate-300 bg-slate-50 text-slate-900 placeholder:text-slate-400 focus:border-blue-700'
          }`}
        />

        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
            Powered by server-side Gemini model
          </span>
          <button
            type="submit"
            disabled={isLoading}
            className={`inline-flex whitespace-nowrap shrink-0 items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition-colors disabled:opacity-60 ${
              isDark
                ? 'bg-sky-500 text-slate-950 hover:bg-sky-400'
                : 'bg-blue-700 text-white hover:bg-blue-800'
            }`}
          >
            <Send className="h-3.5 w-3.5" aria-hidden="true" />
            {isLoading ? 'Generating Response...' : 'Ask Advisor'}
          </button>
        </div>
      </form>

      {errorMsg && (
        <div
          role="alert"
          className={`mt-4 rounded-lg border px-4 py-3 text-sm ${
            isDark
              ? 'border-red-900/80 bg-red-950/60 text-red-200'
              : 'border-red-200 bg-red-50 text-red-800'
          }`}
        >
          {errorMsg}
        </div>
      )}

      {answer && (
        <div
          data-testid={`advisor-response-${site}`}
          className={`mt-5 rounded-lg border p-5 ${
            isDark ? 'border-slate-800 bg-slate-950' : 'border-slate-200 bg-slate-50'
          }`}
        >
          <div className="flex items-center justify-between gap-3 border-b pb-3 border-slate-200/20">
            <span
              className={`text-xs font-semibold ${isDark ? 'text-sky-400' : 'text-blue-700'}`}
            >
              Advisor Response
            </span>
            <div className="flex flex-wrap items-center gap-2">
              {onSaveToDrive && (
                <button
                  type="button"
                  onClick={() =>
                    onSaveToDrive({
                      name: `${site}-advisor-summary-${new Date().toISOString().slice(0, 10)}.txt`,
                      content: `Question:\n${prompt.trim()}\n\nAdvisor Response:\n${answer}\n`,
                    })
                  }
                  className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium ${
                    isDark
                      ? 'border-slate-700 text-sky-300 hover:bg-slate-800'
                      : 'border-slate-300 text-blue-700 hover:bg-white'
                  }`}
                >
                  <HardDrive className="h-3 w-3" aria-hidden="true" />
                  Save to Drive
                </button>
              )}
              <button
                type="button"
                onClick={() => void handleCopyAnswer()}
                className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium ${
                  isDark
                    ? 'border-slate-700 text-slate-300 hover:bg-slate-800'
                    : 'border-slate-300 text-slate-700 hover:bg-white'
                }`}
              >
                {copied ? (
                  <>
                    <Check className="h-3 w-3" aria-hidden="true" />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className="h-3 w-3" aria-hidden="true" />
                    Copy
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => setAnswer(null)}
                className={`text-xs font-medium ${
                  isDark ? 'text-slate-400 hover:text-slate-200' : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                Clear
              </button>
            </div>
          </div>
          <p
            className={`mt-3 whitespace-pre-wrap text-sm leading-relaxed ${
              isDark ? 'text-slate-200' : 'text-slate-800'
            }`}
          >
            {answer}
          </p>
        </div>
      )}
    </div>
  );
}
