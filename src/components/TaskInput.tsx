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
  const [customDays, setCustomDays] = useState('5');
  const inputRef = useRef<HTMLInputElement>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    onAdd({
      text: text.trim(),
      priority,
      energyTag,
      lifespan,
      customLifespanDays: lifespan === 'custom' ? Number(customDays) : undefined,
    });
    setText('');
    setExpanded(false);
    setEnergyTag(null);
    setPriority('medium');
    setLifespan('none');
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
      <div className={`flex items-center gap-2 px-3 sm:px-4 py-2 rounded-2xl ${darkMode ? 'bg-[#292633]' : 'bg-[#faf6f4]'}`}>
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
          onChange={(e) => setText(e.target.value)}
          onFocus={() => setExpanded(true)}
          placeholder="What's gently on your mind…"
          className={`flex-1 min-w-0 text-[18px] font-normal leading-relaxed outline-none placeholder:italic ${darkMode ? 'placeholder:text-[#b8aeb8]' : 'placeholder:text-[#897b80]'} ${inputBg} ${textColor}`}
          style={{ fontFamily: 'Crimson Pro, serif' }}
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
                      onClick={() => setPriority(p)}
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
                      onClick={() => setEnergyTag(energyTag === tag ? null : tag)}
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
                      onClick={() => setLifespan(ls.value)}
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
                    className="flex items-center gap-2 mt-2"
                  >
                    <label htmlFor="custom-lifespan" className={`text-[13px] ${mutedColor}`}>Days</label>
                    <input
                      id="custom-lifespan"
                      type="number"
                      inputMode="numeric"
                      min={1}
                      max={30}
                      step={1}
                      required
                      value={customDays}
                      onChange={(e) => setCustomDays(e.target.value)}
                      className={`w-20 min-h-11 rounded-xl border px-3 text-[16px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#a17989] ${darkMode ? 'bg-[#302b37] border-[#514650] text-[#f0e9ed]' : 'bg-[#faf6f5] border-[#e6dbdc] text-[#51494d]'}`}
                    />
                    <span className={`text-[12px] ${mutedColor}`}>1–30 days</span>
                  </motion.div>
                )}
              </div>

              {/* Cancel */}
              <button
                type="button"
                onClick={() => { setExpanded(false); setText(''); }}
                className={`min-h-11 px-3 rounded-xl text-[13px] ${mutedColor} hover:bg-stone-200/50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#a17989] transition-colors`}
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
