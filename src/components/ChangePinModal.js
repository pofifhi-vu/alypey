import React, { useState } from 'react';
import {
  View, Text, Modal, TouchableOpacity, StyleSheet, ActivityIndicator
} from 'react-native';
import { updateUser } from '../firebase/firestore';
import { COLORS, FONTS } from '../utils/theme';

const STEP = { OLD: 'old', NEW: 'new', CONFIRM: 'confirm', DONE: 'done' };

export default function ChangePinModal({ visible, onClose, user }) {
  const [step, setStep] = useState(STEP.OLD);
  const [pins, setPins] = useState({ old: '', new: '', confirm: '' });
  const [currentKey, setCurrentKey] = useState('old');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const reset = () => {
    setStep(STEP.OLD); setPins({ old: '', new: '', confirm: '' });
    setCurrentKey('old'); setError(''); onClose();
  };

  const handleKey = async (key) => {
    if (key === '⌫') {
      setPins(p => ({ ...p, [currentKey]: p[currentKey].slice(0, -1) }));
      return;
    }
    if (pins[currentKey].length >= 6) return;
    const newVal = pins[currentKey] + key;
    const updated = { ...pins, [currentKey]: newVal };
    setPins(updated);

    if (newVal.length === 6) {
      if (currentKey === 'old') {
        if (newVal !== user?.pin) { setError('PIN hiện tại không đúng'); setPins(p => ({ ...p, old: '' })); return; }
        setStep(STEP.NEW); setCurrentKey('new'); setError('');
      } else if (currentKey === 'new') {
        setStep(STEP.CONFIRM); setCurrentKey('confirm'); setError('');
      } else if (currentKey === 'confirm') {
        if (newVal !== updated.new) { setError('PIN không khớp'); setPins(p => ({ ...p, confirm: '' })); return; }
        setLoading(true);
        try {
          await updateUser(user.id, { pin: updated.new });
          setStep(STEP.DONE);
        } catch { setError('Lỗi cập nhật. Thử lại.'); setPins(p => ({ ...p, confirm: '' })); }
        finally { setLoading(false); }
      }
    }
  };

  const getTitle = () => ({
    [STEP.OLD]: 'Nhập PIN hiện tại',
    [STEP.NEW]: 'Nhập PIN mới',
    [STEP.CONFIRM]: 'Xác nhận PIN mới',
    [STEP.DONE]: 'Đổi PIN thành công!'
  }[step]);

  const currentPin = pins[currentKey] || '';
  const keys = ['1','2','3','4','5','6','7','8','9','','0','⌫'];

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={reset}>
      <View style={styles.overlay}>
        <View style={styles.sheet}>
          <TouchableOpacity style={styles.closeBtn} onPress={reset}>
            <Text style={styles.closeText}>✕</Text>
          </TouchableOpacity>

          {step === STEP.DONE ? (
            <View style={styles.center}>
              <Text style={styles.doneEmoji}>✅</Text>
              <Text style={styles.doneTitle}>PIN đã được cập nhật!</Text>
              <TouchableOpacity style={styles.btn} onPress={reset}>
                <Text style={styles.btnText}>Xong</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <>
              <Text style={styles.title}>{getTitle()}</Text>
              <View style={styles.dotsRow}>
                {Array(6).fill(0).map((_, i) => (
                  <View key={i} style={[styles.dot, i < currentPin.length && styles.dotFilled]} />
                ))}
              </View>
              {error ? <Text style={styles.error}>{error}</Text> : <View style={{ height: 20 }} />}
              <Text style={styles.secWarning}>🛡️💥 Bàn phím không được bảo mật</Text>

              {loading ? <ActivityIndicator color={COLORS.primary} size="large" /> : (
                <View style={styles.keypad}>
                  {keys.map((k, i) => (
                    <TouchableOpacity
                      key={i} style={[styles.key, k === '' && styles.keyEmpty]}
                      onPress={() => k !== '' && handleKey(k)} disabled={k === ''}
                    >
                      <Text style={styles.keyText}>{k}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              )}
            </>
          )}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  sheet: {
    backgroundColor: COLORS.white, borderTopLeftRadius: 28, borderTopRightRadius: 28,
    padding: 28, paddingBottom: 48, alignItems: 'center'
  },
  closeBtn: { position: 'absolute', top: 20, right: 24 },
  closeText: { fontSize: 20, color: COLORS.textSecondary },
  title: { fontSize: 18, color: COLORS.text, ...FONTS.bold, marginBottom: 28, marginTop: 8 },
  dotsRow: { flexDirection: 'row', gap: 16, marginBottom: 8 },
  dot: { width: 16, height: 16, borderRadius: 8, borderWidth: 2, borderColor: COLORS.border },
  dotFilled: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  error: { color: COLORS.danger, fontSize: 13, height: 20, marginBottom: 12 },
  secWarning: { color: COLORS.textSecondary, fontSize: 12, marginBottom: 8, opacity: 0.6 },
  keypad: { flexDirection: 'row', flexWrap: 'wrap', width: 280, gap: 10, marginTop: 16 },
  key: {
    width: 80, height: 80, borderRadius: 40, backgroundColor: COLORS.bg,
    justifyContent: 'center', alignItems: 'center'
  },
  keyEmpty: { backgroundColor: 'transparent' },
  keyText: { fontSize: 22, color: COLORS.text, ...FONTS.medium },
  center: { alignItems: 'center', paddingVertical: 24 },
  doneEmoji: { fontSize: 56, marginBottom: 16 },
  doneTitle: { fontSize: 20, color: COLORS.text, ...FONTS.bold, marginBottom: 24 },
  btn: { backgroundColor: COLORS.primary, borderRadius: 12, paddingVertical: 14, paddingHorizontal: 48 },
  btnText: { color: COLORS.white, fontSize: 16, ...FONTS.semibold }
});
