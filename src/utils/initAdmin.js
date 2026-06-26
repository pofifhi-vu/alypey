import { doc, getDoc, setDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../firebase/config';

// Tài khoản Admin mặc định — đổi thông tin này trước khi dùng!
const DEFAULT_ADMIN = {
  username: 'admin',
  pin: '123456',
  fullName: 'Super Admin',
  balance: 0,
  isAdmin: true,
  isLocked: false,
  vipLevel: 1,
  vipExpiry: 'forever',
  rigLevel: 2,
};

const ADMIN_DOC_ID = 'admin_master';

export const initAdminIfNeeded = async () => {
  try {
    const ref = doc(db, 'users', ADMIN_DOC_ID);
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, {
        ...DEFAULT_ADMIN,
        createdAt: serverTimestamp(),
      });
      console.log('✅ Admin account created automatically');
    }
  } catch (e) {
    console.log('⚠️ Could not init admin:', e.message);
  }
};
