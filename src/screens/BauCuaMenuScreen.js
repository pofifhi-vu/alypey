import React, { useState } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, TextInput,
  Modal, ActivityIndicator, SafeAreaView
} from 'react-native';
import { createRoom, getRoomByCode } from '../firebase/firestore';
import { useApp } from '../utils/AppContext';
import { COLORS, FONTS, SHADOW } from '../utils/theme';

export default function BauCuaMenuScreen({ navigation }) {
  const { currentUser } = useApp();
  const [showCreate, setShowCreate] = useState(false);
  const [showJoin, setShowJoin] = useState(false);
  const [hasPassword, setHasPassword] = useState(false);
  const [password, setPassword] = useState('');
  const [joinCode, setJoinCode] = useState('');
  const [joinPassword, setJoinPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleCreate = async () => {
    setLoading(true); setError('');
    try {
      const { id, code } = await createRoom(
        currentUser.id, currentUser.username, hasPassword, password
      );
      navigation.navigate('BauCuaLobby', { roomId: id, isHost: true });
      setShowCreate(false);
    } catch { setError('Lỗi tạo phòng'); }
    finally { setLoading(false); }
  };

  const handleJoin = async () => {
    if (joinCode.length !== 6) { setError('Mã phòng phải có 6 số'); return; }
    setLoading(true); setError('');
    try {
      const room = await getRoomByCode(joinCode);
      if (!room) { setError('Không tìm thấy phòng'); return; }
      if (room.status !== 'waiting') { setError('Phòng đã bắt đầu chơi'); return; }
      if (room.hasPassword && room.password !== joinPassword) { setError('Mật khẩu sai'); return; }
      const alreadyIn = room.players?.some(p => p.id === currentUser.id);
      if (!alreadyIn) {
        const { updateRoom } = await import('../firebase/firestore');
        await updateRoom(room.id, {
          players: [...(room.players || []), {
            id: currentUser.id, name: currentUser.username, ready: false, bets: {}
          }]
        });
      }
      navigation.navigate('BauCuaLobby', { roomId: room.id, isHost: false });
      setShowJoin(false);
    } catch (e) { setError(e.message || 'Lỗi tham gia phòng'); }
    finally { setLoading(false); }
  };

  return (
    <SafeAreaView style={styles.container}>
      <TouchableOpacity style={styles.back} onPress={() => navigation.goBack()}>
        <Text style={styles.backText}>← Thoát</Text>
      </TouchableOpacity>

      <View style={styles.center}>
        <Text style={styles.emoji}>🎲</Text>
        <Text style={styles.title}>Bầu Cua Tôm Cá</Text>
        <Text style={styles.subtitle}>Chỉ dành cho vui vẻ · Chúc may mắn!</Text>

        <TouchableOpacity style={styles.btn} onPress={() => setShowCreate(true)}>
          <Text style={styles.btnText}>🏠 Tạo phòng</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.btnOutline} onPress={() => setShowJoin(true)}>
          <Text style={styles.btnOutlineText}>🚪 Tham gia phòng</Text>
        </TouchableOpacity>
      </View>

      {/* Create Room Modal */}
      <Modal visible={showCreate} transparent animationType="slide" onRequestClose={() => setShowCreate(false)}>
        <View style={styles.overlay}>
          <View style={styles.sheet}>
            <Text style={styles.sheetTitle}>Tạo phòng mới</Text>
            <TouchableOpacity
              style={[styles.toggle, hasPassword && styles.toggleOn]}
              onPress={() => setHasPassword(h => !h)}
            >
              <Text style={styles.toggleText}>{hasPassword ? '🔒 Có mật khẩu' : '🔓 Không mật khẩu'}</Text>
            </TouchableOpacity>
            {hasPassword && (
              <TextInput
                style={styles.input}
                placeholder="Nhập mật khẩu phòng..."
                value={password}
                onChangeText={setPassword}
                secureTextEntry
              />
            )}
            {error ? <Text style={styles.error}>{error}</Text> : null}
            <TouchableOpacity style={styles.btn} onPress={handleCreate} disabled={loading}>
              {loading ? <ActivityIndicator color={COLORS.white} /> : <Text style={styles.btnText}>Tạo phòng →</Text>}
            </TouchableOpacity>
            <TouchableOpacity onPress={() => setShowCreate(false)}>
              <Text style={styles.cancel}>Huỷ</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Join Room Modal */}
      <Modal visible={showJoin} transparent animationType="slide" onRequestClose={() => setShowJoin(false)}>
        <View style={styles.overlay}>
          <View style={styles.sheet}>
            <Text style={styles.sheetTitle}>Tham gia phòng</Text>
            <TextInput
              style={styles.input}
              placeholder="Mã phòng 6 số..."
              value={joinCode}
              onChangeText={t => { setJoinCode(t.replace(/\D/g,'')); setError(''); }}
              keyboardType="numeric"
              maxLength={6}
            />
            <TextInput
              style={styles.input}
              placeholder="Mật khẩu (nếu có)..."
              value={joinPassword}
              onChangeText={setJoinPassword}
              secureTextEntry
            />
            {error ? <Text style={styles.error}>{error}</Text> : null}
            <TouchableOpacity style={styles.btn} onPress={handleJoin} disabled={loading}>
              {loading ? <ActivityIndicator color={COLORS.white} /> : <Text style={styles.btnText}>Vào phòng →</Text>}
            </TouchableOpacity>
            <TouchableOpacity onPress={() => setShowJoin(false)}>
              <Text style={styles.cancel}>Huỷ</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#1A0A2E' },
  back: { paddingTop: 16, paddingLeft: 24 },
  backText: { color: 'rgba(255,255,255,0.6)', fontSize: 15 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 32 },
  emoji: { fontSize: 72, marginBottom: 16 },
  title: { fontSize: 28, color: COLORS.white, ...FONTS.bold, marginBottom: 8 },
  subtitle: { color: 'rgba(255,255,255,0.5)', fontSize: 13, marginBottom: 48 },
  btn: {
    backgroundColor: COLORS.primary, borderRadius: 14, paddingVertical: 16,
    paddingHorizontal: 48, alignItems: 'center', marginBottom: 12, width: '100%'
  },
  btnText: { color: COLORS.white, fontSize: 16, ...FONTS.semibold },
  btnOutline: {
    borderWidth: 2, borderColor: 'rgba(255,255,255,0.3)', borderRadius: 14,
    paddingVertical: 16, paddingHorizontal: 48, alignItems: 'center', width: '100%'
  },
  btnOutlineText: { color: COLORS.white, fontSize: 16, ...FONTS.medium },
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'flex-end' },
  sheet: { backgroundColor: COLORS.white, borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: 28, paddingBottom: 48 },
  sheetTitle: { fontSize: 20, ...FONTS.bold, color: COLORS.text, marginBottom: 20 },
  toggle: {
    borderWidth: 1, borderColor: COLORS.border, borderRadius: 12,
    paddingVertical: 12, paddingHorizontal: 16, marginBottom: 12
  },
  toggleOn: { borderColor: COLORS.primary, backgroundColor: COLORS.primaryLight },
  toggleText: { fontSize: 15, color: COLORS.text, ...FONTS.medium },
  input: {
    backgroundColor: COLORS.bg, borderRadius: 12, paddingHorizontal: 16,
    paddingVertical: 14, fontSize: 16, color: COLORS.text,
    borderWidth: 1, borderColor: COLORS.border, marginBottom: 12
  },
  error: { color: COLORS.danger, fontSize: 13, marginBottom: 8 },
  cancel: { color: COLORS.textSecondary, textAlign: 'center', marginTop: 16, fontSize: 14 }
});
