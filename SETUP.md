# 🔥 Hướng dẫn cài đặt Firebase cho YenPay

## 1. Cài đặt project

```bash
# Cài dependencies
npm install

# Chạy app
npx expo start
```

## 2. Cài đặt Firebase

1. Vào https://console.firebase.google.com
2. Tạo project mới
3. Bật **Firestore Database** (chọn test mode lúc đầu)
4. Vào Project Settings → General → Copy config vào `src/firebase/config.js`

## 3. Tạo dữ liệu ban đầu trên Firestore

### Collection: `system`

**Document: `featureToggles`**
```json
{
  "loginEnabled": true,
  "transferEnabled": true,
  "baucuaEnabled": true
}
```

**Document: `ads`**
```json
{
  "homeImageUrl": "",
  "lobbyImageUrl": ""
}
```

### Collection: `users`

**Document: Tạo tài khoản Admin** (ID tự đặt, VD: `admin001`)
```json
{
  "username": "admin",
  "pin": "123456",
  "balance": 999999,
  "isAdmin": true,
  "isLocked": false,
  "vipLevel": 1,
  "vipExpiry": "forever",
  "rigLevel": 2
}
```

**Document: Tạo user thường** (VD: `user001`)
```json
{
  "username": "player1",
  "pin": "000000",
  "balance": 10000,
  "isAdmin": false,
  "isLocked": false,
  "vipLevel": 0,
  "vipExpiry": null,
  "rigLevel": 2
}
```

## 4. Firestore Security Rules (tạm thời)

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

## 5. Cấu trúc `rigLevel`

| Level | Tên | Hiệu ứng |
|-------|-----|----------|
| 1 | VIP | Luôn thắng (≥1 xúc xắc trúng cửa đã cược) |
| 2 | Bình thường | Random hoàn toàn |
| 3 | Hút máu | Thua 75% |

> Admin có thể thay đổi rigLevel của từng user trong Admin Panel → Tab Users

## 6. Cấu trúc thư mục

```
yenpay/
├── App.js                          ← Entry point + Navigation
├── package.json
└── src/
    ├── firebase/
    │   ├── config.js               ← Firebase config (cần điền thông tin)
    │   └── firestore.js            ← Tất cả Firebase functions
    ├── utils/
    │   ├── AppContext.js           ← Global state
    │   ├── theme.js                ← Colors, fonts, formatYen
    │   └── bauCuaLogic.js          ← Thuật toán xúc xắc + bịp
    ├── screens/
    │   ├── LoginUsernameScreen.js
    │   ├── LoginPinScreen.js
    │   ├── HomeScreen.js
    │   ├── AdminScreen.js
    │   ├── BauCuaMenuScreen.js
    │   ├── BauCuaLobbyScreen.js
    │   └── BauCuaGameScreen.js
    └── components/
        ├── TransferFlow.js
        ├── TransactionHistoryModal.js
        ├── ChangePinModal.js
        └── VipModal.js
```
