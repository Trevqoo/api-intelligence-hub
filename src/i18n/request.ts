import { cookies } from 'next/headers';
import { getRequestConfig } from 'next-intl/server';
import { LOCALE_COOKIE_NAME, normalizeLocale, type AppLocale } from './config';

async function loadMessages(locale: AppLocale) {
  const [common, marketing, auth, dashboard, modules] = await Promise.all([
    import(`../../messages/${locale}/common.json`).then((m) => m.default),
    import(`../../messages/${locale}/marketing.json`).then((m) => m.default),
    import(`../../messages/${locale}/auth.json`).then((m) => m.default),
    import(`../../messages/${locale}/dashboard.json`).then((m) => m.default),
    import(`../../messages/${locale}/modules.json`).then((m) => m.default),
  ]);

  return {
    common,
    marketing,
    auth,
    dashboard,
    modules,
  };
}

export default getRequestConfig(async () => {
  const cookieStore = await cookies();
  const rawLocale = cookieStore.get(LOCALE_COOKIE_NAME)?.value;
  // Default strictly to English for new anonymous users unless explicitly selected
  const locale = normalizeLocale(rawLocale);
  const messages = await loadMessages(locale);

  return {
    locale,
    messages,
  };
});
