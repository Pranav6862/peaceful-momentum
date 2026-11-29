// src/components/TaskItem.tsx
import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Task, Priority } from '../types';
import { MAX_TASK_TEXT } from '../utils/limits';
import {
  getPriorityColor,
  getAgingOpacity,
  getAgingTint,
  formatRelativeDate,
  formatTimeRemaining,
  isExpired,
} from '../utils/taskUtils';

interface TaskItemProps {
  task: Task;
  now: number;
  darkMode: boolean;
  onComplete: (id: string) => void;
  onEdit: (id: string, text: string, priority: Priority) => void;
  onDelete: (id: string) => void;
  onArchive: (id: string) => void;
}

export const TaskItem: React.FC<TaskItemProps> = ({
  task,
  now,
  darkMode,
  onComplete,
  onEdit,
  onDelete,
  onArchive,
}) => {
  const [showActions, setShowActions] = useState(false);
  const [isLeaving, setIsLeaving] = useState(false);
  const [editing, setEditing] = useState(false);
  const [editText, setEditText] = useState(task.text);
  const [editPriority, setEditPriority] = useState<Priority>(task.priority);

  const aging = getAgingOpacity(task);
  const tint = getAgingTint(task);
  const expired = isExpired(task);
  const remaining = task.status === 'active' && task.expiresAt ? formatTimeRemaining(task.expiresAt, now) : null;
  const isCompleted = task.status === 'completed';

  // Priority visual weight system
  // High: full presence, soft rose left accent
  // Medium: calm baseline, no accent
  // Low: slightly airy, softer opacity
  const priorityOpacity =
    isCompleted
      ? 1 // let completed style handle opacity
      : task.priority === 'low'
      ? 0.82
      : 1;

  const priorityLeftAccent =
    !isCompleted && task.priority === 'high'
      ? darkMode
        ? 'border-l-2 border-l-rose-400/50'
        : 'border-l-2 border-l-rose-300/70'
      : 'border-l-2 border-l-transparent';

  // Aging background tint
  const agingTintColor = darkMode
    ? `rgba(180, 140, 60, ${tint * 0.08})`
    : `rgba(240, 210, 120, ${tint * 0.12})`;

  const baseBg = darkMode
    ? 'bg-[#1e1e2e] border-[#2e2e3e]'
    : 'bg-white/80 border-rose-100/50';

  const completedStyle = isCompleted
    ? darkMode
      ? 'opacity-50'
      : 'opacity-45'
    : '';

  const handleComplete = () => {
    onComplete(task.id);
  };

  const handleDelete = () => {
    setIsLeaving(true);
    setTimeout(() => onDelete(task.id), 300);
  };

  const handleArchive = () => {
    setIsLeaving(true);
    setTimeout(() => onArchive(task.id), 300);
  };

  if (editing) {
    return (
      <motion.form layout onSubmit={(event) => {
        event.preventDefault();
        if (!editText.trim()) return;
        onEdit(task.id, editText, editPriority);
        setEditing(false);
        setShowActions(false);
      }} className={`rounded-2xl border p-4 space-y-3 ${baseBg}`}>
        <label className={`block text-[12px] ${darkMode ? 'text-slate-400' : 'text-slate-500'}`} htmlFor={`edit-${task.id}`}>Edit task</label>
        <input id={`edit-${task.id}`} autoFocus maxLength={MAX_TASK_TEXT} value={editText} onChange={(event) => setEditText(event.target.value)}
          className={`w-full rounded-xl border px-3 py-2 text-[14px] ${darkMode ? 'bg-[#2a2a3e] border-[#3a3a4e] text-rose-100' : 'bg-white border-rose-200 text-slate-700'}`} />
        <div className="flex flex-wrap gap-2" role="group" aria-label="Task priority">
          {(['high', 'medium', 'low'] as Priority[]).map((priority) => (
            <button key={priority} type="button" aria-pressed={editPriority === priority} onClick={() => setEditPriority(priority)}
              className={`min-h-9 px-3 rounded-full border text-[12px] capitalize ${editPriority === priority ? darkMode ? 'bg-[#3a2a3e] border-rose-400/60 text-rose-100' : 'bg-rose-100 border-rose-300 text-slate-700' : darkMode ? 'border-[#3a3a4e] text-slate-300' : 'border-rose-100 text-slate-600'}`}>
              {priority}
            </button>
          ))}
        </div>
        <div className="flex gap-2">
          <button type="submit" disabled={!editText.trim()} className={`min-h-10 px-4 rounded-xl border text-[13px] disabled:opacity-50 ${darkMode ? 'bg-[#3a2a3e] border-rose-400/40 text-rose-100' : 'bg-rose-50 border-rose-200 text-slate-700'}`}>Save</button>
          <button type="button" onClick={() => { setEditing(false); setShowActions(false); }} className={`min-h-10 px-3 text-[13px] ${darkMode ? 'text-slate-400' : 'text-slate-500'}`}>Cancel</button>
        </div>
      </motion.form>
    );
  }

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 12, scale: 0.98 }}
      animate={{
        opacity: isLeaving ? 0 : aging * priorityOpacity,
        y: 0,
        scale: isLeaving ? 0.96 : 1,
        x: isLeaving ? -20 : 0,
      }}
      exit={{ opacity: 0, y: -8, scale: 0.96, transition: { duration: 0.25 } }}
      transition={{ duration: 0.3, ease: 'easeOut' }}
      className={`
        relative rounded-2xl border backdrop-blur-sm overflow-hidden
        transition-colors duration-300
        ${baseBg}
        ${completedStyle}
        ${priorityLeftAccent}
      `}
      style={{ backgroundColor: agingTintColor || undefined }}
    >
      <div className="flex flex-wrap items-start gap-x-2 gap-y-1 px-3 sm:px-4 py-2">
        {/* Checkbox */}
        <motion.button
          type="button"
          className="flex-shrink-0 w-11 h-11 flex items-center justify-center rounded-full focus-visible:outline-2 focus-visible:outline-offset-2"
          onClick={handleComplete}
          aria-label={isCompleted ? 'Mark task active' : 'Complete task'}
          data-sound={isCompleted ? 'click' : 'complete'}
          whileTap={{ scale: 0.85 }}
        >
          <motion.div
            className={`w-5 h-5 rounded-full border-2 flex items-center justify-center transition-all duration-300 ${
              isCompleted
                ? 'border-rose-300 bg-rose-300/80'
                : darkMode
                ? 'border-[#4a4a5e] hover:border-rose-400'
                : 'border-rose-200 hover:border-rose-400'
            }`}
          >
            <AnimatePresence>
              {isCompleted && (
                <motion.svg
                  initial={{ scale: 0, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={{ scale: 0, opacity: 0 }}
                  transition={{ type: 'spring', stiffness: 400, damping: 20 }}
                  width="10"
                  height="8"
                  viewBox="0 0 10 8"
                  fill="none"
                >
                  <path
                    d="M1 4L3.5 6.5L9 1"
                    stroke="white"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </motion.svg>
              )}
            </AnimatePresence>
          </motion.div>
        </motion.button>

        {/* Content */}
        <div className="flex-1 min-w-0 py-2">
          <div className="flex items-start gap-2 flex-wrap">
            {/* Priority dot */}
            <span
              className="flex-shrink-0 w-2 h-2 rounded-full mt-1.5"
              style={{ backgroundColor: getPriorityColor(task.priority) }}
            />
            {/* Text */}
            <p
              className={`
                text-[14px] leading-relaxed flex-1 min-w-0 break-words [overflow-wrap:anywhere]
                transition-all duration-500
                ${task.priority === 'high' && !isCompleted
                  ? 'font-normal'
                  : 'font-light'
                }
                ${isCompleted
                  ? darkMode
                    ? 'line-through text-slate-500'
                    : 'line-through text-slate-400'
                  : task.priority === 'low'
                  ? darkMode
                    ? 'text-rose-50/70'
                    : 'text-slate-500'
                  : darkMode
                  ? 'text-rose-50'
                  : 'text-slate-700'
                }
              `}
              style={{ fontFamily: 'Inter, sans-serif' }}
            >
              {task.text}
            </p>
          </div>

          {/* Meta row */}
          <div className="flex items-center gap-2 mt-1.5 flex-wrap">
            {task.energyTag && (
              <span
                className={`text-[11px] px-2 py-0.5 rounded-full ${
                  darkMode
                    ? 'bg-[#2a2a3e] text-slate-400'
                    : 'bg-rose-50 text-slate-500'
                }`}
              >
                {task.energyTag}
              </span>
            )}
            <span
              className={`text-[11px] ${
                darkMode ? 'text-slate-500' : 'text-slate-400'
              }`}
            >
              {formatRelativeDate(task.createdAt)}
            </span>
            {task.carryForwardCount > 0 && (
              <span
                className={`text-[11px] italic ${
                  darkMode ? 'text-slate-500' : 'text-slate-400'
                }`}
              >
                carried ×{task.carryForwardCount}
              </span>
            )}
          </div>
        </div>

        {/* Actions are deliberately available by touch, mouse, and keyboard. */}
        <div className="ml-auto flex flex-shrink-0 items-center gap-1">
          {remaining && (
            <span title="When its lifespan ends, this task moves to the Forgotten Drawer." className={`whitespace-nowrap text-[13px] leading-none italic [font-family:'Crimson_Pro',serif] ${darkMode ? 'text-[#c9b8c0]' : 'text-[#796970]'}`}>
              {expired ? 'Moving to the drawer' : remaining}
            </span>
          )}
          <motion.button type="button" onClick={() => setShowActions((visible) => !visible)}
            aria-label="Task options" aria-expanded={showActions}
            className={`w-11 h-11 flex-shrink-0 rounded-full text-lg leading-none ${darkMode ? 'text-slate-400 hover:bg-[#2a2a3e]' : 'text-slate-500 hover:bg-rose-50'}`}>
            ⋯
          </motion.button>
        </div>
        <AnimatePresence>
          {showActions && (
            <motion.div
              initial={{ opacity: 0, x: 8 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 8 }}
              transition={{ duration: 0.15 }}
              className="w-full flex flex-wrap items-center justify-end gap-1"
            >
              <motion.button
                type="button" aria-label="Edit task" title="Edit task"
                whileTap={{ scale: 0.85 }}
                onClick={() => { setEditText(task.text); setEditPriority(task.priority); setEditing(true); }}
                className={`min-h-11 px-3 rounded-xl flex items-center justify-center gap-1 text-[13px] ${darkMode ? 'text-slate-300 hover:bg-[#2a2a3e]' : 'text-slate-600 hover:bg-rose-50'}`}
              >
                <span aria-hidden="true">✎</span> Edit
              </motion.button>
              <motion.button
                type="button" aria-label="Archive task"
                whileTap={{ scale: 0.85 }}
                onClick={handleArchive}
                className={`min-h-11 px-3 rounded-xl flex items-center justify-center gap-1 text-[13px] transition-colors ${
                  darkMode
                    ? 'hover:bg-[#2a2a3e] text-slate-400 hover:text-slate-300'
                    : 'hover:bg-rose-50 text-slate-400 hover:text-slate-600'
                }`}
                title="Archive"
              >
                <span aria-hidden="true">📁</span> Archive
              </motion.button>
              <motion.button
                type="button" aria-label="Remove task to forgotten drawer"
                whileTap={{ scale: 0.85 }}
                onClick={handleDelete}
                className={`min-h-11 px-3 rounded-xl flex items-center justify-center gap-1 text-[13px] transition-colors ${
                  darkMode
                    ? 'hover:bg-[#2a2a3e] text-slate-400 hover:text-rose-400'
                    : 'hover:bg-rose-50 text-slate-400 hover:text-rose-400'
                }`}
                title="Remove to forgotten drawer"
              >
                <span aria-hidden="true">×</span> Remove
              </motion.button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </motion.div>
  );
};
