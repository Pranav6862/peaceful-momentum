import React, { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Priority, EnergyTag, TaskLifespan } from '../types';
import { getExpiresAt, getPriorityColor } from '../utils/taskUtils';
import { MAX_TASK_TEXT } from '../utils/limits';

interface TaskInputProps {
  onAdd: (task: {
    text: string;
    priority: Priority;
    energyTag: EnergyTag | null;
    lifespan: TaskLifespan;
    customLifespanDays?: number;
    customLifespanMinutes?: number;
  }) => void;
  darkMode: boolean;
}

const ENERGY_TAGS: EnergyTag[] = [
  '⚡ High Energy',
  '🌙 Low Energy',
  '🧠 Deep Focus',
  '⏱ Quick Task',
  '🎨 Creative',
  '📦 Admin',
];

const PRIORITIES: Priority[] = ['low', 'medium', 'high'];
const LIFESPANS: { value: TaskLifespan; label: string }[] = [
  { value: 'none', label: 'No expiry' },
  { value: '1day', label: '1 day' },
  { value: '3days', label: '3 days' },
  { value: '1week', label: '1 week' },
  { value: 'custom', label: 'Custom' },
];

export const TaskInput: React.FC<TaskInputProps> = ({ onAdd, darkMode }) => {
  const [text, setText] = useState('');
  // expanded: the category rows are showing.
  // keepClosed: the user collapsed them on purpose, so typing must not reopen
  // them. Cleared when a task is added or the panel is opened by hand.
  const [expanded, setExpanded] = useState(false);
  const [keepClosed, setKeepClosed] = useState(false);
  const [priority, setPriority] = useState<Priority>('medium');
  const [energyTag, setEnergyTag] = useState<EnergyTag | null>(null);
  const [lifespan, setLifespan] = useState<TaskLifespan>('none');
  const [customAmount, setCustomAmount] = useState('5');
  const [customUnit, setCustomUnit] = useState<'minutes' | 'hours' | 'days'>('days');
  const [lifespanError, setLifespanError] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  // Choosing a priority, energy tag or lifespan must leave focus where the
  // user put it. Pulling focus back to the text field made the panel feel like
  // it reset, and on touch it dismissed the controls mid-selection.
  const openPanel = () => {
    setKeepClosed(false);
    setExpanded(true);
  };
  const togglePanel = () => {
    if (expanded) {
      setExpanded(false);
      setKeepClosed(true);
    } else {
      openPanel();
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    const amount = Number(customAmount);
    const minutes = customUnit === 'minutes' ? amount : customUnit === 'hours' ? amount * 60 : amount * 1440;
    if (lifespan === 'custom' && (!Number.isSafeInteger(amount) || amount < 1 || !getExpiresAt('custom', undefined, minutes))) {
      setLifespanError('Enter a whole number that makes a valid future date.');
      return;
    }
    setLifespanError('');
    onAdd({
      text: text.trim(),
      priority,
      energyTag,
      lifespan,
      customLifespanDays: lifespan === 'custom' && customUnit === 'days' ? amount : undefined,
      customLifespanMinutes: lifespan === 'custom' && customUnit !== 'days' ? minutes : undefined,
    });
    setText('');
    // Collapse the panel once the task is added. It comes back on the next
    // keystroke (see the input's onChange): focus never leaves the field on
    // Enter, so onFocus alone would never fire again and the categories for
    // the next task would be unreachable.
    setExpanded(false);
    setKeepClosed(false);
    setEnergyTag(null);
    setPriority('medium');
    setLifespan('none');
    setLifespanError('');
    inputRef.current?.focus({ preventScroll: true });
  };

  const bg = darkMode
    ? 'bg-[#211f2c] border-[#403744] focus-within:border-[#a27f90]'
    : 'bg-[#f5efef] border-[#e8dede] focus-within:border-[#cbb1ba]';
  const textColor = darkMode ? 'text-[#f1e9ec]' : 'text-[#4f4b50]';
  const mutedColor = darkMode ? 'text-[#cbbfc8]' : 'text-[#776a70]';
  const inputBg = darkMode ? 'bg-transparent' : 'bg-transparent';
  const pillBg = darkMode ? 'bg-[#302b37] hover:bg-[#3b3340]' : 'bg-[#faf6f5] hover:bg-[#f3e9eb]';
  const pillActive = darkMode ? 'bg-[#4a3946] border-[#a78292]' : 'bg-[#eadddf] border-[#cbb0b8]';
  const pillInactive = darkMode ? 'border-[#514650]' : 'border-[#e6dbdc]';

  return (
    <motion.form
      onSubmit={handleSubmit}
      className={`rounded-2xl border backdrop-blur-sm transition-colors duration-300 ${bg}`}
      layout
    >
      <div className={`flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-4 py-2 rounded-2xl ${darkMode ? 'bg-[#292633]' : 'bg-[#faf6f4]'}`}>
        {/* Priority dot */}
        <motion.button
          type="button"
          className="flex-shrink-0 w-11 h-11 flex items-center justify-center rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#a17989]"
          onClick={() => {
            const idx = PRIORITIES.indexOf(priority);
            setPriority(PRIORITIES[(idx + 1) % PRIORITIES.length]);
          }}
          aria-label={`Priority: ${priority}. Change priority`}
          title="Cycle priority"
          whileTap={{ scale: 0.9 }}
        >
          <span className="w-3 h-3 rounded-full" style={{ backgroundColor: getPriorityColor(priority) }} />
        </motion.button>

        <input
          ref={inputRef}
          type="text"
          aria-label="New task"
          value={text}
          maxLength={MAX_TASK_TEXT}
          onChange={(e) => {
            setText(e.target.value);
            // Open the panel from typing, not just focus: after adding a task
            // the field keeps focus, so onFocus cannot fire again for it.
            // Never override a collapse the user asked for.
            if (e.target.value.trim() && !keepClosed) setExpanded(true);
          }}
          onFocus={() => { if (!keepClosed) setExpanded(true); }}
          placeholder="What's gently on your mind…"
          className={`flex-1 min-w-0 text-[18px] font-normal leading-relaxed outline-none placeholder:italic ${darkMode ? 'placeholder:text-[#b8aeb8]' : 'placeholder:text-[#897b80]'} ${inputBg} ${textColor}`}
          style={{ fontFamily: 'Crimson Pro, serif' }}
        />

        <motion.button
          type="button"
          onClick={togglePanel}
          aria-expanded={expanded}
          aria-controls="task-options"
          aria-label={expanded ? 'Hide task options' : 'Show task options'}
          title={expanded ? 'Hide options' : 'Show options'}
          whileTap={{ scale: 0.9 }}
          className={`flex-shrink-0 w-11 h-11 flex items-center justify-center rounded-full transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#a17989] ${
            expanded
              ? darkMode ? 'text-[#a78292] hover:bg-[#302b37]' : 'text-[#8a6b78] hover:bg-[#efe3e6]'
              : darkMode ? 'text-[#8d8087] hover:bg-[#302b37]' : 'text-[#9a8b90] hover:bg-[#efe3e6]'
          }`}
        >
          {/* A quiet chevron: closed points down, open points up. */}
          <motion.svg
            aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none"
            animate={{ rotate: expanded ? 180 : 0 }}
            transition={{ duration: 0.25, ease: 'easeInOut' }}
          >
            <path d="M6 9l6 6 6-6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
          </motion.svg>
        </motion.button>

        <AnimatePresence>
          {text.trim() && (
            <motion.button
              type="submit"
              aria-label="Add task"
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.8 }}
              whileTap={{ scale: 0.9 }}
              className={`flex-shrink-0 min-h-11 px-3.5 rounded-xl border text-[13px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#a17989] ${darkMode ? 'bg-[#57434f] border-[#9a7888] text-[#f8eff2] hover:bg-[#67515d]' : 'bg-[#eadcde] border-[#cdb5bb] text-[#57454d] hover:bg-[#e3d2d6]'}`}
            >
              Add task
            </motion.button>
          )}
        </AnimatePresence>
      </div>

      <AnimatePresence>
        {expanded && (
          <motion.div
            id="task-options"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.3, ease: 'easeInOut' }}
            className="overflow-hidden"
          >
            <div className="px-4 pb-4 space-y-4">
              {/* Divider */}
              <div className={`h-px ${darkMode ? 'bg-[#4c414b]' : 'bg-[#e7dddd]'}`} />

              {/* Priority */}
              <div>
                <p className={`text-[17px] font-normal leading-snug mb-2 ${mutedColor}`} style={{ fontFamily: 'Crimson Pro, serif' }}>Priority</p>
                <div className="flex flex-wrap gap-2">
                  {PRIORITIES.map((p) => (
                    <motion.button
                      key={p}
                      type="button"
                      whileTap={{ scale: 0.92 }}
                                  onClick={() => { setPriority(p); }}
                      aria-pressed={priority === p}
                      className={`flex items-center min-h-11 gap-1.5 px-3 py-1 rounded-xl capitalize text-[16px] font-normal border transition-colors [font-family:'Crimson_Pro',serif] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#a17989] ${
                        priority === p ? pillActive : `${pillBg} ${pillInactive}`
                      } ${darkMode ? 'text-[#f0e9ed]' : 'text-[#51494d]'}`}
                    >
                      <span
                        className="w-2 h-2 rounded-full"
                        style={{ backgroundColor: getPriorityColor(p) }}
                      />
                      {p}
                      {priority === p && <span aria-hidden="true" className="ml-0.5 opacity-70">✓</span>}
                    </motion.button>
                  ))}
                </div>
              </div>

              {/* Energy tag */}
              <div>
                <p className={`text-[17px] font-normal leading-snug mb-2 ${mutedColor}`} style={{ fontFamily: 'Crimson Pro, serif' }}>Energy</p>
                <div className="flex flex-wrap gap-1.5">
                  {ENERGY_TAGS.map((tag) => (
                    <motion.button
                      key={tag}
                      type="button"
                      whileTap={{ scale: 0.92 }}
                                  onClick={() => { setEnergyTag(energyTag === tag ? null : tag); }}
                      aria-pressed={energyTag === tag}
                      className={`min-h-11 px-2.5 py-1 rounded-xl text-[16px] font-normal border transition-colors [font-family:'Crimson_Pro',serif] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#a17989] ${
                        energyTag === tag ? pillActive : `${pillBg} ${pillInactive}`
                      } ${darkMode ? 'text-[#f0e9ed]' : 'text-[#51494d]'}`}
                    >
                      {tag}
                      {energyTag === tag && <span aria-hidden="true" className="ml-1 opacity-70">✓</span>}
                    </motion.button>
                  ))}
                </div>
              </div>

              {/* Lifespan */}
              <div>
                <p className={`text-[17px] font-normal leading-snug mb-2 ${mutedColor}`} style={{ fontFamily: 'Crimson Pro, serif' }}>Lifespan</p>
                <div className="flex flex-wrap gap-1.5">
                  {LIFESPANS.map((ls) => (
                    <motion.button
                      key={ls.value}
                      type="button"
                      whileTap={{ scale: 0.92 }}
                                  onClick={() => { setLifespan(ls.value); }}
                      aria-pressed={lifespan === ls.value}
                      className={`min-h-11 px-2.5 py-1 rounded-xl text-[16px] font-normal border transition-colors [font-family:'Crimson_Pro',serif] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#a17989] ${
                        lifespan === ls.value ? pillActive : `${pillBg} ${pillInactive}`
                      } ${darkMode ? 'text-[#f0e9ed]' : 'text-[#51494d]'}`}
                    >
                      {ls.label}
                      {lifespan === ls.value && <span aria-hidden="true" className="ml-1 opacity-70">✓</span>}
                    </motion.button>
                  ))}
                </div>
                {lifespan === 'custom' && (
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="flex flex-wrap items-center gap-2 mt-2"
                  >
                    <label htmlFor="custom-lifespan" className={`text-[13px] ${mutedColor}`}>After</label>
                    <input
                      id="custom-lifespan"
                      type="number"
                      inputMode="numeric"
                      min={1}
                      step={1}
                      required
                      value={customAmount}
                      onChange={(e) => { setCustomAmount(e.target.value); setLifespanError(''); }}
                      className={`w-20 min-h-11 rounded-xl border px-3 text-[16px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#a17989] ${darkMode ? 'bg-[#302b37] border-[#514650] text-[#f0e9ed]' : 'bg-[#faf6f5] border-[#e6dbdc] text-[#51494d]'}`}
                    />
                    <select aria-label="Lifespan unit" value={customUnit} onChange={(e) => { setCustomUnit(e.target.value as 'minutes' | 'hours' | 'days'); setLifespanError(''); }}
                      className={`min-h-11 rounded-xl border px-3 text-[14px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#a17989] ${darkMode ? 'bg-[#302b37] border-[#514650] text-[#f0e9ed]' : 'bg-[#faf6f5] border-[#e6dbdc] text-[#51494d]'}`}>
                      <option value="minutes">Minutes</option>
                      <option value="hours">Hours</option>
                      <option value="days">Days</option>
                    </select>
                    {lifespanError && <span role="alert" className={`text-[12px] ${mutedColor}`}>{lifespanError}</span>}
                  </motion.div>
                )}
              </div>

              {/* Hide the rows without losing what has been typed. */}
              <button
                type="button"
                onClick={() => { setExpanded(false); setKeepClosed(true); }}
                className={`min-h-11 px-3 rounded-xl text-[13px] ${mutedColor} hover:bg-stone-200/50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#a17989] transition-colors`}
              >
                Hide options
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.form>
  );
};
