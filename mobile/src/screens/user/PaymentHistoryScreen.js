import React, { useState, useEffect, useContext, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
  Alert,
} from 'react-native';
import { AuthContext } from '../../context/AuthContext';
import axiosInstance from '../../api/axiosConfig';
import { COLORS, SPACING, SHADOWS } from '../../styles/theme';
import { calculateDues } from '../../utils/rentHelper';

export default function PaymentHistoryScreen() {
  const { user } = useContext(AuthContext);
  const [profile, setProfile] = useState(user);
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchPaymentData = useCallback(async () => {
    if (!user?.id) return;
    try {
      const [profRes, payRes] = await Promise.allSettled([
        axiosInstance.get(`/users/${user.id}`),
        axiosInstance.get(`/payments/history/${user.id}`),
      ]);

      if (profRes.status === 'fulfilled' && profRes.value.data?.success) {
        setProfile(profRes.value.data.data || user);
      }
      if (payRes.status === 'fulfilled' && payRes.value.data?.success) {
        const list = payRes.value.data.data?.payments || payRes.value.data.data || [];
        setPayments(Array.isArray(list) ? list : []);
      }
    } catch (e) {
      console.log('Error fetching payment history', e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [user]);

  useEffect(() => {
    fetchPaymentData();
  }, [fetchPaymentData]);

  const {
    today,
    isAfter10th,
    penaltyDays,
    lateFeePenalty,
    baseRent,
    electricityCharges,
    totalPayable,
  } = calculateDues(profile);

  const handlePayWithRazorpay = () => {
    Alert.alert(
      'Razorpay Checkout (Test Mode)',
      `Amount: ₹${totalPayable.toLocaleString()}\nBilling Month: ${today.toLocaleString('default', { month: 'long', year: 'numeric' })}\n\nNote: Online Razorpay checkout is enabled in test mode on web; please confirm payment with your hostel admin if paying via UPI/Cash.`,
      [{ text: 'OK' }]
    );
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={COLORS.primary} />
        <Text style={styles.loadingText}>Loading payment history...</Text>
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => {
            setRefreshing(true);
            fetchPaymentData();
          }}
          colors={[COLORS.primary]}
        />
      }
    >
      <Text style={styles.title}>💳 My Payments & Rent Details</Text>
      <Text style={styles.subtitle}>
        View current dues, pay online via Razorpay, and view payment history.
      </Text>

      {/* Current Month Due Card */}
      <View style={[styles.card, isAfter10th && styles.cardWarningBorder]}>
        <Text style={styles.cardTitle}>⚡ Current Month Rent & EB Due</Text>
        <Text style={styles.cardSubtitle}>
          Billing Cycle: {today.toLocaleString('default', { month: 'long', year: 'numeric' })}
        </Text>

        <View style={styles.dueGrid}>
          <View style={styles.dueRow}>
            <Text style={styles.dueLabel}>Sharing Base Rent</Text>
            <Text style={styles.dueValue}>₹{baseRent.toLocaleString()}</Text>
          </View>
          <View style={styles.dueRow}>
            <Text style={styles.dueLabel}>Electricity Charges</Text>
            <Text style={styles.dueValue}>₹{electricityCharges.toLocaleString()}</Text>
          </View>
          {isAfter10th ? (
            <View style={[styles.dueRow, styles.penaltyBox]}>
              <Text style={styles.penaltyLabel}>
                Late Fee Penalty ({penaltyDays} days × ₹100)
              </Text>
              <Text style={styles.penaltyValue}>+₹{lateFeePenalty.toLocaleString()}</Text>
            </View>
          ) : null}
          <View style={[styles.dueRow, styles.totalRow]}>
            <Text style={styles.totalLabel}>Total Outstanding Due</Text>
            <Text style={styles.totalValue}>₹{totalPayable.toLocaleString()}</Text>
          </View>
        </View>

        <View style={[styles.banner, isAfter10th ? styles.bannerWarning : styles.bannerInfo]}>
          <Text style={[styles.bannerText, isAfter10th ? styles.bannerWarningText : styles.bannerInfoText]}>
            {isAfter10th
              ? '⚠️ Overdue Warning: Rent payment is overdue past the 10th. ₹100 late fee penalty accumulates daily.'
              : 'ℹ️ Reminder: Please settle your rent before the 10th of this month.'}
          </Text>
        </View>

        <TouchableOpacity style={styles.payBtn} onPress={handlePayWithRazorpay}>
          <Text style={styles.payBtnText}>
            Pay ₹{totalPayable.toLocaleString()} via Razorpay 💳
          </Text>
        </TouchableOpacity>
      </View>

      {/* Payment History & Receipts */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>📜 Payment History & Receipts</Text>

        {payments.length === 0 ? (
          <View style={styles.emptyBox}>
            <Text style={styles.emptyText}>No previous payment records found.</Text>
          </View>
        ) : (
          payments.map((p, idx) => {
            const isPaid = String(p.payment_status || '').toUpperCase() === 'PAID';
            return (
              <View key={p.id || idx} style={styles.historyItem}>
                <View style={styles.historyTop}>
                  <Text style={styles.historyMonth}>{p.month || 'Monthly Bill'}</Text>
                  <View style={[styles.statusBadge, isPaid ? styles.paidBg : styles.pendingBg]}>
                    <Text style={[styles.statusText, isPaid ? styles.paidText : styles.pendingText]}>
                      {p.payment_status || 'PENDING'}
                    </Text>
                  </View>
                </View>

                <View style={styles.historyRow}>
                  <Text style={styles.historyMeta}>
                    Rent: ₹{Number(p.rent_amount || 0).toLocaleString()} • EB: ₹{Number(p.electricity_amount || 0).toLocaleString()}
                  </Text>
                  <Text style={styles.historyTotal}>
                    ₹{Number(p.amount || Number(p.rent_amount || 0) + Number(p.electricity_amount || 0)).toLocaleString()}
                  </Text>
                </View>

                {p.payment_date || p.payment_method ? (
                  <Text style={styles.historySub}>
                    {p.payment_method ? `Method: ${p.payment_method} ` : ''}
                    {p.payment_date ? `• Paid on ${new Date(p.payment_date).toLocaleDateString()}` : ''}
                  </Text>
                ) : null}
              </View>
            );
          })
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  content: { padding: SPACING.md, paddingBottom: SPACING.xl },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: COLORS.background },
  loadingText: { marginTop: 10, color: COLORS.textMuted },

  title: { fontSize: 22, fontWeight: '800', color: COLORS.textPrimary },
  subtitle: { fontSize: 13, color: COLORS.textMuted, marginTop: 2, marginBottom: SPACING.md },

  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    padding: SPACING.md,
    marginBottom: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    ...SHADOWS.small,
  },
  cardWarningBorder: { borderColor: COLORS.warning, borderWidth: 1.5 },
  cardTitle: { fontSize: 17, fontWeight: '800', color: COLORS.textPrimary },
  cardSubtitle: { fontSize: 13, color: COLORS.textMuted, marginTop: 2, marginBottom: 12 },

  dueGrid: {
    backgroundColor: COLORS.surfaceMuted,
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 10,
  },
  dueRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  dueLabel: { fontSize: 13, color: COLORS.textSecondary, fontWeight: '600' },
  dueValue: { fontSize: 16, fontWeight: '800', color: COLORS.textPrimary },
  penaltyBox: { backgroundColor: COLORS.dangerBg, padding: 8, borderRadius: 8 },
  penaltyLabel: { fontSize: 12, fontWeight: '700', color: COLORS.danger, flex: 1 },
  penaltyValue: { fontSize: 15, fontWeight: '800', color: COLORS.danger },
  totalRow: { borderTopWidth: 1, borderTopColor: COLORS.border, paddingTop: 10 },
  totalLabel: { fontSize: 14, fontWeight: '800', color: COLORS.textPrimary },
  totalValue: { fontSize: 20, fontWeight: '900', color: COLORS.primaryDark },

  banner: { padding: 12, borderRadius: 10, marginTop: 12, borderWidth: 1 },
  bannerInfo: { backgroundColor: COLORS.infoBg, borderColor: COLORS.infoBorder },
  bannerWarning: { backgroundColor: COLORS.dangerBg, borderColor: COLORS.dangerBorder },
  bannerText: { fontSize: 12, lineHeight: 18 },
  bannerInfoText: { color: '#1E40AF' },
  bannerWarningText: { color: '#991B1B' },

  payBtn: {
    backgroundColor: COLORS.primary,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 12,
  },
  payBtnText: { color: '#FFFFFF', fontSize: 15, fontWeight: '700' },

  emptyBox: { paddingVertical: 20, alignItems: 'center' },
  emptyText: { color: COLORS.textMuted, fontSize: 14 },

  historyItem: {
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    marginTop: 8,
  },
  historyTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  historyMonth: { fontSize: 15, fontWeight: '800', color: COLORS.textPrimary },
  statusBadge: { paddingHorizontal: 10, paddingVertical: 3, borderRadius: 10 },
  paidBg: { backgroundColor: '#DCFCE7' },
  pendingBg: { backgroundColor: '#FEE2E2' },
  statusText: { fontSize: 11, fontWeight: '700' },
  paidText: { color: '#166534' },
  pendingText: { color: '#991B1B' },
  historyRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 6,
  },
  historyMeta: { fontSize: 12, color: COLORS.textSecondary },
  historyTotal: { fontSize: 16, fontWeight: '800', color: COLORS.primaryDark },
  historySub: { fontSize: 11, color: COLORS.textMuted, marginTop: 4 },
});
