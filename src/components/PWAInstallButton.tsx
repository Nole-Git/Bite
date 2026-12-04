import React, {useState} from 'react';
import {Download, Share, Smartphone, X} from 'lucide-react';
import {usePWAInstall} from '../hooks/usePWA';

interface PWAInstallButtonProps {
  alwaysShowGuideOption?: boolean;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  alwaysShowGuideOption = false,
}) => {
  const {isInstallable, isInstalled, isIOS, install} = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => void install()}
        className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 text-sm font-semibold text-white transition-colors hover:bg-emerald-700 whitespace-nowrap"
      >
        <Download className="h-4 w-4" />
        Install App
      </button>
    );
  }

  if (isIOS || alwaysShowGuideOption) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 px-4 text-sm font-semibold text-zinc-900 dark:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors whitespace-nowrap"
        >
          <Smartphone className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
          Install on iPhone
        </button>

        {showIOSGuide && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-sm p-4"
            role="dialog"
            aria-modal="true"
            aria-label="Install Bite on iPhone"
          >
            <div className="w-full max-w-sm rounded-3xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#15181E] p-6 shadow-2xl space-y-4">
              <div className="flex items-start justify-between gap-2">
                <h3 className="text-lg font-bold text-zinc-950 dark:text-zinc-50">
                  Add Bite to Home Screen
                </h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  aria-label="Close instructions"
                  className="flex h-10 w-10 -mt-1 -mr-1 items-center justify-center rounded-xl text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <ol className="space-y-3 text-sm text-zinc-600 dark:text-zinc-300">
                <li className="flex items-start gap-2.5">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-600/12 text-xs font-bold text-emerald-700 dark:text-emerald-300">
                    1
                  </span>
                  <span>
                    Open your deployed GitHub Pages URL in{' '}
                    <strong className="text-zinc-950 dark:text-zinc-50">
                      Safari
                    </strong>{' '}
                    on iPhone.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-600/12 text-xs font-bold text-emerald-700 dark:text-emerald-300">
                    2
                  </span>
                  <span className="inline-flex flex-wrap items-center gap-1">
                    Tap the{' '}
                    <strong className="inline-flex items-center gap-1 text-zinc-950 dark:text-zinc-50">
                      <Share className="h-3.5 w-3.5" /> Share
                    </strong>{' '}
                    icon in Safari’s bottom toolbar.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-600/12 text-xs font-bold text-emerald-700 dark:text-emerald-300">
                    3
                  </span>
                  <span>
                    Scroll down and tap{' '}
                    <strong className="text-zinc-950 dark:text-zinc-50">
                      Add to Home Screen
                    </strong>
                    , then tap{' '}
                    <strong className="text-zinc-950 dark:text-zinc-50">
                      Add
                    </strong>
                    . Bite will run full-screen and 100% offline.
                  </span>
                </li>
              </ol>

              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="w-full min-h-[46px] rounded-xl bg-zinc-950 dark:bg-zinc-100 text-sm font-semibold text-white dark:text-zinc-950"
              >
                Got It
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};
