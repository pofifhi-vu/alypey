import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, ScrollView,
  Modal, Image, SafeAreaView, StatusBar
} from 'react-native';
import { listenUser } from '../firebase/firestore';
import { useApp } from '../utils/AppContext';
import { COLORS, FONTS, SHADOW, formatYen } from '../utils/theme';
import TransactionHistoryModal from '../components/TransactionHistoryModal';
import TransferFlow from '../components/TransferFlow';
import ChangePinModal from '../components/ChangePinModal';
import VipModal from '../components/VipModal';

export default function HomeScreen({ navigation }) {
  const { currentUser, setCurrentUser, ads, featureToggles } = useApp();
  const [user, setUser] = useState(currentUser);
  const [showHistory, setShowHistory] = useState(false);
  const [showTransfer, setShowTransfer] = useState(false);
  const [showChangePin, setShowChangePin] = useState(false);
  const [showVip, setShowVip] = useState(false);
  const [balanceHidden, setBalanceHidden] = useState(false);

  useEffect(() => {
    if (!currentUser?.id) return;
    const unsub = listenUser(currentUser.id, (u) => {
      setUser(u);
      setCurrentUser(u);
    });
    return unsub;
  }, [currentUser?.id]);

  const showAdImage = ads?.homeImageUrl && (!user?.vipLevel || user?.vipLevel === 0);

  const quickActions = [
    { icon: '↑', label: 'Chuyển tiền', color: COLORS.primary, action: () => {
      if (!featureToggles.transferEnabled) return alert('Tính năng tạm khóa');
      setShowTransfer(true);
    }},
    { icon: '🎲', label: 'Bầu Cua', color: '#9B59B6', action: () => {
      if (!featureToggles.baucuaEnabled) return alert('Tính năng tạm khóa');
      navigation.navigate('BauCuaMenu');
    }},
    { icon: '📋', label: 'Lịch sử', color: COLORS.accent, action: () => setShowHistory(true) },
    { icon: '👑', label: 'VIP', color: '#F39C12', action: () => setShowVip(true) },
  ];

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="light-content" />
      <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>

        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.headerGreet}>Chào trở lại 👋</Text>
            <Text style={styles.headerName}>{user?.username}</Text>
          </View>
          <View style={styles.headerRight}>
            {user?.vipLevel > 0 && (
              <View style={styles.vipBadge}>
                <Text style={styles.vipText}>👑 VIP</Text>
              </View>
            )}
            <TouchableOpacity
              style={styles.settingsBtn}
              onPress={() => setShowChangePin(true)}
            >
              <Text style={styles.settingsIcon}>⚙️</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Balance Card */}
        <View style={styles.balanceCard}>
          <View style={styles.balanceTop}>
            <Text style={styles.balanceLabel}>Số dư khả dụng</Text>
            <TouchableOpacity onPress={() => setBalanceHidden(h => !h)}>
              <Text style={styles.eyeIcon}>{balanceHidden ? '👁️' : '🙈'}</Text>
            </TouchableOpacity>
          </View>
          <Text style={styles.balanceAmount}>
            {balanceHidden ? '¥ ••••••' : formatYen(user?.balance)}
          </Text>
          <Text style={styles.balanceSub}>Yên Nhật (JPY)</Text>
        </View>

        {/* Ad Banner */}
        {showAdImage && (
          <TouchableOpacity style={styles.adBanner} onPress={() => setShowVip(true)}>
            <Image
              source={{ uri: ads.homeImageUrl }}
              style={styles.adImage}
              resizeMode="stretch"
            />
          </TouchableOpacity>
        )}

        {/* Quick Actions */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Tính năng</Text>
          <View style={styles.actionsGrid}>
            {quickActions.map((item, i) => (
              <TouchableOpacity key={i} style={styles.actionBtn} onPress={item.action}>
                <View style={[styles.actionIcon, { backgroundColor: item.color + '18' }]}>
                  <Text style={styles.actionEmoji}>{item.icon}</Text>
                </View>
                <Text style={styles.actionLabel}>{item.label}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Logout */}
        <TouchableOpacity
          style={styles.logoutBtn}
          onPress={() => {
            setCurrentUser(null);
            navigation.reset({ index: 0, routes: [{ name: 'LoginUsername' }] });
          }}
        >
          <Text style={styles.logoutText}>Đăng xuất</Text>
        </TouchableOpacity>

      </ScrollView>

      {/* Modals */}
      <TransactionHistoryModal visible={showHistory} onClose={() => setShowHistory(false)} userId={user?.id} />
      <TransferFlow visible={showTransfer} onClose={() => setShowTransfer(false)} sender={user} />
      <ChangePinModal visible={showChangePin} onClose={() => setShowChangePin(false)} user={user} />
      <VipModal visible={showVip} onClose={() => setShowVip(false)} user={user} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.primary },
  container: { flex: 1, backgroundColor: COLORS.bg },
  header: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    backgroundColor: COLORS.primary, paddingHorizontal: 24,
    paddingTop: 16, paddingBottom: 60
  },
  headerGreet: { color: 'rgba(255,255,255,0.7)', fontSize: 13 },
  headerName: { color: COLORS.white, fontSize: 20, ...FONTS.bold },
  headerRight: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  vipBadge: {
    backgroundColor: '#F39C12', borderRadius: 12,
    paddingHorizontal: 10, paddingVertical: 4
  },
  vipText: { color: COLORS.white, fontSize: 12, ...FONTS.bold },
  settingsBtn: {
    width: 36, height: 36, borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.15)',
    justifyContent: 'center', alignItems: 'center'
  },
  settingsIcon: { fontSize: 18 },
  balanceCard: {
    backgroundColor: COLORS.white, marginHorizontal: 20,
    marginTop: -40, borderRadius: 20, padding: 24,
    ...SHADOW.medium
  },
  balanceTop: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  balanceLabel: { color: COLORS.textSecondary, fontSize: 13 },
  eyeIcon: { fontSize: 16 },
  balanceAmount: { fontSize: 34, color: COLORS.text, ...FONTS.bold, letterSpacing: -1 },
  balanceSub: { color: COLORS.textSecondary, fontSize: 12, marginTop: 4 },
  adBanner: { marginHorizontal: 20, marginTop: 16, borderRadius: 12, overflow: 'hidden' },
  adImage: { width: '100%', height: 90 },
  section: { paddingHorizontal: 20, marginTop: 24 },
  sectionTitle: { fontSize: 15, color: COLORS.text, ...FONTS.semibold, marginBottom: 16 },
  actionsGrid: { flexDirection: 'row', justifyContent: 'space-between' },
  actionBtn: { alignItems: 'center', flex: 1 },
  actionIcon: {
    width: 56, height: 56, borderRadius: 18,
    justifyContent: 'center', alignItems: 'center', marginBottom: 8
  },
  actionEmoji: { fontSize: 24 },
  actionLabel: { fontSize: 12, color: COLORS.textSecondary, ...FONTS.medium },
  logoutBtn: {
    marginHorizontal: 20, marginTop: 32, marginBottom: 40,
    paddingVertical: 14, borderRadius: 12, borderWidth: 1, borderColor: COLORS.border,
    alignItems: 'center'
  },
  logoutText: { color: COLORS.textSecondary, fontSize: 14, ...FONTS.medium }
});
