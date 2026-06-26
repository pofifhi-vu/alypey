import React, { useState } from 'react';
import {
  View, Text, Modal, TouchableOpacity, StyleSheet, Linking, ActivityIndicator
} from 'react-native';
import CryptoJS from 'crypto-js';
import { updateUser } from '../firebase/firestore';
import { COLORS, FONTS, formatYen } from '../utils/theme';

// ─── VNPAY SANDBOX CONFIG ────────────────────────────────
const VNPAY = {
  tmnCode: '4VKPY5CW',
  hashSecret: 'I74PDNKYI0EF2QDFI79OZ45RKTZJ3WWM',
  url: 'https://sandbox.vnpayment.vn/paymentv2/vpcpay.html',
  returnUrl: 'yenpay://payment-return', // deep link (sandbox không cần thật)
};

const VIP_PLANS = [
  { id: 'month',   label: '1 Tháng',   price: 20000,  emoji: '⭐', desc: 'Tắt quảng cáo 30 ngày', days: 30 },
  { id: 'year',    label: '1 Năm',     price: 150000, emoji: '🌟', desc: 'Tiết kiệm 30%', best: true, days: 365 },
  { id: 'forever', label: 'Vĩnh Viễn', price: 500000, emoji: '👑', desc: 'Một lần, mãi mãi', days: null },
];

// Tạo URL thanh toán VNPAY Sandbox
const buildVNPayURL = (plan, userId) => {
  const date = new Date();
  const pad = n => String(n).padStart(2, '0');
  const createDate =
    `${date.getFullYear()}${pad(date.getMonth()+1)}${pad(date.getDate())}` +
    `${pad(date.getHours())}${pad(date.getMinutes())}${pad(date.getSeconds())}`;
  const txnRef = `${userId.slice(0,6)}_${Date.now()}`;

  const params = {
    vnp_Version:     '2.1.0',
    vnp_Command:     'pay',
    vnp_TmnCode:     VNPAY.tmnCode,
    vnp_Amount:      String(plan.price * 100), // VNPAY tính đơn vị VNĐ x100
    vnp_CurrCode:    'VND',
    vnp_TxnRef:      txnRef,
    vnp_OrderInfo:   `YenPay VIP ${plan.label} - ${userId}`,
    vnp_OrderType:   'other',
    vnp_Locale:      'vn',
    vnp_ReturnUrl:   VNPAY.returnUrl,
    vnp_IpAddr:      '127.0.0.1',
    vnp_CreateDate:  createDate,
  };

  // Sắp xếp key alphabet rồi tạo chuỗi ký
  const sorted = Object.keys(params).sort().reduce((acc, k) => {
    acc[k] = params[k]; return acc;
  }, {});
  const signData = Object.entries(sorted).map(([k,v]) => `${k}=${v}`).join('&');
  const secureHash = CryptoJS.HmacSHA512(signData, VNPAY.hashSecret).toString();

  const query = new URLSearchParams({ ...sorted, vnp_SecureHash: secureHash }).toString();
  return `${VNPAY.url}?${query}`;
};

export default function VipModal({ visible, onClose, user }) {
  const [step, setStep] = useState('plans'); // plans | payment | processing | success
  const [selectedPlan, setSelectedPlan] = useState(null);
  const [loading, setLoading] = useState(false);

  const handleVNPay = async () => {
    setLoading(true);
    try {
      const url = buildVNPayURL(selectedPlan, user.id);
      await Linking.openURL(url);
      // Sandbox: sau 3s tự cấp VIP (không có webhook thật)
      setTimeout(() => activateVIP(), 3000);
    } catch {
      setLoading(false);
    }
  };

  const handlePayPal = async () => {
    setLoading(true);
    // PayPal sandbox — mở trang demo
    await Linking.openURL('https://www.sandbox.paypal.com/checkoutnow?token=SANDBOX_DEMO').catch(() => {});
    setTimeout(() => activateVIP(), 3000);
  };

  const activateVIP = async () => {
    try {
      const expiry = selectedPlan.days
        ? new Date(Date.now() + selectedPlan.days * 86400000).toISOString()
        : 'forever';
      await updateUser(user.id, { vipLevel: 1, vipExpiry: expiry });
      setStep('success');
    } catch {}
    setLoading(false);
  };

  const reset = () => { setStep('plans'); setSelectedPlan(null); setLoading(false); onClose(); };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={reset}>
      <View style={styles.overlay}>
        <View style={styles.sheet}>
          <TouchableOpacity style={styles.closeBtn} onPress={reset}>
            <Text style={styles.closeText}>✕</Text>
          </TouchableOpacity>

          {/* ── BƯỚC 1: Chọn gói ── */}
          {step === 'plans' && (
            <>
              <Text style={styles.title}>Nâng cấp VIP 👑</Text>
              <Text style={styles.subtitle}>Tắt quảng cáo vĩnh viễn</Text>
              {VIP_PLANS.map(plan => (
                <TouchableOpacity
                  key={plan.id}
                  style={[
                    styles.planCard,
                    selectedPlan?.id === plan.id && styles.planSelected,
                    plan.best && styles.planBest
                  ]}
                  onPress={() => setSelectedPlan(plan)}
                >
                  {plan.best && (
                    <View style={styles.bestBadge}>
                      <Text style={styles.bestText}>Phổ biến nhất</Text>
                    </View>
                  )}
                  <Text style={styles.planEmoji}>{plan.emoji}</Text>
                  <View style={styles.planInfo}>
                    <Text style={styles.planLabel}>{plan.label}</Text>
                    <Text style={styles.planDesc}>{plan.desc}</Text>
                  </View>
                  <Text style={styles.planPrice}>{plan.price.toLocaleString('vi-VN')}₫</Text>
                </TouchableOpacity>
              ))}
              <TouchableOpacity
                style={[styles.btn, !selectedPlan && styles.btnDisabled]}
                onPress={() => selectedPlan && setStep('payment')}
                disabled={!selectedPlan}
              >
                <Text style={styles.btnText}>Tiếp tục →</Text>
              </TouchableOpacity>
            </>
          )}

          {/* ── BƯỚC 2: Chọn phương thức ── */}
          {step === 'payment' && (
            <>
              <Text style={styles.title}>Thanh toán</Text>
              <Text style={styles.subtitle}>
                Gói {selectedPlan?.label} · {selectedPlan?.price.toLocaleString('vi-VN')}₫
              </Text>

              <TouchableOpacity
                style={[styles.payBtn, { borderColor: '#E31837' }]}
                onPress={handleVNPay}
                disabled={loading}
              >
                <Text style={styles.payEmoji}>🏧</Text>
                <View style={{ flex: 1 }}>
                  <Text style={styles.payLabel}>VNPAY</Text>
                  <Text style={styles.payDesc}>ATM / QR / Ví điện tử</Text>
                </View>
                {loading
                  ? <ActivityIndicator color={COLORS.primary} />
                  : <Text style={styles.payArrow}>→</Text>
                }
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.payBtn, { borderColor: '#003087' }]}
                onPress={handlePayPal}
                disabled={loading}
              >
                <Text style={styles.payEmoji}>🅿️</Text>
                <View style={{ flex: 1 }}>
                  <Text style={styles.payLabel}>PayPal</Text>
                  <Text style={styles.payDesc}>Sandbox demo</Text>
                </View>
                {loading
                  ? <ActivityIndicator color={COLORS.primary} />
                  : <Text style={styles.payArrow}>→</Text>
                }
              </TouchableOpacity>

              <Text style={styles.sandboxNote}>⚠️ Đây là môi trường Sandbox — không trừ tiền thật</Text>

              <TouchableOpacity onPress={() => { setStep('plans'); setLoading(false); }}>
                <Text style={styles.back}>← Chọn gói khác</Text>
              </TouchableOpacity>
            </>
          )}

          {/* ── BƯỚC 3: Thành công ── */}
          {step === 'success' && (
            <View style={styles.center}>
              <Text style={styles.successEmoji}>👑</Text>
              <Text style={styles.successTitle}>Bạn đã là VIP!</Text>
              <Text style={styles.successSub}>
                Quảng cáo đã được tắt.{'\n'}Cảm ơn bạn đã ủng hộ!
              </Text>
              <TouchableOpacity style={styles.btn} onPress={reset}>
                <Text style={styles.btnText}>Tuyệt vời! 🎉</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  sheet: {
    backgroundColor: COLORS.white, borderTopLeftRadius: 28,
    borderTopRightRadius: 28, padding: 28, paddingBottom: 48
  },
  closeBtn: { position: 'absolute', top: 20, right: 24, zIndex: 1 },
  closeText: { fontSize: 20, color: COLORS.textSecondary },
  title: { fontSize: 22, color: COLORS.text, ...FONTS.bold, marginBottom: 4, marginTop: 8 },
  subtitle: { color: COLORS.textSecondary, fontSize: 14, marginBottom: 20 },
  planCard: {
    flexDirection: 'row', alignItems: 'center', borderRadius: 14, padding: 16,
    borderWidth: 2, borderColor: COLORS.border, marginBottom: 10, position: 'relative'
  },
  planSelected: { borderColor: COLORS.primary, backgroundColor: COLORS.primaryLight },
  planBest: { borderColor: '#F39C12' },
  bestBadge: {
    position: 'absolute', top: -10, right: 12,
    backgroundColor: '#F39C12', borderRadius: 8, paddingHorizontal: 8, paddingVertical: 2
  },
  bestText: { color: COLORS.white, fontSize: 10, ...FONTS.bold },
  planEmoji: { fontSize: 28, marginRight: 14 },
  planInfo: { flex: 1 },
  planLabel: { fontSize: 16, color: COLORS.text, ...FONTS.semibold },
  planDesc: { fontSize: 12, color: COLORS.textSecondary },
  planPrice: { fontSize: 15, color: COLORS.primary, ...FONTS.bold },
  btn: { backgroundColor: COLORS.primary, borderRadius: 12, paddingVertical: 15, alignItems: 'center', marginTop: 16 },
  btnDisabled: { opacity: 0.4 },
  btnText: { color: COLORS.white, fontSize: 16, ...FONTS.semibold },
  payBtn: {
    flexDirection: 'row', alignItems: 'center', borderRadius: 14, padding: 16,
    backgroundColor: COLORS.bg, marginBottom: 10, borderWidth: 1.5
  },
  payEmoji: { fontSize: 28, marginRight: 14 },
  payLabel: { fontSize: 15, color: COLORS.text, ...FONTS.semibold },
  payDesc: { fontSize: 11, color: COLORS.textSecondary, marginTop: 2 },
  payArrow: { color: COLORS.textSecondary, fontSize: 18 },
  sandboxNote: {
    color: '#F39C12', fontSize: 12, textAlign: 'center',
    marginTop: 8, marginBottom: 4
  },
  back: { color: COLORS.primary, textAlign: 'center', marginTop: 12, fontSize: 14 },
  center: { alignItems: 'center', paddingVertical: 16 },
  successEmoji: { fontSize: 64, marginBottom: 16 },
  successTitle: { fontSize: 24, ...FONTS.bold, color: COLORS.text, marginBottom: 8 },
  successSub: { color: COLORS.textSecondary, textAlign: 'center', marginBottom: 24, lineHeight: 22 }
});
