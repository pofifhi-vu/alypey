# ✅ CHECKLIST — Những thứ cần điền vào trước khi dùng

---

## 1. 🔥 Firebase Config
**File:** `src/firebase/config.js`

Vào https://console.firebase.google.com → Project Settings → General → Your apps → Web app
Copy từng dòng vào:

```js
const firebaseConfig = {
  apiKey:            "AIza...",          // ← điền vào đây
  authDomain:        "ten-app.firebaseapp.com",
  projectId:         "ten-app",
  storageBucket:     "ten-app.appspot.com",
  messagingSenderId: "123456789",
  appId:             "1:123:web:abc123"
};
```

---

## 2. 🛡️ Tài khoản Admin mặc định
**File:** `src/utils/initAdmin.js`

Đổi username và PIN trước khi share app cho người khác:

```js
const DEFAULT_ADMIN = {
  username: 'admin',     // ← đổi thành username bạn muốn
  pin: '123456',         // ← đổi thành PIN bạn muốn (6 số)
  fullName: 'Super Admin',
  ...
};
```

---

## 3. 💳 VNPAY Sandbox (đã điền sẵn)
**File:** `src/components/VipModal.js`

Đã tích hợp sẵn key của bạn, không cần làm gì thêm:
- `vnp_TmnCode`: 4VKPY5CW ✅
- `vnp_HashSecret`: I74PDNKYI0EF2QDFI79OZ45RKTZJ3WWM ✅

---

## 4. 📦 Firestore — Tạo 2 document hệ thống bằng tay

Vào Firebase Console → Firestore → Tạo thủ công:

**Collection `system` → Document `featureToggles`:**
```json
{
  "loginEnabled": true,
  "transferEnabled": true,
  "baucuaEnabled": true
}
```

**Collection `system` → Document `ads`:**
```json
{
  "homeImageUrl": "",
  "lobbyImageUrl": ""
}
```

> Sau khi tạo xong, Admin Panel sẽ tự quản lý 2 document này — không cần vào Firebase nữa.

---

## 5. 🔓 Firestore Security Rules (tạm thời)

Vào Firebase Console → Firestore → Rules → Paste vào:

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /{document=**} {
      allow read, write: if true;
    }
  }
}
```

---

## 6. 📱 Chạy app

```bash
cd yenpay
npm install
npx expo start
```

Mở Expo Go trên iPhone → Scan QR → Done!

---

## Tóm tắt: Chỉ cần làm 3 việc
1. Điền Firebase config vào `src/firebase/config.js`
2. Tạo 2 document `featureToggles` và `ads` trên Firestore
3. `npm install` → `npx expo start`
