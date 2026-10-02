/** Shared API types (mirror of the backend's sfc_schemas). */

export type UserRole = 'student' | 'teacher' | 'admin';

export interface User {
  id: string;
  email: string;
  full_name: string;
  role: UserRole;
  is_active: boolean;
  is_verified: boolean;
  created_at: string;
}

/** Страница списка пользователей для админки: строки и сколько их всего по этому
 *  поиску (чтобы показать «ещё N», а не гадать по длине страницы). */
export interface UserPage {
  items: User[];
  total: number;
}

export interface TokenPair {
  access_token: string;
  refresh_token: string;
  token_type: string;
}

/** Commercial course fields owned by the course service (prices in rubles,
 * dates as ISO "YYYY-MM-DD"). Editorial content lives on the frontend. */
export interface CourseCommercial {
  id: string;
  title: string;
  price_full: number;
  price_installment: number | null;
  status: 'open' | 'soon';
  closes_at: string;
}

/** A user's access to one course (access service). */
export interface AccessGrant {
  course_id: string;
  access_until: string;
}

export type PaymentKind = 'full' | 'installment';

/** A single purchase / purchase-history row (payment service). */
export interface Payment {
  id: string;
  course_id: string;
  amount: number;
  kind: PaymentKind;
  status: 'pending' | 'paid' | 'failed';
  created_at: string;
}
