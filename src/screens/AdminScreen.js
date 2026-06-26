import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  TextInput, Switch, Modal, Alert, SafeAreaView
} from 'react-native';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../firebase/config';
import {
  getAllUsers, updateUser, deleteUser,
  updateFeatureToggle, updateAds, listenFeatureToggles
} from '../firebase/firestore';
import { useApp } from '../utils/AppContext';
import { COLORS, FONTS, SHADOW, formatYen } from '../utils/theme';

export default function AdminScreen({ navigation }) {
  const { currentUser, setCurrentUser, featureToggles } = useApp();
  const [tab, setTab] = useState('users');
  const [users, setUsers] = useState([]);
  const [selectedUser, setSelectedUser] = useState(null);
  const [toggles, setToggles] = useState(featureToggles);
  const [adUrl, setAdUrl] = useState('');

  // Edit user
  const [editBalance, setEditBalance] = useState('');
  const [editPin, setEditPin] = useState('');

  // Create user form
  const [showCreate, setShowCreate] = useState(false);
  const [newFullName, setNewFullName] = useState('');
  const [newUsername, setNewUsername] = useState('');
  const [newPin, setNewPin] = useState('');
  const [newBalance, setNewBalance] = useState('0');
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    loadUsers();
    const unsub = listenFeatureToggles(setToggles);
    return unsub;
  }, []);

  const loadUsers = async () => {
    const all = await getAllUsers();
    setUsers(all.filter(u => !u.isAdmin));
  };

  const handleToggle = async (key, val) => {
    setToggles(t => ({ ...t, [key]: val }));
    await updateFeatureToggle(key, val);
  };

  const handleSaveUser = async () => {
    if (!selectedUser) return;
    const updates = {};
    if (editBalance !== '') updates.balance = parseInt(editBalance) || 0;
    if (editPin !== '' && editPin.length === 6) updates.pin = editPin;
    await updateUser(selectedUser.id, updates);
    await loadUsers();
    setSelectedUser(null);
    Alert.alert('✅ Đã cập nhật!');
  };

  const handleLockUser = async (user) => {
    await updateUser(user.id, { isLocked: !user.isLocked });
    await loadUsers();
  };

  const handleDeleteUser = (user) => {
    Alert.alert('Xoá tài khoản', `Xoá "${user.username}"?`, [
      { text: 'Huỷ', style: 'cancel' },
      {
        text: 'Xoá', style: 'destructive', onPress: async () => {
          await deleteUser(user.id);
          await loadUsers();
        }
      }
    ]);
  };

  const handleSetVip = async (user) => {
    await updateUser(user.id, {
      vipLevel: user.vipLevel ? 0 : 1,
      vipExpiry: user.vipLevel ? null : 'forever'
    });
    await loadUsers();
  };

  const handleCreateUser = async () => {
    if (!newFullName.trim()) { Alert.alert('Nhập họ tên!'); return; }
    if (!newUsername.trim()) { Alert.alert('Nhập username!'); return; }
    if (newPin.length !== 6) { Alert.alert('PIN phải đúng 6 số!'); return; }

    // Kiểm tra username trùng
    const existing = users.find(u => u.username === newUsername.trim().toLowerCase());
    if (existing) { Alert.alert('Username đã tồn tại!'); return; }

    setCreating(true);
    try {
      await addDoc(collection(db, 'users'), {
        fullName: newFullName.trim(),
        username: newUsername.trim().toLowerCase(),
        pin: newPin,
        balance: parseInt(newBalance) || 0,
        isAdmin: false,
        isLocked: false,
        vipLevel: 0,
        vipExpiry: null,
        rigLevel: 2,
        createdAt: serverTimestamp(),
      });
      await loadUsers();
      setShowCreate(false);
      setNewFullName(''); setNewUsername(''); setNewPin(''); setNewBalance('0');
      Alert.alert('✅ Tạo tài khoản thành công!');
    } catch (e) {
      Alert.alert('Lỗi tạo tài khoản: ' + e.message);
    } finally {
      setCreating(false);
    }
  };

  const handlePushAd = async () => {
    await updateAds({ homeImageUrl: adUrl, lobbyImageUrl: adUrl });
    Alert.alert('✅ Đã đẩy quảng cáo!');
  };

  const tabs = [
    { key: 'users', label: '👥 Users' },
    { key: 'toggles', label: '⚙️ Hệ thống' },
    { key: 'ads', label: '📢 Quảng cáo' },
  ];

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>🛡️ Admin Panel</Text>
        <TouchableOpacity onPress={() => {
          setCurrentUser(null);
          navigation.reset({ index: 0, routes: [{ name: 'LoginUsername' }] });
        }}>
          <Text style={styles.logout}>Đăng xuất</Text>
        </TouchableOpacity>
      </View>

      {/* Tabs */}
      <View style={styles.tabs}>
        {tabs.map(t => (
          <TouchableOpacity key={t.key} style={[styles.tab, tab === t.key && styles.tabActive]} onPress={() => setTab(t.key)}>
            <Text style={[styles.tabText, tab === t.key && styles.tabTextActive]}>{t.label}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <ScrollView style={styles.body}>

        {/* ── USERS TAB ── */}
        {tab === 'users' && (
          <>
            {/* Nút tạo user */}
            <TouchableOpacity style={styles.createBtn} onPress={() => setShowCreate(true)}>
              <Text style={styles.createBtnText}>➕ Tạo tài khoản mới</Text>
            </TouchableOpacity>

            <Text style={styles.sectionTitle}>Danh sách người dùng ({users.length})</Text>

            {users.map(user => (
              <View key={user.id} style={styles.userCard}>
                <View style={styles.userInfo}>
                  <Text style={styles.userName}>
                    {user.fullName || user.username}
                    {user.vipLevel > 0 ? ' 👑' : ''}
                    {user.isLocked ? ' 🔒' : ''}
                  </Text>
                  <Text style={styles.userSub}>@{user.username} · {formatYen(user.balance)}</Text>
                </View>
                <View style={styles.userActions}>
                  <TouchableOpacity style={styles.actionChip} onPress={() => {
                    setSelectedUser(user);
                    setEditBalance(String(user.balance || 0));
                    setEditPin('');
                  }}>
                    <Text style={styles.chipText}>✏️ Sửa</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.actionChip, { backgroundColor: user.isLocked ? '#E8F8F0' : '#FFF0F0' }]}
                    onPress={() => handleLockUser(user)}
                  >
                    <Text style={[styles.chipText, { color: user.isLocked ? COLORS.accent : COLORS.danger }]}>
                      {user.isLocked ? '🔓 Mở' : '🔒 Khoá'}
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.actionChip, { backgroundColor: '#FFF8E8' }]}
                    onPress={() => handleSetVip(user)}
                  >
                    <Text style={[styles.chipText, { color: '#F39C12' }]}>
                      {user.vipLevel ? '⬇️ Bỏ VIP' : '👑 Cấp VIP'}
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.actionChip, { backgroundColor: '#FFF0F0' }]}
                    onPress={() => handleDeleteUser(user)}
                  >
                    <Text style={[styles.chipText, { color: COLORS.danger }]}>🗑️ Xoá</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ))}
          </>
        )}

        {/* ── TOGGLES TAB ── */}
        {tab === 'toggles' && (
          <>
            <Text style={styles.sectionTitle}>Khoá tính năng từ xa</Text>
            {[
              { key: 'loginEnabled', label: '🔐 Đăng nhập', desc: 'Tắt để khoá toàn bộ login' },
              { key: 'transferEnabled', label: '💸 Chuyển tiền', desc: 'Tắt để dừng chuyển tiền' },
              { key: 'baucuaEnabled', label: '🎲 Bầu Cua', desc: 'Tắt để đóng cửa sòng bài' },
            ].map(item => (
              <View key={item.key} style={styles.toggleCard}>
                <View style={styles.toggleInfo}>
                  <Text style={styles.toggleLabel}>{item.label}</Text>
                  <Text style={styles.toggleDesc}>{item.desc}</Text>
                </View>
                <Switch
                  value={!!toggles[item.key]}
                  onValueChange={val => handleToggle(item.key, val)}
                  trackColor={{ false: COLORS.border, true: COLORS.primary }}
                  thumbColor={COLORS.white}
                />
              </View>
            ))}
          </>
        )}

        {/* ── ADS TAB ── */}
        {tab === 'ads' && (
          <>
            <Text style={styles.sectionTitle}>Đẩy quảng cáo toàn server</Text>
            <Text style={styles.adsDesc}>Nhập URL ảnh — hiển thị ở Home và Lobby của tất cả user (trừ VIP).</Text>
            <TextInput
              style={styles.input}
              placeholder="https://link-anh.com/img.jpg"
              placeholderTextColor={COLORS.textSecondary}
              value={adUrl}
              onChangeText={setAdUrl}
              autoCapitalize="none"
            />
            <TouchableOpacity style={styles.btn} onPress={handlePushAd}>
              <Text style={styles.btnText}>📢 Đẩy quảng cáo</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.btn, { backgroundColor: COLORS.danger, marginTop: 12 }]}
              onPress={async () => {
                await updateAds({ homeImageUrl: '', lobbyImageUrl: '' });
                setAdUrl('');
                Alert.alert('✅ Đã xoá quảng cáo!');
              }}
            >
              <Text style={styles.btnText}>🗑️ Xoá quảng cáo</Text>
            </TouchableOpacity>
          </>
        )}

        <View style={{ height: 40 }} />
      </ScrollView>

      {/* ── Modal: Sửa user ── */}
      <Modal visible={!!selectedUser} transparent animationType="slide" onRequestClose={() => setSelectedUser(null)}>
        <View style={styles.overlay}>
          <View style={styles.sheet}>
            <Text style={styles.sheetTitle}>✏️ Sửa: @{selectedUser?.username}</Text>
            <Text style={styles.label}>Số dư mới (¥)</Text>
            <TextInput
              style={styles.input}
              value={editBalance}
              onChangeText={setEditBalance}
              keyboardType="numeric"
              placeholder="Nhập số dư..."
              placeholderTextColor={COLORS.textSecondary}
            />
            <Text style={styles.label}>Đổi PIN (6 số — để trống nếu không đổi)</Text>
            <TextInput
              style={styles.input}
              value={editPin}
              onChangeText={setEditPin}
              keyboardType="numeric"
              maxLength={6}
              placeholder="••••••"
              placeholderTextColor={COLORS.textSecondary}
              secureTextEntry
            />
            <View style={styles.row}>
              <TouchableOpacity style={[styles.btn, { flex: 1 }]} onPress={handleSaveUser}>
                <Text style={styles.btnText}>Lưu</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.btnOutline, { flex: 1 }]} onPress={() => setSelectedUser(null)}>
                <Text style={styles.btnOutlineText}>Huỷ</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* ── Modal: Tạo user mới ── */}
      <Modal visible={showCreate} transparent animationType="slide" onRequestClose={() => setShowCreate(false)}>
        <View style={styles.overlay}>
          <ScrollView>
            <View style={[styles.sheet, { marginTop: 60 }]}>
              <Text style={styles.sheetTitle}>➕ Tạo tài khoản mới</Text>

              <Text style={styles.label}>Họ và tên</Text>
              <TextInput
                style={styles.input}
                value={newFullName}
                onChangeText={setNewFullName}
                placeholder="Nguyễn Văn A..."
                placeholderTextColor={COLORS.textSecondary}
              />

              <Text style={styles.label}>Username</Text>
              <TextInput
                style={styles.input}
                value={newUsername}
                onChangeText={t => setNewUsername(t.replace(/\s/g, '').toLowerCase())}
                placeholder="nguyenvana..."
                placeholderTextColor={COLORS.textSecondary}
                autoCapitalize="none"
              />

              <Text style={styles.label}>PIN đăng nhập (6 số)</Text>
              <TextInput
                style={styles.input}
                value={newPin}
                onChangeText={setNewPin}
                keyboardType="numeric"
                maxLength={6}
                placeholder="••••••"
                placeholderTextColor={COLORS.textSecondary}
                secureTextEntry
              />

              <Text style={styles.label}>Số dư ban đầu (¥)</Text>
              <TextInput
                style={styles.input}
                value={newBalance}
                onChangeText={setNewBalance}
                keyboardType="numeric"
                placeholder="0"
                placeholderTextColor={COLORS.textSecondary}
              />

              <View style={styles.row}>
                <TouchableOpacity
                  style={[styles.btn, { flex: 1 }, creating && { opacity: 0.6 }]}
                  onPress={handleCreateUser}
                  disabled={creating}
                >
                  <Text style={styles.btnText}>{creating ? 'Đang tạo...' : '✅ Tạo tài khoản'}</Text>
                </TouchableOpacity>
                <TouchableOpacity style={[styles.btnOutline, { flex: 1 }]} onPress={() => setShowCreate(false)}>
                  <Text style={styles.btnOutlineText}>Huỷ</Text>
                </TouchableOpacity>
              </View>
            </View>
          </ScrollView>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  header: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    backgroundColor: COLORS.primary, paddingHorizontal: 20, paddingTop: 16, paddingBottom: 16
  },
  headerTitle: { color: COLORS.white, fontSize: 18, ...FONTS.bold },
  logout: { color: 'rgba(255,255,255,0.7)', fontSize: 14 },
  tabs: { flexDirection: 'row', backgroundColor: COLORS.white, borderBottomWidth: 1, borderBottomColor: COLORS.border },
  tab: { flex: 1, paddingVertical: 14, alignItems: 'center' },
  tabActive: { borderBottomWidth: 2, borderBottomColor: COLORS.primary },
  tabText: { color: COLORS.textSecondary, fontSize: 13 },
  tabTextActive: { color: COLORS.primary, ...FONTS.semibold },
  body: { flex: 1, padding: 16 },
  createBtn: {
    backgroundColor: COLORS.primary, borderRadius: 14, paddingVertical: 14,
    alignItems: 'center', marginBottom: 16
  },
  createBtnText: { color: COLORS.white, fontSize: 15, ...FONTS.semibold },
  sectionTitle: { fontSize: 15, color: COLORS.text, ...FONTS.semibold, marginBottom: 12 },
  userCard: { backgroundColor: COLORS.white, borderRadius: 14, padding: 14, marginBottom: 10, ...SHADOW.small },
  userInfo: { marginBottom: 10 },
  userName: { fontSize: 15, color: COLORS.text, ...FONTS.semibold },
  userSub: { color: COLORS.textSecondary, fontSize: 12, marginTop: 2 },
  userActions: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  actionChip: { backgroundColor: COLORS.bg, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 6 },
  chipText: { fontSize: 12, color: COLORS.text, ...FONTS.medium },
  toggleCard: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    backgroundColor: COLORS.white, borderRadius: 14, padding: 16, marginBottom: 10
  },
  toggleInfo: { flex: 1 },
  toggleLabel: { fontSize: 15, color: COLORS.text, ...FONTS.medium },
  toggleDesc: { fontSize: 12, color: COLORS.textSecondary, marginTop: 2 },
  adsDesc: { color: COLORS.textSecondary, fontSize: 13, marginBottom: 16 },
  input: {
    backgroundColor: COLORS.bg, borderRadius: 12, paddingHorizontal: 16,
    paddingVertical: 14, fontSize: 15, color: COLORS.text,
    borderWidth: 1, borderColor: COLORS.border, marginBottom: 12
  },
  btn: { backgroundColor: COLORS.primary, borderRadius: 12, paddingVertical: 14, alignItems: 'center' },
  btnText: { color: COLORS.white, fontSize: 15, ...FONTS.semibold },
  btnOutline: { borderWidth: 1, borderColor: COLORS.border, borderRadius: 12, paddingVertical: 14, alignItems: 'center', marginLeft: 8 },
  btnOutlineText: { color: COLORS.textSecondary, fontSize: 15 },
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  sheet: { backgroundColor: COLORS.white, borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: 28, paddingBottom: 48 },
  sheetTitle: { fontSize: 18, ...FONTS.bold, color: COLORS.text, marginBottom: 20 },
  label: { fontSize: 13, color: COLORS.textSecondary, marginBottom: 6 },
  row: { flexDirection: 'row', gap: 12 }
});
