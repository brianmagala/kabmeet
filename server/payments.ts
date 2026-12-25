// Payments with mobile money. Off until a payment account is set up in .env.
// Registered from server.ts. Data lives in store.state.payments, which is missing in older data files.
import type { RouteDeps } from './deps';
import { store } from './store';

export interface PaymentsData {}

export function paymentsData(): PaymentsData {
  return (store.state.payments ??= {});
}

export function registerPaymentRoutes(_deps: RouteDeps): void {}
