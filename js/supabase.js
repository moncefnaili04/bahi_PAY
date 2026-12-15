/* js/supabase.js - Supabase client (frontend only, publishable/anon key). */
(function () {
  var url = String(window.SUPABASE_URL || '').trim();
  var key = String(window.SUPABASE_ANON_KEY || '').trim();
  var validUrl = /^https:\/\/[a-z0-9-]+\.supabase\.co\/?$/.test(url);
  var keyBody = key.slice('sb_publishable_'.length);
  var validKey = /^sb_publishable_[A-Za-z0-9_-]+$/.test(key)
    && keyBody.length > 0
    && !/(?:^|[_-])(?:test|dummy|example|placeholder|your)(?:[_-]|$)/i.test(keyBody);
  var configPresent = !!(url && key && validUrl && validKey);
  var libraryReady = !!(window.supabase && typeof window.supabase.createClient === 'function');

  window.SUPABASE_CONFIG_PRESENT = configPresent;
  window.SUPABASE_CLIENT_READY = !!(configPresent && libraryReady);
  window.SUPABASE_CLIENT_ERROR = configPresent && !libraryReady
    ? 'تعذر تحميل مكتبة Supabase من CDN. تحقق من الإنترنت ثم أعد تحميل الصفحة.'
    : '';

  window.SUPABASE_CONFIGURED = window.SUPABASE_CLIENT_READY;
  window.supabaseClient = window.SUPABASE_CLIENT_READY
    ? window.supabase.createClient(url, key, {
        auth: {
          persistSession: true,
          autoRefreshToken: true,
          detectSessionInUrl: false,
          storageKey: 'bahi_pay_supabase_auth'
        }
      })
    : null;
})();
