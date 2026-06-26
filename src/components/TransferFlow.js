import React, { useState } from 'react';
import {
  View, Text, Modal, TextInput, TouchableOpacity,
  StyleSheet, ActivityIndicator, ScrollView, Keyboard
} from 'react-native';
import { getUserByUsername, transferMoney } from '../firebase/firestore';
import { COLORS, FONTS, SHADOW, formatYen } from '../utils/theme';

const STEP = { FIND: 'find', AMOUNT: 'amount', PIN: 'pin', RESULT: 'result' };

export default function TransferFlow({ visible, onClose, sender }) {
  const [step, setStep] = useState(STEP.FIND);
  const [searchText, setSearchText] = useState('');
  const [receiver, setReceiver] = useState(null);
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');
  const [pin, setPin] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  const reset = () => {
    setStep(STEP.FIND); setSearchText(''); setReceiver(null);
    setAmount(''); setNote(''); setPin(''); setError(''); setSuccess(false);
    onClose();
  };

  const handleFindUser = async () => {
    if (!searchText.trim()) { setError('Nhập username người nhận'); return; }
    if (searchText.trim().toLowerCase() === sender?.username?.toLowerCase()) {
      setError('Không thể chuyển tiền cho chính mình'); return;
    }
    setLoading(true); setError('');
    try {
      const user = await getUserByUsername(searchText.trim().toLowerCase());
      if (!user) { setError('Không tìm thấy người dùng'); return; }
      if (user.isLocked) { setError('Tài khoản người nhận đã bị khóa'); return; }
      setReceiver(user); setStep(STEP.AMOUNT);
    } catch { setError('Lỗi kết nối'); }
    finally { setLoading(false); }
  };

  const handleAmountNext = () => {
    const amt = parseInt(amount);
    if (!amt || amt <= 0) { setError('Nhập số tiền hợp lệ'); return; }
    if (amt > (sender?.balance || 0)) { setError('Số dư không đủ'); return; }
    if (amt < 1) { setError('Tối thiểu ¥1'); return; }
    setError(''); setStep(STEP.PIN);
  };

  const handlePinKey = async (key) => {
    if (key === '⌫') { setPin(p => p.slice(0, -1)); return; }
    if (pin.length >= 6) return;
    const newPin = pin + key;
    setPin(newPin);
    if (newPin.length === 6) {
      if (newPin !== sender?.pin) {
        setPin(''); setError('PIN không đúng'); return;
      }
      setLoading(true); setError('');
      try {
        await transferMoney(sender.id, receiver.id, parseInt(amount), note);
        setSuccess(true); setStep(STEP.RESULT);
      } catch (e) {
        setError(e.message || 'Lỗi chuyển tiền'); setPin('');
      } finally { setLoading(false); }
    }
  };

  const keys = ['1','2','3','4','5','6','7','8','9','','0','⌫'];

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={reset}>
      <View style={styles.container}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={reset}>
            <Text style={styles.cancel}>✕</Text>
          </TouchableOpacity>
          <Text style={styles.title}>
            {step === STEP.FIND && 'Chuyển tiền'}
            {step === STEP.AMOUNT && 'Nhập số tiền'}
            {step === STEP.PIN && 'Xác nhận PIN'}
            {step === STEP.RESULT && (success ? 'Thành công' : 'Thất bại')}
          </Text>
          <View style={{ width: 24 }} />
        </View>

        {/* Step: Find User */}
        {step === STEP.FIND && (
          <View style={styles.body}>
            <Text style={styles.label}>Người nhận</Text>
            <TextInput
              style={styles.input}
              placeholder="Nhập username..."
              placeholderTextColor={COLORS.textSecondary}
              value={searchText}
              onChangeText={t => { setSearchText(t); setError(''); }}
              autoCapitalize="none"
              returnKeyType="search"
              onSubmitEditing={handleFindUser}
            />
            {error ? <Text style={styles.error}>{error}</Text> : null}
            <TouchableOpacity style={styles.btn} onPress={handleFindUser} disabled={loading}>
              {loading ? <ActivityIndicator color={COLORS.white} /> : <Text style={styles.btnText}>Tìm kiếm</Text>}
            </TouchableOpacity>
          </View>
        )}

        {/* Step: Amount */}
        {step === STEP.AMOUNT && (
          <ScrollView style={styles.body}>
            <View style={styles.receiverCard}>
              <View style={styles.avatar}><Text style={styles.avatarText}>{receiver?.username?.[0]?.toUpperCase()}</Text></View>
              <View>
                <Text style={styles.receiverName}>{receiver?.username}</Text>
                <Text style={styles.receiverSub}>Người nhận</Text>
              </View>
            </View>
            <Text style={styles.label}>Số tiền (¥)</Text>
            <TextInput
              style={[styles.input, styles.amountInput]}
              placeholder="0"
              placeholderTextColor={COLORS.textSecondary}
              value={amount}
              onChangeText={t => { setAmount(t.replace(/[^0-9]/g, '')); setError(''); }}
              keyboardType="numeric"
            />
            <Text style={styles.balanceHint}>Số dư: {formatYen(sender?.balance)}</Text>
            <Text style={styles.label}>Lời nhắn (tuỳ chọn)</Text>
            <TextInput
              style={styles.input}
              placeholder="Nhập lời nhắn..."
              placeholderTextColor={COLORS.textSecondary}
              value={note}
              onChangeText={setNote}
              maxLength={100}
            />
            {error ? <Text style={styles.error}>{error}</Text> : null}
            <View style={styles.row}>
              <TouchableOpacity style={styles.btnOutline} onPress={() => setStep(STEP.FIND)}>
                <Text style={styles.btnOutlineText}>← Quay lại</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.btn, { flex: 1 }]} onPress={handleAmountNext}>
                <Text style={styles.btnText}>Tiếp theo</Text>
              </TouchableOpacity>
            </View>
          </ScrollView>
        )}

        {/* Step: PIN */}
        {step === STEP.PIN && (
          <View style={[styles.body, { alignItems: 'center' }]}>
            <Text style={styles.pinTitle}>Xác nhận bằng PIN</Text>
            <Text style={styles.pinSub}>
              Chuyển {formatYen(amount)} → {receiver?.username}
            </Text>
            <View style={styles.dotsRow}>
              {Array(6).fill(0).map((_, i) => (
                <View key={i} style={[styles.dot, i < pin.length && styles.dotFilled]} />
              ))}
            </View>
            {error ? <Text style={styles.error}>{error}</Text> : <View style={{ height: 20 }} />}
            <Text style={styles.secWarning}>🛡️💥 Bàn phím không được bảo mật</Text>
            {loading
              ? <ActivityIndicator color={COLORS.primary} size="large" style={{ marginTop: 20 }} />
              : (
                <View style={styles.keypad}>
                  {keys.map((key, i) => (
                    <TouchableOpacity
                      key={i}
                      style={[styles.key, key === '' && styles.keyEmpty]}
                      onPress={() => key !== '' && handlePinKey(key)}
                      disabled={key === ''}
                    >
                      <Text style={styles.keyText}>{key}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              )
            }
          </View>
        )}

        {/* Step: Result */}
        {step === STEP.RESULT && (
          <View style={[styles.body, { alignItems: 'center', justifyContent: 'center' }]}>
            <Text style={styles.resultEmoji}>{success ? '✅' : '❌'}</Text>
            <Text style={styles.resultTitle}>{success ? 'Chuyển tiền thành công!' : 'Chuyển tiền thất bại'}</Text>
            {success && (
              <View style={styles.receiptCard}>
                <Row label="Người gửi" value={sender?.username} />
                <Row label="Người nhận" value={receiver?.username} />
                <Row label="Số tiền" value={formatYen(amount)} highlight />
                {note ? <Row label="Lời nhắn" value={note} /> : null}
              </View>
            )}
            <TouchableOpacity style={[styles.btn, { marginTop: 24, paddingHorizontal: 48 }]} onPress={reset}>
              <Text style={styles.btnText}>Xong</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>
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
  value: { color: COLORS.text, fontSize: 14, ...FONTS.medium },
  highlight: { color: COLORS.primary, ...FONTS.bold }
});

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  header: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    backgroundColor: COLORS.white, paddingHorizontal: 20, paddingTop: 56, paddingBottom: 16,
    borderBottomWidth: 1, borderBottomColor: COLORS.border
  },
  cancel: { fontSize: 20, color: COLORS.textSecondary },
  title: { fontSize: 17, color: COLORS.text, ...FONTS.semibold },
  body: { flex: 1, padding: 24 },
  label: { fontSize: 13, color: COLORS.textSecondary, marginBottom: 8, marginTop: 16, ...FONTS.medium },
  input: {
    backgroundColor: COLORS.white, borderRadius: 12, paddingHorizontal: 16,
    paddingVertical: 14, fontSize: 16, color: COLORS.text,
    borderWidth: 1, borderColor: COLORS.border
  },
  amountInput: { fontSize: 28, ...FONTS.bold, textAlign: 'center' },
  balanceHint: { color: COLORS.textSecondary, fontSize: 12, textAlign: 'right', marginTop: 4 },
  error: { color: COLORS.danger, fontSize: 13, marginTop: 8 },
  btn: {
    backgroundColor: COLORS.primary, borderRadius: 12, paddingVertical: 15,
    alignItems: 'center', marginTop: 24
  },
  btnText: { color: COLORS.white, fontSize: 16, ...FONTS.semibold },
  btnOutline: {
    borderWidth: 1, borderColor: COLORS.border, borderRadius: 12,
    paddingVertical: 15, paddingHorizontal: 20, alignItems: 'center', marginTop: 24, marginRight: 12
  },
  btnOutlineText: { color: COLORS.textSecondary, fontSize: 14 },
  row: { flexDirection: 'row', alignItems: 'flex-end' },
  receiverCard: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    backgroundColor: COLORS.white, borderRadius: 16, padding: 16, marginBottom: 8, ...SHADOW.small
  },
  avatar: {
    width: 48, height: 48, borderRadius: 24,
    backgroundColor: COLORS.primaryLight, justifyContent: 'center', alignItems: 'center'
  },
  avatarText: { fontSize: 20, color: COLORS.primary, ...FONTS.bold },
  receiverName: { fontSize: 16, color: COLORS.text, ...FONTS.semibold },
  receiverSub: { fontSize: 12, color: COLORS.textSecondary },
  pinTitle: { fontSize: 20, color: COLORS.text, ...FONTS.bold, marginBottom: 8, marginTop: 24 },
  pinSub: { color: COLORS.textSecondary, fontSize: 14, marginBottom: 28 },
  dotsRow: { flexDirection: 'row', gap: 16 },
  dot: { width: 16, height: 16, borderRadius: 8, borderWidth: 2, borderColor: COLORS.border },
  dotFilled: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  secWarning: { color: COLORS.textSecondary, fontSize: 12, marginBottom: 8, opacity: 0.6 },
  keypad: { flexDirection: 'row', flexWrap: 'wrap', width: 280, gap: 12, marginTop: 24 },
  key: {
    width: 80, height: 80, borderRadius: 40,
    backgroundColor: COLORS.white, justifyContent: 'center', alignItems: 'center', ...SHADOW.small
  },
  keyEmpty: { backgroundColor: 'transparent', shadowOpacity: 0, elevation: 0 },
  keyText: { fontSize: 24, color: COLORS.text, ...FONTS.medium },
  resultEmoji: { fontSize: 64, marginBottom: 16 },
  resultTitle: { fontSize: 22, color: COLORS.text, ...FONTS.bold, marginBottom: 24 },
  receiptCard: {
    backgroundColor: COLORS.white, borderRadius: 16, padding: 20,
    width: '100%', ...SHADOW.small
  }
});
