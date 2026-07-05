'use client';

import { useAuth } from '@/lib/auth';

import styles from './profile.module.css';

function formatJoinDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' });
}

export function PersonalData() {
  const { user } = useAuth();
  if (!user) return null;

  const rows = [
    { label: 'Имя', value: user.full_name },
    { label: 'Email', value: user.email },
    { label: 'Пароль', value: '••••••••' },
    { label: 'На платформе с', value: formatJoinDate(user.created_at) },
  ];

  return (
    <>
      <header>
        <h1 className={styles.pageTitle}>Личные данные</h1>
        <p className={styles.pageSub}>Основная информация твоего аккаунта.</p>
      </header>

      <div className={styles.panel}>
        <dl className={styles.rows}>
          {rows.map((row) => (
            <div key={row.label} className={styles.row}>
              <dt className={styles.rowLabel}>{row.label}</dt>
              <dd className={styles.rowValue}>{row.value}</dd>
            </div>
          ))}
        </dl>
        <p className={styles.note}>Редактирование данных появится позже.</p>
      </div>
    </>
  );
}
