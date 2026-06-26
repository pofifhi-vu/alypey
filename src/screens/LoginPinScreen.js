import React, { useState, useRef } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet,
  Vibration, ActivityIndicator
} from 'react-native';
import { getUserById } from '../firebase/firestore';
import { useApp } from '../utils/AppContext';
import { COLORS, FONTS, SHADOW } from '../utils/theme';

const DOTS = 6;

export default function LoginPinScreen({ navigation, route }) {
  const { userId, username } = route.params;
  const { setCurrentUser } = useApp();
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [shake, setShake] = useState(false);

  const handlePress = (key) => {
    if (pin.length >= DOTS || loading) return;
    const newPin = pin + key;
    setPin(newPin);
    setError('');
    if (newPin.length === DOTS) verifyPin(newPin);
  };

  const handleDelete = () => {
    setPin(p => p.slice(0, -1));
    setError('');
  };

  const verifyPin = async (enteredPin) => {
    setLoading(true);
    try {
      const user = await getUserById(userId);
      if (!user) { triggerError('Lỗi hệ thống'); return; }
      if (user.pin !== enteredPin) {
        triggerError('Mã PIN không đúng');
        return;
      }
      setCurrentUser(user);
      if (user.isAdmin) {
        navigation.reset({ index: 0, routes: [{ name: 'Admin' }] });
      } else {
        navigation.reset({ index: 0, routes: [{ name: 'Home' }] });
      }
    } catch (e) {
      triggerError('Lỗi kết nối');
    } finally {
      setLoading(false);
    }
  };

  const triggerError = (msg) => {
    setError(msg);
    setPin('');
    Vibration.vibrate([0, 50, 50, 50]);
  };

  const keys = ['1','2','3','4','5','6','7','8','9','','0','⌫'];

  return (
    <View style={styles.container}>
      <TouchableOpacity style={styles.back} onPress={() => navigation.goBack()}>
        <Text style={styles.backText}>← Quay lại</Text>
      </TouchableOpacity>

      <View style={styles.inner}>
        <Text style={styles.greeting}>Xin chào,</Text>
        <Text style={styles.username}>{username}</Text>
        <Text style={styles.subtitle}>Nhập mã PIN 6 số của bạn</Text>

        {/* PIN Dots */}
        <View style={styles.dotsRow}>
          {Array(DOTS).fill(0).map((_, i) => (
            <View
              key={i}
              style={[styles.dot, i < pin.length && styles.dotFilled]}
            />
          ))}
        </View>

        {error ? <Text style={styles.error}>{error}</Text> : <Text style={styles.errorPlaceholder} />}

        {/* Fake security warning */}
        <Text style={styles.secWarning}>🛡️💥 Bàn phím không được bảo mật</Text>

        {/* Keypad */}
        <View style={styles.keypad}>
          {keys.map((key, i) => (
            <TouchableOpacity
              key={i}
              style={[styles.key, key === '' && styles.keyEmpty]}
              onPress={() => {
                if (key === '⌫') handleDelete();
                else if (key !== '') handlePress(key);
              }}
              disabled={key === '' || loading}
              activeOpacity={0.6}
            >
              {loading && key === '0'
                ? <ActivityIndicator color={COLORS.primary} />
                : <Text style={[styles.keyText, key === '⌫' && styles.keyDelete]}>{key}</Text>
              }
            </TouchableOpacity>
          ))}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  back: { paddingTop: 56, paddingLeft: 24, paddingBottom: 8 },
  backText: { color: COLORS.primary, fontSize: 15, ...FONTS.medium },
  inner: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingBottom: 40 },
  greeting: { fontSize: 16, color: COLORS.textSecondary },
  username: { fontSize: 26, color: COLORS.text, ...FONTS.bold, marginBottom: 8 },
  subtitle: { fontSize: 14, color: COLORS.textSecondary, marginBottom: 32 },
  dotsRow: { flexDirection: 'row', gap: 16, marginBottom: 8 },
  dot: {
    width: 16, height: 16, borderRadius: 8,
    borderWidth: 2, borderColor: COLORS.border,
    backgroundColor: COLORS.bg
  },
  dotFilled: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  error: { color: COLORS.danger, fontSize: 13, height: 20, marginBottom: 24 },
  errorPlaceholder: { height: 20, marginBottom: 24 },
  secWarning: { color: COLORS.textSecondary, fontSize: 12, marginBottom: 16, opacity: 0.6 },
  keypad: { flexDirection: 'row', flexWrap: 'wrap', width: 280, gap: 12 },
  key: {
    width: 80, height: 80, borderRadius: 40,
    backgroundColor: COLORS.card, justifyContent: 'center', alignItems: 'center',
    ...SHADOW.small
  },
  keyEmpty: { backgroundColor: 'transparent', shadowOpacity: 0 },
  keyText: { fontSize: 24, color: COLORS.text, ...FONTS.medium },
  keyDelete: { fontSize: 20, color: COLORS.textSecondary },
});
