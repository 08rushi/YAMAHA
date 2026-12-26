'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { todayInIST } from './istDate';

export function useTodayInIST() {
  const [today, setToday] = useState(() => todayInIST());

  useEffect(() => {
    let timer: number;
    function syncDate() {
      const now = new Date();
      const day = todayInIST(now);
      setToday(day);
      // Recompute on resume because a sleeping browser may miss midnight.
      const nextMidnight = Date.parse(day + 'T00:00:00+05:30') + 86_400_000;
      window.clearTimeout(timer);
      timer = window.setTimeout(syncDate, nextMidnight - now.getTime());
    }
    syncDate();
    window.addEventListener('focus', syncDate);
    window.addEventListener('pageshow', syncDate);
    document.addEventListener('visibilitychange', syncDate);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('focus', syncDate);
      window.removeEventListener('pageshow', syncDate);
      document.removeEventListener('visibilitychange', syncDate);
    };
  }, []);

  return today;
}

interface Props {
  today: string;
  label: string;
  className: string;
  errorClassName: string;
}

export default function ServiceDateField({ today, label, className, errorClassName }: Props) {
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const [selected, setSelected] = useState<string | null>(null);

  useEffect(() => {
    const form = input.current?.form;
    const resetDate = () => setSelected(null);
    form?.addEventListener('reset', resetDate);
    return () => form?.removeEventListener('reset', resetDate);
  }, []);

  const expired = selected !== null && selected !== '' && selected < today;
  return (
    <div className={className}>
      <label htmlFor={id}>{label} (IST) *</label>
      <input
        ref={input}
        id={id}
        name="service_date"
        type="date"
        value={selected ?? today}
        onChange={event => setSelected(event.target.value)}
        min={today}
        required
        aria-invalid={expired || undefined}
        aria-describedby={expired ? id + '-error' : undefined}
      />
      {expired && (
        <p id={id + '-error'} role="alert" className={errorClassName}>
          This date has passed in India. Choose today or a later date.
        </p>
      )}
    </div>
  );
}
