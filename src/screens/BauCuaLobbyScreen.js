import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, FlatList,
  SafeAreaView, Alert
} from 'react-native';
import { listenRoom, updateRoom, deleteRoom } from '../firebase/firestore';
import { useApp } from '../utils/AppContext';
import { COLORS, FONTS } from '../utils/theme';

export default function BauCuaLobbyScreen({ navigation, route }) {
  const { roomId, isHost: initialIsHost } = route.params;
  const { currentUser, ads } = useApp();
  const [room, setRoom] = useState(null);

  useEffect(() => {
    const unsub = listenRoom(roomId, (r) => {
      setRoom(r);
      // Nếu host bắt đầu game → tất cả chuyển sang màn cược
      if (r.status === 'betting') {
        navigation.replace('BauCuaGame', { roomId });
      }
    });
    return unsub;
  }, [roomId]);

  const isHost = room?.hostId === currentUser?.id;

  const handleKick = (playerId) => {
    if (!isHost || playerId === currentUser.id) return;
    Alert.alert('Kick người chơi?', 'Xác nhận xoá khỏi phòng?', [
      { text: 'Huỷ', style: 'cancel' },
      {
        text: 'Kick', style: 'destructive', onPress: async () => {
          await updateRoom(roomId, {
            players: room.players.filter(p => p.id !== playerId)
          });
        }
      }
    ]);
  };

  const handleStart = async () => {
    if ((room?.players?.length || 0) < 1) { Alert.alert('Cần ít nhất 1 người chơi'); return; }
    await updateRoom(roomId, { status: 'betting', countdown: 15, dice: [], bets: {} });
  };

  const handleLeave = async () => {
    const updatedPlayers = room?.players?.filter(p => p.id !== currentUser.id) || [];
    if (isHost) {
      // Host rời → xoá phòng
      await deleteRoom(roomId);
    } else {
      await updateRoom(roomId, { players: updatedPlayers });
    }
    navigation.goBack();
  };

  if (!room) return (
    <View style={styles.loading}>
      <Text style={styles.loadingText}>Đang tải phòng...</Text>
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={handleLeave}>
          <Text style={styles.leaveText}>Thoát</Text>
        </TouchableOpacity>
        <View style={styles.roomInfo}>
          <Text style={styles.roomCode}>Mã phòng: {room.code}</Text>
          <Text style={styles.roomHost}>Host: {room.hostName}</Text>
        </View>
        {room.hasPassword && <Text style={styles.lockIcon}>🔒</Text>}
      </View>

      {/* Ad banner for lobby */}
      {ads?.lobbyImageUrl && (
        <View style={styles.adBanner}>
          <Text style={styles.adText}>[Quảng cáo: {ads.lobbyImageUrl}]</Text>
        </View>
      )}

      <Text style={styles.sectionTitle}>Người chơi ({room.players?.length || 0})</Text>

      <FlatList
        data={room.players || []}
        keyExtractor={p => p.id}
        renderItem={({ item }) => (
          <View style={styles.playerRow}>
            <View style={styles.playerAvatar}>
              <Text style={styles.playerAvatarText}>{item.name?.[0]?.toUpperCase()}</Text>
            </View>
            <Text style={styles.playerName}>
              {item.name}
              {item.id === room.hostId ? ' 👑' : ''}
              {item.id === currentUser.id ? ' (Bạn)' : ''}
            </Text>
            {isHost && item.id !== currentUser.id && (
              <TouchableOpacity style={styles.kickBtn} onPress={() => handleKick(item.id)}>
                <Text style={styles.kickText}>Kick</Text>
              </TouchableOpacity>
            )}
          </View>
        )}
        contentContainerStyle={{ padding: 16 }}
      />

      {isHost && (
        <View style={styles.footer}>
          <TouchableOpacity style={styles.startBtn} onPress={handleStart}>
            <Text style={styles.startText}>🎲 Bắt đầu ván chơi!</Text>
          </TouchableOpacity>
        </View>
      )}
      {!isHost && (
        <View style={styles.footer}>
          <Text style={styles.waitText}>⏳ Chờ host bắt đầu...</Text>
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#1A0A2E' },
  loading: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#1A0A2E' },
  loadingText: { color: COLORS.white, fontSize: 16 },
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 20, paddingVertical: 16,
    borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.1)'
  },
  leaveText: { color: COLORS.danger, fontSize: 15, ...FONTS.medium },
  roomInfo: { alignItems: 'center' },
  roomCode: { color: COLORS.white, fontSize: 16, ...FONTS.bold },
  roomHost: { color: 'rgba(255,255,255,0.5)', fontSize: 12 },
  lockIcon: { fontSize: 20 },
  adBanner: { backgroundColor: 'rgba(255,255,255,0.05)', margin: 16, borderRadius: 10, padding: 12 },
  adText: { color: 'rgba(255,255,255,0.3)', fontSize: 12, textAlign: 'center' },
  sectionTitle: { color: 'rgba(255,255,255,0.6)', fontSize: 13, ...FONTS.medium, paddingHorizontal: 20, marginTop: 8 },
  playerRow: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.06)', borderRadius: 14,
    padding: 14, marginBottom: 8
  },
  playerAvatar: {
    width: 40, height: 40, borderRadius: 20,
    backgroundColor: COLORS.primary, justifyContent: 'center', alignItems: 'center', marginRight: 12
  },
  playerAvatarText: { color: COLORS.white, fontSize: 18, ...FONTS.bold },
  playerName: { flex: 1, color: COLORS.white, fontSize: 15, ...FONTS.medium },
  kickBtn: { backgroundColor: COLORS.danger + '30', borderRadius: 8, paddingHorizontal: 12, paddingVertical: 6 },
  kickText: { color: COLORS.danger, fontSize: 13, ...FONTS.medium },
  footer: { padding: 20, paddingBottom: 36 },
  startBtn: {
    backgroundColor: COLORS.primary, borderRadius: 16, paddingVertical: 18,
    alignItems: 'center'
  },
  startText: { color: COLORS.white, fontSize: 18, ...FONTS.bold },
  waitText: { color: 'rgba(255,255,255,0.5)', textAlign: 'center', fontSize: 15 }
});
