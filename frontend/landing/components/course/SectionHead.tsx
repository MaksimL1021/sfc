import type { ReactNode } from 'react';

import styles from './SectionHead.module.css';

/**
 * ШАД-style section heading — large, tight, with the signature green underline
 * accent sitting just below the text (text-width, not full-width).
 */
export function SectionHead({ children, className }: { children: ReactNode; className?: string }) {
  return <h2 className={`${styles.head} ${className ?? ''}`.trim()}>{children}</h2>;
}
