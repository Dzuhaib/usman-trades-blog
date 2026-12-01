'use client';

import { openConsentBanner } from '@/lib/adsense-consent';

export default function CookieSettingsButton() {
  const handleClick = () => {
    const googlefc = (window as unknown as {
      googlefc?: { showRevocationMessage?: () => void };
    }).googlefc;
    if (googlefc?.showRevocationMessage) {
      googlefc.showRevocationMessage();
      return;
    }
    openConsentBanner();
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      className="text-[11px] font-bold text-slate-400 hover:text-slate-900 uppercase tracking-wider transition-colors bg-transparent border-0 cursor-pointer p-0"
    >
      Cookie Settings
    </button>
  );
}