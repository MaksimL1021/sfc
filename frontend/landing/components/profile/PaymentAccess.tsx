'use client';

import Link from 'next/link';

import { useAuth } from '@/lib/auth';
import { accessState, canRenew, COURSES, isClosed, isGoneForUser } from '@/lib/courses';

import styles from './profile.module.css';

/**
 * «Оплата и доступ» — курсы, которые пользователь купил (owned), оформление как в
 * профиле (заголовок + строка доступа + максимум одна кнопка). Кнопок только две
 * ситуации:
 * - помесячный курс «под ключ», оплаченный НЕ до последнего дня → «Продлить»
 *   (и при активном доступе, и при истёкшем — возобновить можно в обоих случаях);
 * - всё остальное (разовые курсы, флагман, оплаченный разом) → без кнопки, просто
 *   висит с текущим статусом доступа.
 * Не купил ничего → пустое состояние со ссылкой в каталог, где покупают. Владение
 * и активность пока из мока + dev-превью, до сервисов courses/access.
 */
export function PaymentAccess() {
  const { user, isAuthed, coursesPreview } = useAuth();
  if (!user) return null;

  // Купленные курсы с каким-либо доступом. Не показываем: 'none' (не купил / нет
  // доступа) и разовый с истёкшим доступом (он фактически исчез с платформы).
  const owned = COURSES.filter((course) => {
    if (!course.owned || isClosed(course)) return false;
    const access = accessState(course, isAuthed, coursesPreview);
    return access !== 'none' && !isGoneForUser(course, access);
  });

  return (
    <>
      <header>
        <h1 className={styles.pageTitle}>Оплата и доступ</h1>
        <p className={styles.pageSub}>Твои курсы, доступ и продление.</p>
      </header>

      {owned.length > 0 ? (
        <div className={styles.panel}>
          <div className={styles.access}>
            {owned.map((course) => {
              const access = accessState(course, isAuthed, coursesPreview);

              return (
                <div key={course.id} className={styles.accessCard}>
                  <div className={styles.accessInfo}>
                    <p className={styles.accessTitle}>{course.title}</p>
                    {access === 'active' && (
                      <span className={`${styles.accessStatus} ${styles.statusActive}`}>
                        <span className={`${styles.dot} ${styles.dotActive}`} aria-hidden="true" />
                        {course.accessUntil
                          ? `Доступ активен до ${course.accessUntil}`
                          : 'Доступ активен'}
                      </span>
                    )}
                    {access === 'expired' && (
                      <span className={`${styles.accessStatus} ${styles.statusExpired}`}>
                        <span className={`${styles.dot} ${styles.dotExpired}`} aria-hidden="true" />
                        Доступ истёк
                      </span>
                    )}
                  </div>

                  {/* Продлить — помесячный флагман, пока есть куда продлевать (canRenew).
                      Иначе неактивная кнопка-статус, чтобы карточка не выглядела пустой. */}
                  {canRenew(course) ? (
                    <a href="#" className={`btn btn-outline btn-sm ${styles.accessAction}`}>
                      Продлить
                    </a>
                  ) : (
                    <button
                      type="button"
                      className={`btn btn-outline btn-sm ${styles.accessAction}`}
                      disabled
                    >
                      {access === 'active' ? 'Активен' : 'Истёк'}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
          <p className={styles.note}>Оплата вручную, без автосписаний.</p>
        </div>
      ) : (
        <div className={styles.empty}>
          <p className={styles.emptyTitle}>Нет активных курсов</p>
          <p className={styles.emptyText}>Выбери курс в каталоге, доступ появится здесь.</p>
          <Link href="/courses" className="btn btn-primary btn-sm">
            К курсам
          </Link>
        </div>
      )}
    </>
  );
}
