import React, { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Priority, EnergyTag, TaskLifespan } from '../types';
import { getPriorityColor } from '../utils/taskUtils';

interface TaskInputProps {
  onAdd: (task: {
    text: string;
    priority: Priority;
    energyTag: EnergyTag | null;
    lifespan: TaskLifespan;
    customLifespanDays?: number;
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
  const [expanded, setExpanded] = useState(false);
  const [priority, setPriority] = useState<Priority>('medium');
  const [energyTag, setEnergyTag] = useState<EnergyTag | null>(null);
  const [lifespan, setLifespan] = useState<TaskLifespan>('none');
  const [customDays, setCustomDays] = useState(5);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    onAdd({
      text: text.trim(),
      priority,
      energyTag,
      lifespan,
      customLifespanDays: lifespan === 'custom' ? customDays : undefined,
    });
    setText('');
    setExpanded(false);
    setEnergyTag(null);
    setPriority('medium');
    setLifespan('none');
  };

  const bg = darkMode
    ? 'bg-[#292b29] border-[#4c514a] focus-within:border-[#869a83]'
    : 'bg-[#f3f0ea] border-[#dedcd3] focus-within:border-[#a9b8a4]';
  const textColor = darkMode ? 'text-[#f1eee8]' : 'text-[#454a45]';
  const mutedColor = darkMode ? 'text-[#c7cbc0]' : 'text-[#687164]';
  const inputBg = darkMode ? 'bg-transparent' : 'bg-transparent';
  const pillBg = darkMode ? 'bg-[#32342f] hover:bg-[#3c403a]' : 'bg-[#faf9f5] hover:bg-[#f1f3ec]';
  const pillActive = darkMode ? 'bg-[#465248] border-[#899d88]' : 'bg-[#e1e9dd] border-[#acbda9]';
  const pillInactive = darkMode ? 'border-[#50534c]' : 'border-[#e1ded6]';

  return (
    <motion.form
      onSubmit={handleSubmit}
      className={`rounded-2xl border backdrop-blur-sm transition-colors duration-300 ${bg}`}
      layout
    >
      <div className={`flex items-center gap-2 px-3 sm:px-4 py-2 rounded-2xl ${darkMode ? 'bg-[#30332f]' : 'bg-[#f9f8f3]'}`}>
        {/* Priority dot */}
        <motion.button
          type="button"
          className="flex-shrink-0 w-11 h-11 flex items-center justify-center rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#728c76]"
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
          onChange={(e) => setText(e.target.value)}
          onFocus={() => setExpanded(true)}
          placeholder="What's gently on your mind…"
          className={`flex-1 min-w-0 text-[16px] font-normal leading-relaxed outline-none ${darkMode ? 'placeholder:text-[#b0b7ab]' : 'placeholder:text-[#7a8577]'} ${inputBg} ${textColor}`}
          style={{ fontFamily: 'Inter, sans-serif' }}
        />

        <AnimatePresence>
          {text.trim() && (
            <motion.button
              type="submit"
              aria-label="Add task"
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.8 }}
              whileTap={{ scale: 0.9 }}
              className={`flex-shrink-0 min-h-11 px-3.5 rounded-xl border text-[13px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#728c76] ${darkMode ? 'bg-[#4c5d4f] border-[#809681] text-[#f5f7f1] hover:bg-[#596b5c]' : 'bg-[#d7e4d4] border-[#afc3ad] text-[#304d36] hover:bg-[#cadcc8]'}`}
            >
              Add task
            </motion.button>
          )}
        </AnimatePresence>
      </div>

      <AnimatePresence>
        {expanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.3, ease: 'easeInOut' }}
            className="overflow-hidden"
          >
            <div className="px-4 pb-4 space-y-4">
              {/* Divider */}
              <div className={`h-px ${darkMode ? 'bg-[#4b5048]' : 'bg-[#dfded5]'}`} />

              {/* Priority */}
              <div>
                <p className={`text-[13px] font-medium mb-2 ${mutedColor}`}>Priority</p>
                <div className="flex flex-wrap gap-2">
                  {PRIORITIES.map((p) => (
                    <motion.button
                      key={p}
                      type="button"
                      whileTap={{ scale: 0.92 }}
                      onClick={() => setPriority(p)}
                      aria-pressed={priority === p}
                      className={`flex items-center min-h-11 gap-1.5 px-3 py-1 rounded-xl text-[13px] font-normal border transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#728c76] ${
                        priority === p ? pillActive : `${pillBg} ${pillInactive}`
                      } ${darkMode ? 'text-[#efeee8]' : 'text-[#444c43]'}`}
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
                <p className={`text-[13px] font-medium mb-2 ${mutedColor}`}>Energy</p>
                <div className="flex flex-wrap gap-1.5">
                  {ENERGY_TAGS.map((tag) => (
                    <motion.button
                      key={tag}
                      type="button"
                      whileTap={{ scale: 0.92 }}
                      onClick={() => setEnergyTag(energyTag === tag ? null : tag)}
                      aria-pressed={energyTag === tag}
                      className={`min-h-11 px-2.5 py-1 rounded-xl text-[13px] font-normal border transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#728c76] ${
                        energyTag === tag ? pillActive : `${pillBg} ${pillInactive}`
                      } ${darkMode ? 'text-[#efeee8]' : 'text-[#444c43]'}`}
                    >
                      {tag}
                      {energyTag === tag && <span aria-hidden="true" className="ml-1 opacity-70">✓</span>}
                    </motion.button>
                  ))}
                </div>
              </div>

              {/* Lifespan */}
              <div>
                <p className={`text-[13px] font-medium mb-2 ${mutedColor}`}>Lifespan</p>
                <div className="flex flex-wrap gap-1.5">
                  {LIFESPANS.map((ls) => (
                    <motion.button
                      key={ls.value}
                      type="button"
                      whileTap={{ scale: 0.92 }}
                      onClick={() => setLifespan(ls.value)}
                      aria-pressed={lifespan === ls.value}
                      className={`min-h-11 px-2.5 py-1 rounded-xl text-[13px] font-normal border transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#728c76] ${
                        lifespan === ls.value ? pillActive : `${pillBg} ${pillInactive}`
                      } ${darkMode ? 'text-[#efeee8]' : 'text-[#444c43]'}`}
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
                    className="flex items-center gap-2 mt-2"
                  >
                    <input
                      type="range"
                      aria-label="Custom lifespan in days"
                      min={1}
                      max={30}
                      value={customDays}
                      onChange={(e) => setCustomDays(Number(e.target.value))}
                      className="flex-1 accent-[#849b80]"
                    />
                    <span className={`text-[12px] w-16 ${mutedColor}`}>{customDays} days</span>
                  </motion.div>
                )}
              </div>

              {/* Cancel */}
              <button
                type="button"
                onClick={() => { setExpanded(false); setText(''); }}
                className={`min-h-11 px-3 rounded-xl text-[13px] ${mutedColor} hover:bg-stone-200/50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#728c76] transition-colors`}
              >
                Cancel
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.form>
  );
};
