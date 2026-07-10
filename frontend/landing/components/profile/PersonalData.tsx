'use client';

import { useRef, useState, type ChangeEvent, type FormEvent } from 'react';

import { ApiError } from '@/lib/api';
import { getAccessToken } from '@/lib/auth-api';
import { useAuth } from '@/lib/auth';
import { requestEmailChange, updateName, uploadAvatar } from '@/lib/user-api';

import styles from './profile.module.css';

function formatJoinDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' });
}

function requireToken(): string {
  const token = getAccessToken();
  if (token === null) throw new ApiError(401, 'Сессия истекла. Войдите заново.');
  return token;
}

function messageFrom(err: unknown, fallback: string): string {
  return err instanceof ApiError ? err.message : fallback;
}

export function PersonalData() {
  const { user, applyUser } = useAuth();
  const fileRef = useRef<HTMLInputElement>(null);

  const [editing, setEditing] = useState<'name' | 'email' | null>(null);
  const [nameValue, setNameValue] = useState('');
  const [emailValue, setEmailValue] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  if (!user) return null;

  const reset = () => {
    setError(null);
    setNotice(null);
  };

  function startName() {
    reset();
    setNameValue(user!.full_name);
    setEditing('name');
  }

  function startEmail() {
    reset();
    setEmailValue('');
    setEditing('email');
  }

  async function saveName(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const updated = await updateName(requireToken(), nameValue.trim());
      applyUser(updated);
      setEditing(null);
      setNotice('Имя обновлено.');
    } catch (err) {
      setError(messageFrom(err, 'Не удалось сохранить имя.'));
    } finally {
      setBusy(false);
    }
  }

  async function saveEmail(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    const target = emailValue.trim();
    try {
      await requestEmailChange(requireToken(), target);
      setEditing(null);
      setNotice(
        `Письмо со ссылкой отправлено на ${target}. Почта изменится после подтверждения.`,
      );
    } catch (err) {
      setError(messageFrom(err, 'Не удалось отправить письмо.'));
    } finally {
      setBusy(false);
    }
  }

  async function onAvatarChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    setBusy(true);
    reset();
    try {
      const updated = await uploadAvatar(requireToken(), file);
      applyUser(updated);
      setNotice('Фото профиля обновлено.');
    } catch (err) {
      setError(messageFrom(err, 'Не удалось загрузить фото.'));
    } finally {
      setBusy(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  }

  const initial = (user.full_name.trim().charAt(0) || user.email.charAt(0) || '?').toUpperCase();

  return (
    <>
      <header>
        <h1 className={styles.pageTitle}>Личные данные</h1>
        <p className={styles.pageSub}>Основная информация твоего аккаунта.</p>
      </header>

      <div className={styles.panel}>
        <div className={styles.avatarBlock}>
          {user.avatar_url ? (
            // Served from the gateway (/media), not a build-time asset — plain <img>.
            <img className={styles.avatarLarge} src={user.avatar_url} alt="Фото профиля" />
          ) : (
            <span className={`${styles.avatarLarge} ${styles.avatarFallback}`} aria-hidden="true">
              {initial}
            </span>
          )}
          <div className={styles.avatarMeta}>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={() => fileRef.current?.click()}
              disabled={busy}
            >
              {busy ? 'Подождите…' : 'Изменить фото'}
            </button>
            <p className={styles.avatarHint}>PNG, JPEG или WebP, до 2 МБ.</p>
          </div>
          <input
            ref={fileRef}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            className={styles.fileInput}
            onChange={onAvatarChange}
          />
        </div>

        {notice && <div className={styles.successMsg}>{notice}</div>}
        {error && <div className={styles.errorMsg}>{error}</div>}

        <dl className={styles.rows}>
          <div className={styles.row}>
            <dt className={styles.rowLabel}>Имя</dt>
            <dd className={styles.rowValue}>
              {editing === 'name' ? (
                <form className={styles.editForm} onSubmit={saveName}>
                  <input
                    className={styles.textInput}
                    value={nameValue}
                    onChange={(e) => setNameValue(e.target.value)}
                    maxLength={200}
                    required
                    autoFocus
                  />
                  <div className={styles.editActions}>
                    <button type="submit" className="btn btn-primary btn-sm" disabled={busy}>
                      Сохранить
                    </button>
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      onClick={() => setEditing(null)}
                    >
                      Отмена
                    </button>
                  </div>
                </form>
              ) : (
                <div className={styles.valueRow}>
                  <span>{user.full_name}</span>
                  <button type="button" className={styles.editBtn} onClick={startName}>
                    Изменить
                  </button>
                </div>
              )}
            </dd>
          </div>

          <div className={styles.row}>
            <dt className={styles.rowLabel}>Email</dt>
            <dd className={styles.rowValue}>
              {editing === 'email' ? (
                <form className={styles.editForm} onSubmit={saveEmail}>
                  <input
                    className={styles.textInput}
                    type="email"
                    value={emailValue}
                    onChange={(e) => setEmailValue(e.target.value)}
                    placeholder="Новый адрес почты"
                    required
                    autoFocus
                  />
                  <p className={styles.fieldHint}>
                    На новый адрес придёт письмо со ссылкой. Почта изменится только после
                    подтверждения.
                  </p>
                  <div className={styles.editActions}>
                    <button type="submit" className="btn btn-primary btn-sm" disabled={busy}>
                      Отправить письмо
                    </button>
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      onClick={() => setEditing(null)}
                    >
                      Отмена
                    </button>
                  </div>
                </form>
              ) : (
                <div className={styles.valueRow}>
                  <span>{user.email}</span>
                  <button type="button" className={styles.editBtn} onClick={startEmail}>
                    Изменить
                  </button>
                </div>
              )}
            </dd>
          </div>

          <div className={styles.row}>
            <dt className={styles.rowLabel}>На платформе с</dt>
            <dd className={styles.rowValue}>{formatJoinDate(user.created_at)}</dd>
          </div>
        </dl>
      </div>
    </>
  );
}
