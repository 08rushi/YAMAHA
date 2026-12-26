'use client';

import { useId, useRef, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/Button';
import {
  answerCatalogueQuestion,
  MAX_CATALOGUE_QUESTION_LENGTH,
  type CatalogueAnswer,
} from '@/lib/catalogue/assistant';
import { BIKES } from '@/utils/bikeData';
import styles from './CatalogueAssistant.module.css';

export function CatalogueAssistant() {
  const inputId = useId();
  const input = useRef<HTMLInputElement>(null);
  const [answer, setAnswer] = useState<CatalogueAnswer>();

  function ask(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const question = input.current?.value.trim();
    if (question) setAnswer(answerCatalogueQuestion(question, BIKES));
  }

  return (
    <details className={styles.assistant}>
      <summary>Ask about a Yamaha model</summary>
      <form className={styles.form} method="dialog" onSubmit={ask}>
        <label htmlFor={inputId}>Catalogue question</label>
        <p id={inputId + '-help'}>Try “What is the seat height of the MT-15?”</p>
        <div className={styles.controls}>
          <input
            id={inputId}
            ref={input}
            type="text"
            required
            maxLength={MAX_CATALOGUE_QUESTION_LENGTH}
            aria-describedby={inputId + '-help'}
            autoComplete="off"
            onChange={() => setAnswer(undefined)}
          />
          <Button type="submit">Find answer</Button>
        </div>
      </form>
      <div role="status" aria-atomic="true" className={styles.answer}>
        {answer && (
          <>
            <p>{answer.text}</p>
            <Link href={answer.link.href} prefetch={false}>{answer.link.label}</Link>
          </>
        )}
      </div>
    </details>
  );
}
