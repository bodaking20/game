/**
 * إعدادات Firebase Web للعبة «قهوة المعلم»
 *
 * الصق القيم من Firebase Console:
 * Project Settings -> Your apps -> Web app -> SDK setup and configuration (Config)
 *
 * ملاحظات أمان مهمة:
 * - هذه القيم عامة لتطبيق الويب فقط (Web Config)، وليست مفاتيح سرية.
 * - ممنوع تماماً وضع أي مفتاح Admin أو Service Account هنا أو في الريبو.
 * - الأمان الحقيقي في قواعد Firestore Rules (ملف firestore.rules).
 * - لو القيم دي فاضية، اللعبة تشتغل 100% طبيعي بدون أي أخطاء (No-op بهدوء).
 */
export const firebaseConfig = {
  apiKey: '',
  authDomain: '',
  projectId: '',
  storageBucket: '',
  messagingSenderId: '',
  appId: '',
};

/**
 * نسخة اللعبة الحالية — تُرسل مع إحصائيات اللاعبين والأخطاء
 */
export const APP_VERSION = '1.0.0';

export function isFirebaseConfigured(): boolean {
  const { apiKey, authDomain, projectId, appId } = firebaseConfig;
  const required = [apiKey, authDomain, projectId, appId];
  return required.every(
    (val) =>
      typeof val === 'string' &&
      val.trim().length > 0 &&
      !val.includes('YOUR_') &&
      !val.includes('REPLACE_')
  );
}
