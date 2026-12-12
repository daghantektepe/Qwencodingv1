import { describe, it, expect } from 'vitest';
const { isNotificationSupported, showNativeNotification } = require('../../electron/notificationIpc.cjs');

describe('Phase 117: Native OS Notifications & Sprint Alarms', () => {
  it('Backend notificationIpc destek kontrolünü ve bildirim fırlatmayı yönetir', () => {
    const supported = isNotificationSupported();
    expect(typeof supported).toBe('boolean');

    const res = showNativeNotification({ title: 'Test', body: 'Mesaj' });
    expect(res).toHaveProperty('ok');
  });
});
