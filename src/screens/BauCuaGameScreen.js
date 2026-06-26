import React, { useState, useEffect, useRef } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, TextInput,
  Dimensions, SafeAreaView, Alert, ScrollView
} from 'react-native';
import { Audio } from 'expo-av';
import * as ScreenOrientation from 'expo-screen-orientation';
import { listenRoom, updateRoom, deleteRoom, getUserById, updateUser, addTransaction } from '../firebase/firestore';
import { useApp } from '../utils/AppContext';
import { rollDiceWithRig, calculateResults, SYMBOLS, SYMBOL_NAMES } from '../utils/bauCuaLogic';
import { COLORS, FONTS, formatYen } from '../utils/theme';

const { width, height } = Dimensions.get('window');
const COUNTDOWN = 15;

export default function BauCuaGameScreen({ navigation, route }) {
  const { roomId } = route.params;
  const { currentUser } = useApp();
  const [room, setRoom] = useState(null);
  const [myBets, setMyBets] = useState({});
  const [betInput, setBetInput] = useState('');
  const [selectedSymbol, setSelectedSymbol] = useState(null);
  const [countdown, setCountdown] = useState(COUNTDOWN);
  const [phase, setPhase] = useState('betting'); // betting | rolling | result
  const [diceResult, setDiceResult] = useState([]);
  const [myResult, setMyResult] = useState(null);

  const bgmRef = useRef(new Audio.Sound());
  const countdownRef = useRef(null);
  const isHost = room?.hostId === currentUser?.id;

  // Lock landscape
  useEffect(() => {
    ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.LANDSCAPE);
    loadBGM();
    return () => {
      ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.PORTRAIT_UP);
      bgmRef.current?.unloadAsync();
      clearInterval(countdownRef.current);
    };
  }, []);

  const loadBGM = async () => {
    try {
      await bgmRef.current.loadAsync({ uri: 'https://www.soundjay.com/misc/sounds/casino-ambient-01.mp3' });
      await bgmRef.current.setIsLoopingAsync(true);
      await bgmRef.current.playAsync();
    } catch {}
  };

  // Listen room
  useEffect(() => {
    const unsub = listenRoom(roomId, (r) => {
      setRoom(r);
      if (r.status === 'result' && r.dice?.length > 0) {
        setPhase('result');
        setDiceResult(r.dice);
        clearInterval(countdownRef.current);
        // Find my result
        const me = r.players?.find(p => p.id === currentUser.id);
        if (me?.netChange !== undefined) setMyResult(me.netChange);
      }
    });
    return unsub;
  }, [roomId]);

  // Countdown (only host manages)
  useEffect(() => {
    if (!isHost || phase !== 'betting') return;
    let count = COUNTDOWN;
    setCountdown(count);
    countdownRef.current = setInterval(async () => {
      count--;
      setCountdown(count);
      if (count <= 0) {
        clearInterval(countdownRef.current);
        await handleReveal();
      }
    }, 1000);
    return () => clearInterval(countdownRef.current);
  }, [isHost, phase]);

  const placeBet = () => {
    const amt = parseInt(betInput);
    if (!selectedSymbol && selectedSymbol !== 0) { Alert.alert('Chọn cửa cược!'); return; }
    if (!amt || amt <= 0) { Alert.alert('Nhập số tiền!'); return; }
    const totalBet = Object.values(myBets).reduce((a, b) => a + b, 0) + amt;
    if (totalBet > (currentUser?.balance || 0)) { Alert.alert('Số dư không đủ!'); return; }
    setMyBets(prev => ({ ...prev, [selectedSymbol]: (prev[selectedSymbol] || 0) + amt }));
    setBetInput('');
  };

  const handleReveal = async () => {
    setPhase('rolling');
    // Collect all players with their bets and rigLevels
    const playersWithRig = await Promise.all(
      (room?.players || []).map(async (p) => {
        const userData = await getUserById(p.id);
        return { ...p, rigLevel: userData?.rigLevel || 2 };
      })
    );

    const dice = rollDiceWithRig(playersWithRig.map(p => ({
      ...p,
      bets: p.id === currentUser.id ? myBets : (p.bets || {})
    })));

    const results = calculateResults(playersWithRig, dice);

    // Update balances
    for (const r of results) {
      if (r.netChange !== 0) {
        const userData = await getUserById(r.id);
        if (userData) {
          const newBalance = Math.max(0, (userData.balance || 0) + r.netChange);
          await updateUser(r.id, { balance: newBalance });
          await addTransaction({
            type: r.netChange > 0 ? 'baucua_win' : 'baucua_lose',
            userId: r.id,
            amount: Math.abs(r.netChange),
            note: `Bầu Cua - xúc xắc: ${dice.map(d => SYMBOLS[d]).join(' ')}`,
            participants: [r.id]
          });
        }
      }
    }

    await updateRoom(roomId, {
      status: 'result',
      dice,
      players: results
    });
  };

  const handleNextRound = async () => {
    if (!isHost) return;
    await updateRoom(roomId, {
      status: 'betting', dice: [], countdown: COUNTDOWN,
      players: room.players.map(p => ({ ...p, bets: {}, netChange: undefined }))
    });
    setMyBets({}); setPhase('betting'); setDiceResult([]); setMyResult(null);
  };

  const totalMyBet = Object.values(myBets).reduce((a, b) => a + b, 0);

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.layout}>
        {/* LEFT: Betting board */}
        <View style={styles.left}>
          <Text style={styles.title}>🎲 Bầu Cua</Text>
          <View style={styles.symbolsGrid}>
            {SYMBOLS.map((sym, i) => (
              <TouchableOpacity
                key={i}
                style={[
                  styles.symbolBtn,
                  selectedSymbol === i && styles.symbolSelected,
                  diceResult.filter(d => d === i).length > 0 && phase === 'result' && styles.symbolHit
                ]}
                onPress={() => phase === 'betting' && setSelectedSymbol(i)}
                disabled={phase !== 'betting'}
              >
                <Text style={styles.symbolEmoji}>{sym}</Text>
                <Text style={styles.symbolName}>{SYMBOL_NAMES[i]}</Text>
                {myBets[i] > 0 && (
                  <View style={styles.betChip}>
                    <Text style={styles.betChipText}>¥{myBets[i]}</Text>
                  </View>
                )}
              </TouchableOpacity>
            ))}
          </View>

          {/* Bet input */}
          {phase === 'betting' && (
            <View style={styles.betRow}>
              <TextInput
                style={styles.betInput}
                placeholder="Số tiền..."
                placeholderTextColor="rgba(255,255,255,0.3)"
                value={betInput}
                onChangeText={setBetInput}
                keyboardType="numeric"
              />
              <TouchableOpacity style={styles.betBtn} onPress={placeBet}>
                <Text style={styles.betBtnText}>Đặt cược</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>

        {/* RIGHT: Status */}
        <View style={styles.right}>
          {/* Countdown */}
          {phase === 'betting' && (
            <View style={styles.countdownCircle}>
              <Text style={styles.countdownNum}>{countdown}</Text>
              <Text style={styles.countdownLabel}>giây</Text>
            </View>
          )}

          {/* Dice result */}
          {phase === 'result' && diceResult.length > 0 && (
            <View style={styles.diceArea}>
              <Text style={styles.diceLabel}>Kết quả</Text>
              <View style={styles.diceRow}>
                {diceResult.map((d, i) => (
                  <Text key={i} style={styles.diceFace}>{SYMBOLS[d]}</Text>
                ))}
              </View>
              {myResult !== null && (
                <Text style={[styles.myResult, { color: myResult >= 0 ? COLORS.accent : COLORS.danger }]}>
                  {myResult >= 0 ? '🎉 +' : '😢 '}{formatYen(myResult)}
                </Text>
              )}
              {isHost && (
                <TouchableOpacity style={styles.nextBtn} onPress={handleNextRound}>
                  <Text style={styles.nextBtnText}>Ván tiếp →</Text>
                </TouchableOpacity>
              )}
            </View>
          )}

          {phase === 'rolling' && (
            <Text style={styles.rollingText}>🎲 Đang lắc...</Text>
          )}

          {/* My balance */}
          <View style={styles.balanceArea}>
            <Text style={styles.balanceLabel}>Số dư</Text>
            <Text style={styles.balanceValue}>{formatYen(currentUser?.balance)}</Text>
            {totalMyBet > 0 && (
              <Text style={styles.betTotal}>Đang cược: {formatYen(totalMyBet)}</Text>
            )}
          </View>

          <TouchableOpacity
            style={styles.leaveBtn}
            onPress={async () => {
              if (isHost) await deleteRoom(roomId);
              else {
                await updateRoom(roomId, { players: room?.players?.filter(p => p.id !== currentUser.id) || [] });
              }
              navigation.navigate('Home');
            }}
          >
            <Text style={styles.leaveBtnText}>Thoát</Text>
          </TouchableOpacity>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#1A0A2E' },
  layout: { flex: 1, flexDirection: 'row' },
  left: { flex: 3, padding: 12 },
  right: { flex: 1, padding: 12, justifyContent: 'space-between', alignItems: 'center', borderLeftWidth: 1, borderLeftColor: 'rgba(255,255,255,0.1)' },
  title: { color: COLORS.white, fontSize: 18, ...FONTS.bold, marginBottom: 10, textAlign: 'center' },
  symbolsGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 8 },
  symbolBtn: {
    width: 88, height: 88, borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.07)',
    justifyContent: 'center', alignItems: 'center',
    borderWidth: 2, borderColor: 'transparent'
  },
  symbolSelected: { borderColor: COLORS.primary, backgroundColor: 'rgba(22,119,255,0.2)' },
  symbolHit: { borderColor: '#F39C12', backgroundColor: 'rgba(243,156,18,0.2)' },
  symbolEmoji: { fontSize: 32 },
  symbolName: { color: 'rgba(255,255,255,0.7)', fontSize: 11, marginTop: 2 },
  betChip: {
    position: 'absolute', top: 4, right: 4,
    backgroundColor: COLORS.accent, borderRadius: 8, paddingHorizontal: 5, paddingVertical: 1
  },
  betChipText: { color: COLORS.white, fontSize: 9, ...FONTS.bold },
  betRow: { flexDirection: 'row', gap: 8, marginTop: 12 },
  betInput: {
    flex: 1, backgroundColor: 'rgba(255,255,255,0.1)', borderRadius: 10,
    paddingHorizontal: 12, paddingVertical: 10, color: COLORS.white, fontSize: 15
  },
  betBtn: { backgroundColor: COLORS.primary, borderRadius: 10, paddingHorizontal: 16, justifyContent: 'center' },
  betBtnText: { color: COLORS.white, fontSize: 14, ...FONTS.semibold },
  countdownCircle: {
    width: 80, height: 80, borderRadius: 40,
    borderWidth: 3, borderColor: COLORS.primary,
    justifyContent: 'center', alignItems: 'center'
  },
  countdownNum: { color: COLORS.white, fontSize: 28, ...FONTS.bold },
  countdownLabel: { color: 'rgba(255,255,255,0.5)', fontSize: 10 },
  diceArea: { alignItems: 'center' },
  diceLabel: { color: 'rgba(255,255,255,0.6)', fontSize: 12, marginBottom: 8 },
  diceRow: { flexDirection: 'row', gap: 4 },
  diceFace: { fontSize: 36 },
  myResult: { fontSize: 18, ...FONTS.bold, marginTop: 8 },
  nextBtn: { backgroundColor: COLORS.primary, borderRadius: 10, paddingHorizontal: 16, paddingVertical: 8, marginTop: 10 },
  nextBtnText: { color: COLORS.white, fontSize: 13, ...FONTS.semibold },
  rollingText: { color: COLORS.white, fontSize: 18, ...FONTS.bold },
  balanceArea: { alignItems: 'center' },
  balanceLabel: { color: 'rgba(255,255,255,0.5)', fontSize: 11 },
  balanceValue: { color: COLORS.white, fontSize: 16, ...FONTS.bold },
  betTotal: { color: COLORS.warning, fontSize: 11, marginTop: 2 },
  leaveBtn: { paddingVertical: 8, paddingHorizontal: 16 },
  leaveBtnText: { color: COLORS.danger, fontSize: 13 }
});
