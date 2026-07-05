'use client';

import { useAuth } from '@/lib/auth';
import { COURSES, formatPrice, hasInstallment } from '@/lib/courses';

import styles from './profile.module.css';

interface PurchaseRow {
  date: string;
  course: string;
  amount: number;
  method: string;
}

/* Плейсхолдер: пока нет сервиса оплат, история собирается из купленных курсов мока
   (даты фиксированные, чтобы SSR/CSR совпадали и не было hydration-скачка). */
function mockPurchases(): PurchaseRow[] {
  return COURSES.filter((course) => course.owned).flatMap((course) =>
    hasInstallment(course)
      ? [
          {
            date: '10.03.2026',
            course: course.title,
            amount: course.priceInstallment!,
            method: 'Помесячно',
          },
          {
            date: '10.02.2026',
            course: course.title,
            amount: course.priceInstallment!,
            method: 'Помесячно',
          },
        ]
      : [{ date: '10.02.2026', course: course.title, amount: course.priceFull, method: 'Разово' }],
  );
}

export function PurchaseHistory() {
  const { user } = useAuth();
  if (!user) return null;

  const purchases = mockPurchases();

  return (
    <>
      <header>
        <h1 className={styles.pageTitle}>История покупок</h1>
        <p className={styles.pageSub}>Все платежи и статусы по твоим курсам.</p>
      </header>

      {purchases.length > 0 ? (
        <div className={styles.panel}>
          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th scope="col">Дата</th>
                  <th scope="col">Курс</th>
                  <th scope="col">Сумма</th>
                  <th scope="col">Способ</th>
                  <th scope="col">Статус</th>
                </tr>
              </thead>
              <tbody>
                {purchases.map((row, index) => (
                  <tr key={`${row.date}-${index}`}>
                    <td>{row.date}</td>
                    <td>{row.course}</td>
                    <td className={styles.amount}>{formatPrice(row.amount)}</td>
                    <td>{row.method}</td>
                    <td>
                      <span className={styles.badge}>Оплачено</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className={styles.note}>
            Пример данных, реальная история появится после первой оплаты.
          </p>
        </div>
      ) : (
        <div className={styles.empty}>
          <p className={styles.emptyTitle}>Покупок пока нет</p>
          <p className={styles.emptyText}>Когда оплатишь курс, платёж появится в этой таблице.</p>
        </div>
      )}
    </>
  );
}
