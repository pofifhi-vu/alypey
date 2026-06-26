import React, { useState, useEffect } from 'react';
import {
  View, Text, Modal, FlatList, TouchableOpacity,
  StyleSheet, ActivityIndicator
} from 'react-native';
import { listenTransactions } from '../firebase/firestore';
import { COLORS, FONTS, formatYen } from '../utils/theme';

const TYPE_LABELS = {
  transfer: 'Chuyển tiền',
  receive: 'Nhận tiền',
  deposit: 'Nạp tiền',
  withdraw: 'Rút tiền',
  baucua_win: 'Thắng Bầu Cua',
  baucua_lose: 'Thua Bầu Cua',
  admin: 'Điều chỉnh Admin'
};

export default function TransactionHistoryModal({ visible, onClose, userId }) {
  const [txs, setTxs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState(null);

  useEffect(() => {
    if (!visible || !userId) return;
    setLoading(true);
    const unsub = listenTransactions(userId, (data) => {
      setTxs(data); setLoading(false);
    });
    return unsub;
  }, [visible, userId]);

  const getAmount = (tx) => {
    if (tx.senderId === userId) return -tx.amount;
    return tx.amount;
  };

  const renderItem = ({ item }) => {
    const amt = getAmount(item);
    const isPositive = amt > 0;
    return (
      <TouchableOpacity style={styles.item} onPress={() => setSelected(item)}>
        <View style={[styles.icon, { backgroundColor: isPositive ? '#E8F8F0' : '#FFF0F0' }]}>
          <Text style={styles.iconText}>{isPositive ? '↓' : '↑'}</Text>
        </View>
        <View style={styles.itemInfo}>
          <Text style={styles.itemType}>{TYPE_LABELS[item.type] || item.type}</Text>
          <Text style={styles.itemDate}>{item.createdAt?.toDate?.()?.toLocaleString('vi-VN') || '...'}</Text>
        </View>
        <Text style={[styles.itemAmount, { color: isPositive ? COLORS.accent : COLORS.danger }]}>
          {isPositive ? '+' : ''}{formatYen(amt)}
        </Text>
      </TouchableOpacity>
    );
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <View style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity onPress={onClose}>
            <Text style={styles.close}>✕</Text>
          </TouchableOpacity>
          <Text style={styles.title}>Lịch sử giao dịch</Text>
          <View style={{ width: 24 }} />
        </View>

        {loading ? (
          <ActivityIndicator color={COLORS.primary} size="large" style={{ marginTop: 40 }} />
        ) : txs.length === 0 ? (
          <View style={styles.empty}>
            <Text style={styles.emptyEmoji}>📭</Text>
            <Text style={styles.emptyText}>Chưa có giao dịch nào</Text>
          </View>
        ) : (
          <FlatList
            data={txs}
            keyExtractor={i => i.id}
            renderItem={renderItem}
            contentContainerStyle={{ padding: 16 }}
          />
        )}
      </View>

      {/* Receipt detail modal */}
      <Modal visible={!!selected} transparent animationType="fade" onRequestClose={() => setSelected(null)}>
        <TouchableOpacity style={styles.overlay} activeOpacity={1} onPress={() => setSelected(null)}>
          <View style={styles.receipt}>
            <Text style={styles.receiptTitle}>Chi tiết giao dịch</Text>
            {selected && <>
              <Row label="Loại" value={TYPE_LABELS[selected.type] || selected.type} />
              {selected.senderName && <Row label="Người gửi" value={selected.senderName} />}
              {selected.receiverName && <Row label="Người nhận" value={selected.receiverName} />}
              <Row label="Số tiền" value={formatYen(selected.amount)} highlight />
              {selected.note ? <Row label="Lời nhắn" value={selected.note} /> : null}
              <Row label="Thời gian" value={selected.createdAt?.toDate?.()?.toLocaleString('vi-VN') || '...'} />
            </>}
            <TouchableOpacity style={styles.closeBtn} onPress={() => setSelected(null)}>
              <Text style={styles.closeBtnText}>Đóng</Text>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </Modal>
    </Modal>
  );
}

const Row = ({ label, value, highlight }) => (
  <View style={rowStyles.row}>
    <Text style={rowStyles.label}>{label}</Text>
    <Text style={[rowStyles.value, highlight && rowStyles.highlight]}>{value}</Text>
  </View>
);

const rowStyles = StyleSheet.create({
  row: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: COLORS.border },
  label: { color: COLORS.textSecondary, fontSize: 14 },
  value: { color: COLORS.text, fontSize: 14, ...FONTS.medium, maxWidth: '60%', textAlign: 'right' },
  highlight: { color: COLORS.primary, ...FONTS.bold }
});

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  header: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    backgroundColor: COLORS.white, paddingHorizontal: 20,
    paddingTop: 56, paddingBottom: 16, borderBottomWidth: 1, borderBottomColor: COLORS.border
  },
  close: { fontSize: 20, color: COLORS.textSecondary },
  title: { fontSize: 17, color: COLORS.text, ...FONTS.semibold },
  item: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.white,
    borderRadius: 14, padding: 16, marginBottom: 10
  },
  icon: { width: 44, height: 44, borderRadius: 22, justifyContent: 'center', alignItems: 'center', marginRight: 12 },
  iconText: { fontSize: 20 },
  itemInfo: { flex: 1 },
  itemType: { fontSize: 15, color: COLORS.text, ...FONTS.medium },
  itemDate: { fontSize: 12, color: COLORS.textSecondary, marginTop: 2 },
  itemAmount: { fontSize: 15, ...FONTS.bold },
  empty: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  emptyEmoji: { fontSize: 48, marginBottom: 12 },
  emptyText: { color: COLORS.textSecondary, fontSize: 15 },
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'flex-end' },
  receipt: { backgroundColor: COLORS.white, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 24 },
  receiptTitle: { fontSize: 18, ...FONTS.bold, color: COLORS.text, marginBottom: 16 },
  closeBtn: { backgroundColor: COLORS.primary, borderRadius: 12, paddingVertical: 14, alignItems: 'center', marginTop: 20 },
  closeBtnText: { color: COLORS.white, fontSize: 16, ...FONTS.semibold }
});
