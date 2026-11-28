import { X } from 'lucide-react';

interface GuideModalProps {
  open: boolean;
  onClose: () => void;
}

const STEPS = [
  {
    num: '01.',
    title: 'ভিডিও ফরম্যাট সিলেক্ট করুন',
    desc: 'প্রিভিউ প্যানেল থেকে 16:9 (YouTube), 9:16 (Shorts/Reels/TikTok) অথবা 1:1 (Square Post) বেছে নিন।',
  },
  {
    num: '02.',
    title: 'প্রম্পট, ডায়লগ বা সিন লিখুন',
    desc: 'যেকোনো দৈর্ঘ্যের ডায়লগ (যেমন: রাকিব: ...), লম্বা স্ক্রিপ্ট অথবা সংক্ষিপ্ত প্রম্পট লিখে "Build Unlimited Video from Prompt" বাটনে ক্লিক করুন।',
  },
  {
    num: '03.',
    title: 'সীমাহীন অটো টাইমিং ও কি-ওয়ার্ড হাইলাইট',
    desc: 'কোনো টাইম লিমিট বা ম্যানুয়াল টাইম সেট করার ঝামেলা নেই। প্রতিটি সিনের দৈর্ঘ্য শব্দ ও বলার গতি অনুযায়ী অটোমেটিক সেট হয়—ভিডিও যত মিনিটেরই হোক না কেন। গুরুত্বপূর্ণ শব্দ *তারকা* দিয়ে হাইলাইট করতে পারবেন।',
  },
  {
    num: '04.',
    title: 'মোশন, থিম ও ফ্রি সাউন্ড',
    desc: 'ডান পাশের ইন্সপেক্টর থেকে ৪টি মোশন স্টাইল, ব্যাকগ্রাউন্ড ভিজ্যুয়াল, কালার থিম, ফ্রি TTS ভয়েসওভার এবং Web Audio ব্যাকগ্রাউন্ড মিউজিক ও ট্রানজিশন SFX সেট করুন।',
  },
  {
    num: '05.',
    title: 'প্রিভিউ ও ভিডিও ডাউনলোড',
    desc: 'Play বাটনে প্রিভিউ দেখে নিশ্চিত হলে Export Video বাটনে ক্লিক করুন—ক্যানভাস ও ওয়েব অডিও রেকর্ড হয়ে ডাউনলোডযোগ্য ভিডিও ফাইল তৈরি হবে।',
  },
];

export function GuideModal({ open, onClose }: GuideModalProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="guide-modal-title"
    >
      <div className="w-full max-w-2xl rounded-xl border border-slate-800 bg-[#0E1422] shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-800 px-6 py-4">
          <div>
            <h2
              id="guide-modal-title"
              className="font-display text-lg font-semibold text-slate-100"
            >
              Rachib Tech Motion — User Guide
            </h2>
            <p className="mt-0.5 text-xs text-slate-400">
              ১০০% ফ্রি ব্রাউজার-নেটিভ মোশন টাইপোগ্রাফি স্টুডিও ব্যবহারের ৫টি ধাপ
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-slate-400 hover:bg-slate-800 hover:text-slate-100 transition-colors cursor-pointer"
            aria-label="Close guide"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-[70vh] divide-y divide-slate-800/70 overflow-y-auto px-6 py-3">
          {STEPS.map((step) => (
            <div key={step.num} className="py-4">
              <h3 className="font-display text-sm font-semibold text-sky-400">
                {step.num} {step.title}
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-slate-300">
                {step.desc}
              </p>
            </div>
          ))}
        </div>

        <div className="flex justify-end border-t border-slate-800 px-6 py-3.5">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-sky-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-sky-400 transition-colors cursor-pointer"
          >
            Got It
          </button>
        </div>
      </div>
    </div>
  );
}
