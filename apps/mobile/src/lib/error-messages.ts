import type { TFunction } from 'i18next';

import { isApiError } from '@/lib/api-error';

type ErrorKey = `errors.${keyof (typeof import('@/i18n/locales/pt-PT.json'))['errors']}`;

const MESSAGES: Record<string, ErrorKey> = {
  BACKEND_DISABLED: 'errors.backendDisabled',
  INVALID_EMAIL: 'errors.invalidEmail',
  EMAIL_RATE_LIMIT: 'errors.emailRateLimit',
  LOCATION_DENIED: 'errors.locationDenied',
  BACKGROUND_LOCATION_DENIED: 'errors.backgroundLocationDenied',
  TIMEOUT: 'errors.timeout',
  NOT_FOUND: 'errors.notFound',
};

export const errorMessage = (error: unknown, t: TFunction): string =>
  t(isApiError(error) ? (MESSAGES[error.code] ?? 'errors.unknown') : 'errors.unknown');
