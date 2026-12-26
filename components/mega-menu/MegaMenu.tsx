'use client';

import { useEffect, useId, useRef } from 'react';
import Link from 'next/link';
import { FiX } from 'react-icons/fi';
import { SHOWROOM_DETAILS, getPhoneLink, getWhatsAppLink } from '@/utils/showroomData';
import styles from './MegaMenu.module.css';

type NavigationLink = { label: string; href: string };

interface MegaMenuProps {
  id: string;
  isOpen: boolean;
  onClose: () => void;
  primaryLinks: readonly NavigationLink[];
  pathname: string;
}

const showroomLinks = [
  { label: 'Vehicle Financing Enquiry', href: '/#finance' },
  { label: 'Accessories & Riding Gear', href: '/accessories' },
  { label: 'Electric Mobility', href: '/electric' },
  { label: 'Showroom Location & Hours', href: '/#dealers' },
  { label: 'Staff Portal', href: '/login' },
];

export function MegaMenu({ id, isOpen, onClose, primaryLinks, pathname }: MegaMenuProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!isOpen || !dialog) return;

    const desktop = window.matchMedia('(min-width: 1025px)');
    const dismissOnDesktop = () => { if (desktop.matches) onClose(); };
    if (desktop.matches) {
      onClose();
      return;
    }

    dialog.showModal();
    desktop.addEventListener('change', dismissOnDesktop);
    return () => {
      desktop.removeEventListener('change', dismissOnDesktop);
      dialog.close();
    };
  }, [isOpen, onClose]);

  const phone = getPhoneLink();
  const whatsapp = getWhatsAppLink();

  return (
    <dialog
      id={id}
      ref={dialogRef}
      className={styles.drawer}
      aria-labelledby={titleId}
      onCancel={(event) => { event.preventDefault(); onClose(); }}
    >
      <div className={styles.header}>
        <h2 id={titleId}>Showroom menu</h2>
        <button type="button" onClick={onClose} aria-label="Close menu" autoFocus>
          <FiX size={22} aria-hidden="true" />
        </button>
      </div>
      <nav aria-label="Main navigation" className={styles.navigation}>
        {[primaryLinks, showroomLinks].map((links, index) => (
          <ul key={index} className={styles.links}>
            {links.map(({ label, href }) => (
              <li key={href}>
                <Link
                  href={href}
                  aria-current={pathname === href ? 'page' : undefined}
                  onClick={onClose}
                >
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        ))}
      </nav>
      <div className={styles.contact}>
        {whatsapp ? (
          <a href={whatsapp} target="_blank" rel="noopener noreferrer">WhatsApp Chat</a>
        ) : (
          <Link href="/#dealers" onClick={onClose}>{SHOWROOM_DETAILS.displayWhatsApp}</Link>
        )}
        {phone ? (
          <a href={phone}>{SHOWROOM_DETAILS.phone}</a>
        ) : (
          <Link href="/#dealers" onClick={onClose}>{SHOWROOM_DETAILS.displayPhone}</Link>
        )}
      </div>
    </dialog>
  );
}
