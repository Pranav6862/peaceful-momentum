import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { AppSettings, Task } from '../types';
import { createBackup, parseBackup, type PetalsBackup } from '../utils/backup';
import { getSupportLinks } from '../utils/support';
import { clampTimePart, readCheckInTime, writeCheckInTime } from '../utils/checkInTime';

function TimePartInput({ label, value, min, max, inputBg, textMuted, onCommit }: {
  label: string; value: number; min: number; max: number; inputBg: string; textMuted: string;
  onCommit: (value: number) => void;
}) {
  const [draft, setDraft] = useState(() => String(value).padStart(2, '0'));
  const focused = useRef(false);
  useEffect(() => {
    if (!focused.current) setDraft(String(value).padStart(2, '0'));
  }, [value]);
  const commit = () => {
    focused.current = false;
    const number = clampTimePart(draft, min, max, value);
    setDraft(String(number).padStart(2, '0'));
    onCommit(number);
  };
  return (
    <label className={`block text-[16px] ${textMuted}`}>
      {label}
      <input type="text" inputMode="numeric" pattern="[0-9]*" maxLength={2} value={draft}
        aria-label={`Check-in ${label.toLowerCase()}`}
        onFocus={(event) => { focused.current = true; event.currentTarget.select(); }}
        onChange={(event) => setDraft(event.target.value.replace(/[^0-9]/g, ''))}
        onBlur={commit} onKeyDown={(event) => { if (event.key === 'Enter') event.currentTarget.blur(); }}
        className={`block w-[68px] min-h-11 mt-1 rounded-xl px-2 text-center text-[16px] border focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ad7386] ${inputBg}`} />
    </label>
  );
}

interface InstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

interface SettingsPanelProps {
  settings: AppSettings;
  tasks: Task[];
  onRestoreBackup: (backup: PetalsBackup) => void;
  onUpdate: (settings: Partial<AppSettings>) => void;
  darkMode: boolean;
  isOpen: boolean;
  onClose: () => void;
  taskCount: { active: number; completed: number; forgotten: number };
}

export const SettingsPanel: React.FC<SettingsPanelProps> = ({
  settings,
  tasks,
  onRestoreBackup,
  onUpdate,
  darkMode,
  isOpen,
  onClose,
  taskCount,
}) => {
  // Public payment link only — no keys, no payment processing. Supporters pick
  // their own amount; Petals never sees payment details.
  const supportLinks = getSupportLinks({
    india: import.meta.env.VITE_SUPPORT_URL || 'https://razorpay.me/@peacefulmomentum',
    international: import.meta.env.VITE_SUPPORT_PAYPAL_URL,
  });
  const checkIn = readCheckInTime(settings.dailyResetTime);
  const updateCheckIn = (changes: Partial<typeof checkIn>) => {
    const next = { ...checkIn, ...changes };
    onUpdate({ dailyResetTime: writeCheckInTime(next.hour, next.minute, next.period) });
  };
  const fileInput = useRef<HTMLInputElement>(null);
  const installSection = useRef<HTMLDivElement>(null);
  const installDetails = useRef<HTMLDetailsElement>(null);
  const showInstallSteps = () => {
    if (installDetails.current) installDetails.current.open = true;
    installSection.current?.scrollIntoView({ block: 'start', behavior: 'auto' });
    (installDetails.current?.querySelector('summary') ?? installSection.current)?.focus({ preventScroll: true });
  };
  const [pendingBackup, setPendingBackup] = useState<PetalsBackup | null>(null);
  const [backupMessage, setBackupMessage] = useState('');
  const [shareMessage, setShareMessage] = useState('');
  const [showShareLink, setShowShareLink] = useState(false);
  const shareUrl = `${window.location.origin}${import.meta.env.BASE_URL}`;
  const [installPrompt, setInstallPrompt] = useState<InstallPromptEvent | null>(null);
  const [installed, setInstalled] = useState(() =>
    window.matchMedia('(display-mode: standalone)').matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  );
  const [installMessage, setInstallMessage] = useState('');

  useEffect(() => {
    const onInstallable = (event: Event) => {
      event.preventDefault();
      setInstallPrompt(event as InstallPromptEvent);
    };
    const onInstalled = () => {
      setInstallPrompt(null);
      setInstalled(true);
      setInstallMessage('Petals has been installed. 🌸');
    };
    window.addEventListener('beforeinstallprompt', onInstallable);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onInstallable);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  const installPetals = async () => {
    if (!installPrompt) return;
    const prompt = installPrompt;
    setInstallPrompt(null);
    try {
      await prompt.prompt();
      const choice = await prompt.userChoice;
      if (choice.outcome === 'dismissed') setInstallMessage('You can install Petals later using your browser menu.');
    } catch {
      setInstallMessage('Use your browser menu to install Petals, or follow the steps below.');
    }
  };

  const sharePetals = async () => {
    setShareMessage('');
    setShowShareLink(false);
    // Share only the site address, never tasks, settings, or query parameters.
    if (navigator.share) {
      try {
        await navigator.share({ title: 'Petals', text: 'A gentle space for your tasks.', url: shareUrl });
        return;
      } catch (error) {
        if (error instanceof Error && error.name === 'AbortError') return;
      }
    }
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(shareUrl);
        setShareMessage('Link copied. Share it whenever you like.');
        return;
      }
    } catch {
      // Some browsers or embedded previews block clipboard access.
    }
    setShowShareLink(true);
    setShareMessage('Select and copy this link to share Petals.');
  };

  const downloadBackup = () => {
    try {
      const data = JSON.stringify(createBackup(tasks, settings), null, 2);
      const url = URL.createObjectURL(new Blob([data], { type: 'application/json' }));
      const link = document.createElement('a');
      link.href = url;
      link.download = `petals-backup-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      setBackupMessage('Backup download started. Check your downloads and keep the file somewhere safe.');
    } catch {
      setBackupMessage('Your backup could not be downloaded. Please try again.');
    }
  };

  const chooseBackup = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    setPendingBackup(null);
    setBackupMessage('');
    if (!file) return;
    try {
      if (file.size > 10 * 1024 * 1024) throw new Error('File too large');
      setPendingBackup(parseBackup(await file.text()));
    } catch {
      setBackupMessage('This file could not be read as a Petals backup. Nothing was changed.');
    }
  };

  const restore = () => {
    if (!pendingBackup) return;
    try {
      onRestoreBackup(pendingBackup);
      setPendingBackup(null);
      setBackupMessage('Backup restored. Your tasks and settings are ready. 🌸');
    } catch (error) {
      setPendingBackup(null);
      setBackupMessage(error instanceof Error && error.message.includes('could not be fully recovered')
        ? 'Restore could not finish, and the previous data could not be fully recovered. Please use a backup.'
        : 'Restore could not be saved. Your current garden has not been changed.');
    }
  };

  const bg = darkMode ? 'bg-[#14141e] border-[#2e2e3e]' : 'bg-white/95 border-rose-100';
  const textPrimary = darkMode ? 'text-rose-50/90' : 'text-slate-700';
  const textMuted = darkMode ? 'text-slate-300' : 'text-slate-600';
  const inputBg = darkMode ? 'bg-[#1e1e2e] border-[#3a3a4e] text-rose-100' : 'bg-white border-stone-200 text-slate-700';
  const divider = darkMode ? 'border-[#494550]' : 'border-[#d8d0cb]';
  const sectionHeading = darkMode ? 'text-[#f1dfe4]' : 'text-[#59484d]';
  const sectionCard = `rounded-2xl border p-4 ${darkMode ? 'bg-[#1b1b27] border-[#373541]' : 'bg-[#fcfaf8] border-[#eee7e1]'}`;
  const buttonBase = "inline-flex min-h-11 items-center justify-center rounded-xl border px-4 py-2 text-[17px] font-normal [font-family:'Crimson_Pro',serif] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ad7386]";
  const roseButton = darkMode ? 'border-[#63505d] bg-[#302531] text-rose-50 hover:bg-[#40303d] active:bg-[#4a3745]' : 'border-[#e2c7ce] bg-[#f9edef] text-[#634b53] hover:bg-[#f3e1e5] active:bg-[#ecd5dc]';
  const sageButton = darkMode ? 'border-[#718077] bg-[#414b43] text-[#f0f3ed] hover:bg-[#505c52] active:bg-[#5b685d]' : 'border-[#aabbaa] bg-[#e3ebe0] text-[#334e3b] hover:bg-[#d6e2d3] active:bg-[#cddccd]';

  const TREE_STAGES = [
    { label: 'Bare branches', desc: 'Just starting out', emoji: '🌿' },
    { label: 'First blossoms', desc: 'Building momentum', emoji: '🌸' },
    { label: 'Fuller bloom', desc: 'Consistent flow', emoji: '🌺' },
    { label: 'Petals drifting', desc: 'Peaceful harmony', emoji: '✨' },
  ];

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            className="fixed inset-0 z-40"
            style={{ background: 'rgba(0,0,0,0.25)', backdropFilter: 'blur(4px)' }}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
          />

          <motion.div
            className={`fixed left-0 top-0 bottom-0 z-50 w-full max-w-sm border-r ${bg} shadow-2xl flex flex-col [font-family:'Crimson_Pro',serif]`}
            initial={{ x: '-100%' }}
            animate={{ x: 0 }}
            exit={{ x: '-100%' }}
            transition={{ type: 'spring', stiffness: 320, damping: 35 }}
          >
            {/* Header */}
            <div className={`px-6 py-5 border-b ${divider}`}>
              <div className="flex items-center justify-between">
                <div>
                  <h2
                    className={`text-[26px] font-light leading-tight ${textPrimary}`}
                    style={{ fontFamily: 'Crimson Pro, serif' }}
                  >
                    Settings
                  </h2>
                  <p className={`text-[16px] mt-1 ${textMuted}`}>Gentle customization</p>
                  <div className="flex flex-wrap items-center gap-x-4">
                    <a href="/about.html" className={`inline-flex min-h-11 items-center text-[16px] underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 ${textMuted}`}>
                      About Petals
                    </a>
                    <button type="button" onClick={showInstallSteps} className={`inline-flex min-h-11 items-center text-[16px] underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 ${textMuted}`}>
                      Install steps
                    </button>
                  </div>
                </div>
                <motion.button
                  whileTap={{ scale: 0.9 }}
                  onClick={onClose}
                  aria-label="Close settings"
                  className={`w-11 h-11 shrink-0 rounded-full flex items-center justify-center focus-visible:outline-2 focus-visible:outline-offset-2 ${
                    darkMode ? 'hover:bg-[#2a2a3e] text-slate-300' : 'hover:bg-rose-50 text-slate-600'
                  }`}
                >
                  <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none"><path d="M6 6l12 12M18 6 6 18" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>
                </motion.button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto px-6 py-6 space-y-3">
              {/* Tree stage */}
              <div className={sectionCard}>
                <h3 className={`text-[21px] font-normal leading-snug mb-3 [font-family:'Crimson_Pro',serif] ${sectionHeading}`}>Blossom stage</h3>
                <p className={`text-[16px] leading-relaxed mb-3 ${textMuted}`}>
                  Choose a stage, or let your tree bloom as you complete tasks today.
                </p>
                <div className="space-y-2">
                  {TREE_STAGES.map((stage, i) => (
                    <motion.button
                      key={i}
                      whileTap={{ scale: 0.98 }}
                      onClick={() => onUpdate({ treeStage: i })}
                      aria-pressed={settings.treeStage === i}
                      className={`w-full min-h-12 flex items-center gap-3 px-3 py-2 rounded-xl border text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ad7386] ${
                        settings.treeStage === i
                          ? darkMode
                            ? 'bg-[#2a1a2e] border-rose-400/40'
                            : 'bg-rose-50 border-rose-300'
                          : darkMode
                          ? 'bg-transparent border-[#49414b] hover:bg-[#29232c]'
                          : 'bg-transparent border-[#eadde0] hover:bg-[#f8eef0]'
                      }`}
                    >
                      <span className="text-xl" aria-hidden="true">{stage.emoji}</span>
                      <div>
                        <p className={`text-[17px] font-normal leading-snug [font-family:'Crimson_Pro',serif] ${textPrimary}`}>{stage.label}</p>
                        <p className={`text-[16px] ${textMuted}`}>{stage.desc}</p>
                      </div>
                      {settings.treeStage === i && <span aria-hidden="true" className={`ml-auto text-[16px] ${darkMode ? 'text-rose-200' : 'text-[#956477]'}`}>✓</span>}
                    </motion.button>
                  ))}
                </div>
              </div>

              {/* Stats */}
              <div className={sectionCard}>
                <h3 className={`text-[21px] font-normal leading-snug mb-3 [font-family:'Crimson_Pro',serif] ${sectionHeading}`}>Your garden</h3>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { label: 'Active', count: taskCount.active, emoji: '🌱' },
                    { label: 'Done', count: taskCount.completed, emoji: '✓' },
                    { label: 'Forgotten', count: taskCount.forgotten, emoji: '🍂' },
                  ].map((stat) => (
                    <div
                      key={stat.label}
                      className={`rounded-xl p-3 text-center ${
                        darkMode ? 'bg-[#1e1e2e]' : 'bg-rose-50/60'
                      }`}
                    >
                      <div className="text-xl mb-1">{stat.emoji}</div>
                      <div className={`text-[18px] font-light ${textPrimary}`}>{stat.count}</div>
                      <div className={`text-[16px] ${textMuted}`}>{stat.label}</div>
                    </div>
                  ))}
                </div>
                <div className={`mt-2 rounded-xl p-3 text-center ${darkMode ? 'bg-[#1e1e2e]' : 'bg-rose-50/60'}`}>
                  <div className="text-xl mb-1">🌸</div>
                  <div className={`text-[18px] font-light ${textPrimary}`}>{settings.momentumDays}</div>
                  <div className={`text-[16px] ${textMuted}`}>days of gentle momentum</div>
                </div>
              </div>

              {/* Dark mode */}
              <div className={sectionCard}>
                <h3 className={`text-[21px] font-normal leading-snug mb-3 [font-family:'Crimson_Pro',serif] ${sectionHeading}`}>Appearance</h3>
                <div className="flex items-center justify-between">
                  <div>
                    <p className={`text-[17px] font-normal [font-family:'Crimson_Pro',serif] ${textPrimary}`}>Dark mode</p>
                    <p className={`text-[16px] ${textMuted}`}>Easier on the eyes</p>
                  </div>
                  <div className="flex flex-col items-center gap-2 shrink-0 ml-4">
                  <motion.button type="button"
                    onClick={() => onUpdate({ darkMode: !settings.darkMode })}
                    role="switch"
                    aria-label="Dark mode"
                    aria-checked={settings.darkMode}
                    className={`petal-switch ${darkMode ? 'petal-switch-dark' : ''} w-[52px] h-7 rounded-full relative before:content-[''] before:absolute before:-inset-y-2.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ad7386]`}
                    whileTap={{ scale: 0.95 }}
                  >
                    <motion.div
                      className="petal-switch-thumb absolute top-0.5 w-6 h-6 rounded-full"
                      animate={{ left: settings.darkMode ? '26px' : '2px' }}
                      transition={{ type: 'spring', stiffness: 400, damping: 30 }}
                    />
                  </motion.button>
                  <span aria-hidden="true" className={`text-[16px] font-medium ${textMuted}`}>{settings.darkMode ? 'On' : 'Off'}</span>
                  </div>
                </div>
                <div className={`flex items-center justify-between gap-4 mt-4 pt-4 border-t ${divider}`}>
                  <p className={`text-[17px] font-normal ${textPrimary}`}>Bigger text</p>
                  <div className="flex flex-col items-center gap-2 shrink-0">
                    <motion.button type="button" role="switch" aria-label="Bigger text" aria-checked={!!settings.biggerText}
                      onClick={() => onUpdate({ biggerText: !settings.biggerText })}
                      className={`petal-switch ${darkMode ? 'petal-switch-dark' : ''} w-[52px] h-7 rounded-full relative before:content-[''] before:absolute before:-inset-y-2.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ad7386]`}
                      whileTap={{ scale: 0.95 }}>
                      <motion.div className="petal-switch-thumb absolute top-0.5 w-6 h-6 rounded-full"
                        animate={{ left: settings.biggerText ? '26px' : '2px' }} transition={{ type: 'spring', stiffness: 400, damping: 30 }} />
                    </motion.button>
                    <span aria-hidden="true" className={`text-[16px] font-medium ${textMuted}`}>{settings.biggerText ? 'On' : 'Off'}</span>
                  </div>
                </div>
              </div>

              {/* Gentle feedback is optional and separate from ambient sound. */}
              <div className={sectionCard}>
                <h3 className={`text-[21px] font-normal leading-snug mb-3 [font-family:'Crimson_Pro',serif] ${sectionHeading}`}>Sound</h3>
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <p className={`text-[17px] font-normal [font-family:'Crimson_Pro',serif] ${textPrimary}`}>Gentle clicks</p>
                  </div>
                  <div className="flex flex-col items-center gap-2 shrink-0">
                  <motion.button type="button" role="switch" aria-label="Gentle clicks" aria-checked={!!settings.clickSounds}
                    onClick={() => onUpdate({ clickSounds: !settings.clickSounds })}
                    className={`petal-switch ${darkMode ? 'petal-switch-dark' : ''} w-[52px] h-7 rounded-full relative before:content-[''] before:absolute before:-inset-y-2.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ad7386]`}
                    whileTap={{ scale: 0.95 }}>
                    <motion.div className="petal-switch-thumb absolute top-0.5 w-6 h-6 rounded-full"
                      animate={{ left: settings.clickSounds ? '26px' : '2px' }} transition={{ type: 'spring', stiffness: 400, damping: 30 }} />
                  </motion.button>
                  <span aria-hidden="true" className={`text-[16px] font-medium ${textMuted}`}>{settings.clickSounds ? 'On' : 'Off'}</span>
                  </div>
                </div>

              </div>

              {/* Daily reset time */}
              <div className={sectionCard}>
                <h3 className={`text-[21px] font-normal leading-snug mb-3 [font-family:'Crimson_Pro',serif] ${sectionHeading}`}>Daily ritual</h3>
                <div>
                  <p className={`text-[17px] font-normal mb-1 [font-family:'Crimson_Pro',serif] ${textPrimary}`}>Check-in time</p>
                  <p className={`text-[16px] leading-relaxed mb-3 ${textMuted}`}>
                    When to gently review unfinished tasks
                  </p>
                  <div role="group" aria-label="Check-in time" className={`rounded-xl border p-3 ${darkMode ? 'bg-[#24232e] border-[#403b48]' : 'bg-[#f7f4f2] border-[#e9e1df]'}`}>
                    <div className="flex flex-wrap items-end gap-3">
                      <div className="flex items-end gap-2">
                        <TimePartInput label="Hour" value={checkIn.hour} min={1} max={12} inputBg={inputBg} textMuted={textMuted} onCommit={(hour) => updateCheckIn({ hour })} />
                        <span aria-hidden="true" className={`pb-2 text-[18px] ${textMuted}`}>:</span>
                        <TimePartInput label="Minute" value={checkIn.minute} min={0} max={59} inputBg={inputBg} textMuted={textMuted} onCommit={(minute) => updateCheckIn({ minute })} />
                      </div>
                      <fieldset className="min-w-0">
                        <legend className={`text-[16px] ${textMuted}`}>Time of day</legend>
                        <div className={`flex mt-1 rounded-xl border p-0.5 ${darkMode ? 'bg-[#1e1e2e] border-[#3a3a4e]' : 'bg-white border-stone-200'}`}>
                          {(['AM', 'PM'] as const).map((period) => (
                            <button key={period} type="button" aria-pressed={checkIn.period === period} onClick={() => updateCheckIn({ period })}
                              className={`min-w-11 min-h-10 rounded-lg text-[16px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ad7386] ${checkIn.period === period ? darkMode ? 'bg-[#57434f] text-rose-50' : 'bg-[#eadcde] text-[#57454d]' : darkMode ? 'text-slate-300 hover:bg-[#302b37]' : 'text-slate-600 hover:bg-stone-100'}`}>
                              {period}
                            </button>
                          ))}
                        </div>
                      </fieldset>
                    </div>
                  </div>
                </div>
              </div>
              {/* A simple guide to saving Petals to your device. */}
              <div ref={installSection} tabIndex={-1} className={`${sectionCard} scroll-mt-3`}>
                {installed ? (
                  <>
                    <h3 className={`text-[19px] font-normal leading-snug mb-3 [font-family:'Crimson_Pro',serif] ${sectionHeading}`}>Install Petals</h3>
                    <p className={`text-[16px] leading-relaxed ${textMuted}`}>Petals is on your device. 🌸</p>
                  </>
                ) : (
                  <details ref={installDetails} className={`group text-[16px] leading-relaxed ${textMuted}`}>
                    <summary className={`cursor-pointer min-h-11 flex items-center gap-2 w-fit list-none focus-visible:outline-2 focus-visible:outline-offset-2 ${sectionHeading}`}>
                      <span className="text-[19px] font-normal leading-snug [font-family:'Crimson_Pro',serif]">Install Petals</span>
                      <svg aria-hidden="true" width="14" height="14" viewBox="0 0 16 16" fill="none" className="shrink-0 group-open:rotate-180"><path d="m4 6 4 4 4-4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
                    </summary>
                    <div className="space-y-2 pb-1">
                      {installPrompt && (
                        <button type="button" onClick={() => void installPetals()} className={`${buttonBase} mb-2 ${roseButton}`}>
                          Install Petals
                        </button>
                      )}
                        <p><span className={`font-medium ${textPrimary}`}>Mac (Safari):</span> Choose <strong className={`font-semibold ${textPrimary}`}>File → Add to Dock</strong>.</p>
                        <p><span className={`font-medium ${textPrimary}`}>Windows:</span> In Chrome or Edge, use <strong className={`font-semibold ${textPrimary}`}>Install</strong> in the address bar or browser menu.</p>
                        <p><span className={`font-medium ${textPrimary}`}>iPhone / iPad:</span> In Safari, tap <strong className={`font-semibold ${textPrimary}`}>Share → Add to Home Screen</strong>.</p>
                        <p><span className={`font-medium ${textPrimary}`}>Android:</span> <strong className={`font-semibold ${textPrimary}`}>Browser menu → Install app</strong> or <strong className={`font-semibold ${textPrimary}`}>Add to Home screen</strong>.</p>
                        <p className="text-[16px]">Tasks may not appear automatically in the installed app. Use a backup to move them if needed.</p>
                    </div>
                  </details>
                )}
                {installMessage && <p role="status" className={`text-[16px] leading-relaxed mt-3 ${textMuted}`}>{installMessage}</p>}
              </div>

              {/* A small, private backup for your garden */}
              <div className={`rounded-2xl border p-4 ${darkMode ? 'bg-[#252729] border-[#484b49]' : 'bg-[#F7F4EE] border-[#d9d2c7]'}`}>
                <h3 className={`text-[21px] font-normal leading-snug [font-family:'Crimson_Pro',serif] ${darkMode ? 'text-stone-100' : 'text-stone-800'}`}>
                  🌱 Keep your garden safe
                </h3>
                <p className={`text-[16px] leading-relaxed mt-2 ${darkMode ? 'text-stone-300' : 'text-stone-600'}`}>
                  <span className={`font-medium ${darkMode ? 'text-stone-100' : 'text-stone-800'}`}>Your tasks stay on this device.</span> Clearing browser data can remove them.
                </p>
                <p className={`text-[16px] leading-relaxed mt-2 ${darkMode ? 'text-stone-300' : 'text-stone-600'}`}>
                  Save a backup to keep your tasks and settings safe or move them to another device. Keep the file private.
                </p>
                <div className="flex flex-wrap gap-2 mt-4">
                  <button type="button" onClick={downloadBackup}
                    className={`${buttonBase} ${sageButton}`}>
                    ↓ Save a backup
                  </button>
                  <button type="button" onClick={() => fileInput.current?.click()}
                    className={`${buttonBase} ${sageButton}`}>
                    ↑ Restore a backup
                  </button>
                  <input ref={fileInput} type="file" accept=".json,application/json" onChange={chooseBackup} className="hidden" />
                </div>
                {pendingBackup && (
                  <div className={`mt-3 rounded-xl p-3 ${darkMode ? 'bg-[#303230]' : 'bg-white/70'}`}>
                    <p className={`text-[16px] leading-relaxed ${textPrimary}`}>
                      Restore {pendingBackup.tasks.length} {pendingBackup.tasks.length === 1 ? 'task' : 'tasks'} and settings? This replaces everything currently on this device. Save a backup first if you want to keep it.
                    </p>
                    <div className="flex gap-3 mt-3">
                      <button type="button" onClick={restore} className={`min-h-11 px-4 rounded-xl border text-[17px] font-normal [font-family:'Crimson_Pro',serif] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ad7386] ${darkMode ? 'bg-stone-200 border-stone-300 text-stone-900' : 'bg-stone-700 border-stone-700 text-white'}`}>Restore backup</button>
                      <button type="button" onClick={() => setPendingBackup(null)} className={`min-h-11 px-4 rounded-xl border text-[17px] font-normal [font-family:'Crimson_Pro',serif] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ad7386] ${darkMode ? 'border-stone-500 text-stone-200' : 'border-stone-400 bg-white text-stone-700'}`}>Cancel</button>
                    </div>
                  </div>
                )}
                {backupMessage && <p role="status" className={`text-[16px] leading-relaxed mt-3 ${textMuted}`}>{backupMessage}</p>}
              </div>

              {/* Sharing is entirely optional and only starts on request. */}
              <div className={sectionCard}>
                <h3 className={`text-[21px] font-normal leading-snug mb-3 [font-family:'Crimson_Pro',serif] ${sectionHeading}`}>Share & feedback</h3>
                <p className={`text-[16px] leading-relaxed ${textMuted}`}>Know someone who might enjoy Petals?</p>
                <div className="flex flex-wrap gap-2 mt-3">
                  <button type="button" onClick={() => void sharePetals()} className={`${buttonBase} ${roseButton}`}>
                    Share Petals
                  </button>
                  <a href="https://tally.so/r/RWPkZJ" target="_blank" rel="noopener noreferrer" className={`${buttonBase} ${roseButton}`}>
                    Share feedback
                  </a>
                </div>
                <p className={`text-[16px] leading-relaxed mt-2 ${textMuted}`}>Opens the feedback form in a new tab.</p>
                {shareMessage && <p role="status" className={`text-[16px] leading-relaxed mt-2 ${textMuted}`}>{shareMessage}</p>}
                {showShareLink && <input aria-label="Petals link to share" readOnly value={shareUrl} onFocus={(event) => event.currentTarget.select()} onClick={(event) => event.currentTarget.select()} className={`w-full min-w-0 min-h-11 mt-2 rounded-xl border px-3 text-[16px] ${inputBg}`} />}
              </div>

              {/* A quiet, optional way to support the maker */}
              <div className={sectionCard}>
                <h3 className={`text-[21px] font-normal leading-snug mb-3 [font-family:'Crimson_Pro',serif] ${sectionHeading}`}>Support Petals</h3>
                <p className={`text-[16px] leading-relaxed ${textMuted}`}>
                  If Petals brings a little calm to your day, you can help it keep growing.
                </p>
                {supportLinks.length > 0 ? (
                  <>
                    <div className="flex flex-wrap gap-2 mt-3">
                      {supportLinks.map((link) => (
                        <a key={link.key} href={link.url} target="_blank" rel="noopener noreferrer"
                          className={`inline-flex items-center justify-center min-h-11 px-5 rounded-xl border text-[17px] font-normal [font-family:'Crimson_Pro',serif] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ad7386] ${darkMode ? 'border-[#615e58] bg-[#33332f] text-stone-100 hover:bg-[#42423c]' : 'border-[#c8bfb1] bg-[#F7F4EE] text-[#514a40] hover:bg-[#efe9dd]'}`}>
                          {link.label}
                        </a>
                      ))}
                    </div>
                    <p className={`text-[16px] leading-relaxed mt-2 ${textMuted}`}>Optional, one-time, opens the provider in a new tab. Payments are handled by the provider — Petals never sees your payment details. <a href="/privacy.html" className="underline underline-offset-2 rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ad7386]">Privacy</a></p>
                  </>
                ) : (
                  <div>
                    <button type="button" disabled
                      className={`inline-flex items-center justify-center min-h-11 mt-3 px-5 rounded-xl border text-[17px] font-normal [font-family:'Crimson_Pro',serif] cursor-not-allowed ${darkMode ? 'border-[#615e58] bg-[#33332f] text-stone-300' : 'border-[#c8bfb1] bg-[#F7F4EE] text-[#62594d]'}`}>
                      Support me ☺️
                    </button>
                    <p className={`text-[16px] mt-2 ${textMuted}`}>Support link coming soon.</p>
                  </div>
                )}
              </div>

            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};
