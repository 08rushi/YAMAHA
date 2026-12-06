'use client';
import { useEffect, useId, useRef, type ReactNode } from 'react';
import styles from './OwnerDashboard.module.css';

/** Accessible popup built on the native <dialog>: focus trap, Esc to close, focus restored on close. */
export default function Modal({ title, description, onClose, children }: { title: string; description?: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  useEffect(() => {
    const dialog = ref.current;
    if (dialog && !dialog.open) dialog.showModal();
    return () => { if (dialog?.open) dialog.close(); };
  }, []);
  return (
    <dialog
      ref={ref}
      className={styles.modal}
      aria-labelledby={titleId}
      onCancel={(e) => { e.preventDefault(); onClose(); }}
      onClick={(e) => { if (e.target === ref.current) onClose(); }}
    >
      <div className={styles.modalHeader}>
        <div><h2 id={titleId}>{title}</h2>{description && <p>{description}</p>}</div>
        <button type="button" className={styles.modalClose} onClick={onClose} aria-label="Close dialog">×</button>
      </div>
      <div className={styles.modalBody}>{children}</div>
    </dialog>
  );
}
