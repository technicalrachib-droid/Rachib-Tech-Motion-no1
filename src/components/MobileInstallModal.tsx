import { Download, Smartphone, X } from 'lucide-react';

interface MobileInstallModalProps {
  open: boolean;
  onClose: () => void;
  isInstallable: boolean;
  isInstalled: boolean;
  isIOS: boolean;
  onTriggerNativeInstall: () => Promise<boolean>;
}

export function MobileInstallModal({
  open,
  onClose,
  isInstallable,
  isInstalled,
  isIOS,
  onTriggerNativeInstall,
}: MobileInstallModalProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="mobile-install-title"
    >
      <div className="w-full max-w-2xl rounded-xl border border-slate-800 bg-[#0E1422] shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-800 px-6 py-4">
          <div className="flex items-center gap-2.5">
            <Smartphone className="h-5 w-5 text-sky-400" />
            <div>
              <h2
                id="mobile-install-title"
                className="font-display text-lg font-semibold text-slate-100"
              >
                GitHub ও মোবাইল অ্যাপ ইনস্টলেশন (PWA)
              </h2>
              <p className="text-xs text-slate-400">
                GitHub Pages-এ হোস্ট করে সরাসরি Android বা iPhone-এ অ্যাপ হিসেবে ইনস্টল করুন।
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-slate-400 hover:bg-slate-800 hover:text-slate-100 transition-colors cursor-pointer"
            aria-label="Close mobile install guide"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-[72vh] space-y-5 overflow-y-auto p-6">
          {/* Direct One-Tap Install Banner if browser supports it */}
          {!isInstalled && isInstallable && (
            <div className="flex flex-col gap-3 rounded-lg border border-sky-500/40 bg-sky-500/10 p-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h3 className="text-sm font-semibold text-sky-300">
                  এই ডিভাইসে সরাসরি ইনস্টল করা যাবে
                </h3>
                <p className="mt-0.5 text-xs text-slate-300">
                  নিচের বাটনে ক্লিক করলেই হোম স্ক্রিনে অ্যাপ হিসেবে সেট হয়ে যাবে।
                </p>
              </div>
              <button
                type="button"
                onClick={async () => {
                  const ok = await onTriggerNativeInstall();
                  if (ok) onClose();
                }}
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-sky-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-sky-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Install App Now</span>
              </button>
            </div>
          )}

          {isInstalled && (
            <div className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 p-4 text-xs text-emerald-300">
              অ্যাপটি ইতিমধ্যে আপনার ডিভাইসে Standalone App হিসেবে ইনস্টল করা আছে।
            </div>
          )}

          {/* GitHub Pages Deployment Steps */}
          <div className="space-y-3">
            <h3 className="font-display text-sm font-semibold text-slate-100">
              ধাপ ১: GitHub-এ কোড আপলোড ও লাইভ লিংক তৈরি
            </h3>
            <ol className="space-y-2 text-xs leading-relaxed text-slate-300 list-decimal pl-5">
              <li>
                প্রজেক্টটি ডাউনলোড বা GitHub-এ একটি নতুন রিপোজিটরি (যেমন: <code className="font-mono-tabular text-sky-300">rachib-tech-motion</code>) তৈরি করে সব ফাইল <code className="font-mono-tabular text-sky-300">main</code> ব্রাঞ্চে আপলোড/পুশ করুন। (এই প্রজেক্টে <code className="font-mono-tabular text-sky-300">.github/workflows/deploy.yml</code> আগে থেকেই যুক্ত আছে)।
              </li>
              <li>
                GitHub রিপোজিটরির <strong>Settings &rarr; Pages</strong>-এ যান এবং <strong>Source</strong> হিসেবে <strong>GitHub Actions</strong> সিলেক্ট করুন।
              </li>
              <li>
                ১–২ মিনিটের মধ্যে GitHub Actions বিল্ড শেষ হয়ে আপনার ফ্রি লাইভ লিংক তৈরি হবে (যেমন: <code className="font-mono-tabular text-sky-300">https://username.github.io/rachib-tech-motion/</code>)।
              </li>
            </ol>
          </div>

          <div className="h-px bg-slate-800/80" />

          {/* Android & iPhone Install Steps */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="rounded-lg border border-slate-800 bg-[#12192A] p-4">
              <h4 className="font-display text-xs font-semibold text-sky-400">
                Android (Google Chrome)
              </h4>
              <ol className="mt-2 space-y-1.5 text-xs leading-relaxed text-slate-300 list-decimal pl-4">
                <li>মোবাইলের Chrome ব্রাউজারে আপনার GitHub Pages লিংকটি ওপেন করুন।</li>
                <li>উপরের ডান কোণায় <strong>Three Dots (&vellip;)</strong> মেনুতে ট্যাপ করুন।</li>
                <li><strong>Add to Home screen</strong> বা <strong>Install app</strong>-এ ক্লিক করুন।</li>
                <li>কয়েক সেকেন্ডেই ফোনের অ্যাপ ড্রয়ারে <strong>RachibMotion</strong> ইনস্টল হয়ে যাবে।</li>
              </ol>
            </div>

            <div className="rounded-lg border border-slate-800 bg-[#12192A] p-4">
              <h4 className="font-display text-xs font-semibold text-amber-400">
                iPhone / iPad (Safari) {isIOS ? '(Detected)' : ''}
              </h4>
              <ol className="mt-2 space-y-1.5 text-xs leading-relaxed text-slate-300 list-decimal pl-4">
                <li>Safari ব্রাউজারে আপনার GitHub Pages লিংকটি ওপেন করুন।</li>
                <li>নিচের টুলবারে থাকা <strong>Share</strong> আইকনে ট্যাপ করুন।</li>
                <li>নিচে স্ক্রল করে <strong>Add to Home Screen</strong> সিলেক্ট করুন।</li>
                <li>উপরে <strong>Add</strong> চাপলেই হোম স্ক্রিনে অ্যাপ আইকন চলে আসবে।</li>
              </ol>
            </div>
          </div>
        </div>

        <div className="flex justify-end border-t border-slate-800 px-6 py-3.5">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-slate-800 px-4 py-2 text-xs font-semibold text-slate-100 hover:bg-slate-700 transition-colors cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
