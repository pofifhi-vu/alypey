import React, { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity,
  StyleSheet, ActivityIndicator, Image, KeyboardAvoidingView, Platform
} from 'react-native';
import { getUserByUsername } from '../firebase/firestore';
import { useApp } from '../utils/AppContext';
import { COLORS, FONTS, SHADOW } from '../utils/theme';

export default function LoginUsernameScreen({ navigation }) {
  const { featureToggles } = useApp();
  const [username, setUsername] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleNext = async () => {
    if (!featureToggles.loginEnabled) {
      setError('Hệ thống đăng nhập tạm thời bị khóa.');
      return;
    }
    if (!username.trim()) { setError('Vui lòng nhập tên người dùng'); return; }
    setLoading(true); setError('');
    try {
      const user = await getUserByUsername(username.trim().toLowerCase());
      if (!user) { setError('Tên người dùng không tồn tại'); return; }
      if (user.isLocked) { setError('Tài khoản đã bị khóa. Liên hệ Admin.'); return; }
      navigation.navigate('LoginPin', { userId: user.id, username: user.username });
    } catch (e) {
      setError('Lỗi kết nối. Thử lại.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <View style={styles.inner}>
        {/* Logo */}
        <View style={styles.logoArea}>
          <View style={styles.logoCircle}>
            <Text style={styles.logoText}>¥</Text>
          </View>
          <Text style={styles.appName}>YenPay</Text>
          <Text style={styles.tagline}>Ví điện tử của bạn</Text>
        </View>

        {/* Card */}
        <View style={styles.card}>
          <Text style={styles.label}>Tên người dùng</Text>
          <TextInput
            style={styles.input}
            placeholder="Nhập username..."
            placeholderTextColor={COLORS.textSecondary}
            value={username}
            onChangeText={t => { setUsername(t); setError(''); }}
            autoCapitalize="none"
            autoCorrect={false}
            returnKeyType="next"
            onSubmitEditing={handleNext}
          />
          {error ? <Text style={styles.error}>{error}</Text> : null}

          <TouchableOpacity
            style={[styles.btn, loading && styles.btnDisabled]}
            onPress={handleNext}
            disabled={loading}
          >
            {loading
              ? <ActivityIndicator color={COLORS.white} />
              : <Text style={styles.btnText}>Tiếp tục →</Text>
            }
          </TouchableOpacity>
        </View>

        <Text style={styles.version}>v1.0.0 · Chỉ dùng cho mục đích giải trí</Text>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  inner: { flex: 1, justifyContent: 'center', paddingHorizontal: 28 },
  logoArea: { alignItems: 'center', marginBottom: 36 },
  logoCircle: {
    width: 80, height: 80, borderRadius: 40,
    backgroundColor: COLORS.primary,
    justifyContent: 'center', alignItems: 'center',
    marginBottom: 12, ...SHADOW.medium
  },
  logoText: { fontSize: 36, color: COLORS.white, ...FONTS.bold },
  appName: { fontSize: 28, color: COLORS.text, ...FONTS.bold, letterSpacing: -0.5 },
  tagline: { fontSize: 14, color: COLORS.textSecondary, marginTop: 4 },
  card: {
    backgroundColor: COLORS.card, borderRadius: 20,
    padding: 24, ...SHADOW.small
  },
  label: { fontSize: 13, color: COLORS.textSecondary, marginBottom: 8, ...FONTS.medium },
  input: {
    backgroundColor: COLORS.bg, borderRadius: 12,
    paddingHorizontal: 16, paddingVertical: 14,
    fontSize: 16, color: COLORS.text, ...FONTS.regular,
    borderWidth: 1, borderColor: COLORS.border, marginBottom: 8
  },
  error: { color: COLORS.danger, fontSize: 13, marginBottom: 12 },
  btn: {
    backgroundColor: COLORS.primary, borderRadius: 12,
    paddingVertical: 15, alignItems: 'center', marginTop: 8
  },
  btnDisabled: { opacity: 0.6 },
  btnText: { color: COLORS.white, fontSize: 16, ...FONTS.semibold },
  version: { textAlign: 'center', color: COLORS.textSecondary, fontSize: 12, marginTop: 24 }
});
