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

export default function UserDashboardScreen({ navigation }) {
  const { user } = useContext(AuthContext);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [profile, setProfile] = useState(user);
  const [circulars, setCirculars] = useState([]);
  const [complaints, setComplaints] = useState([]);
  const [todayMenu, setTodayMenu] = useState([]);

  const fetchUserData = useCallback(async () => {
    if (!user?.id) return;
    try {
      const todayStr = new Date().toISOString().split('T')[0];
      const [profileRes, circularRes, complaintRes, menuRes] = await Promise.allSettled([
        axiosInstance.get(`/users/${user.id}`),
        axiosInstance.get('/circulars'),
        axiosInstance.get('/complaints'),
        axiosInstance.get('/food-menus/date', { params: { date: todayStr } }),
      ]);

      if (profileRes.status === 'fulfilled' && profileRes.value.data?.success) {
        setProfile(profileRes.value.data.data || user);
      }
      if (circularRes.status === 'fulfilled' && circularRes.value.data?.success) {
        setCirculars(Array.isArray(circularRes.value.data.data) ? circularRes.value.data.data : []);
      }
      if (complaintRes.status === 'fulfilled' && complaintRes.value.data?.success) {
        setComplaints(Array.isArray(complaintRes.value.data.data) ? complaintRes.value.data.data : []);
      }
      if (menuRes.status === 'fulfilled' && menuRes.value.data?.success) {
        setTodayMenu(Array.isArray(menuRes.value.data.data) ? menuRes.value.data.data : []);
      }
    } catch (e) {
      console.log('Error fetching dashboard data', e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [user]);

  useEffect(() => {
    fetchUserData();
  }, [fetchUserData]);

  const onRefresh = () => {
    setRefreshing(true);
    fetchUserData();
  };

  const {
    today,
    isAfter10th,
    penaltyDays,
    lateFeePenalty,
    baseRent,
    electricityCharges,
    totalPayable,
  } = calculateDues(profile);

  const recentCirculars = circulars.slice(0, 3);
  const recentComplaints = complaints.slice(0, 3);

  const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
  const recentFoodUpdate = circulars.find(
    (c) => c.title && c.title.toLowerCase().includes('food') && new Date(c.createdAt) > oneDayAgo
  );

  const groupedMenu = todayMenu.reduce((acc, item) => {
    const key = item.meal_type || 'OTHER';
    if (!acc[key]) acc[key] = [];
    acc[key].push(item);
    return acc;
  }, {});

  const handlePayWithRazorpay = () => {
    Alert.alert(
      'Razorpay Payment',
      `Proceed to pay ₹${totalPayable.toLocaleString()} for ${today.toLocaleString('default', { month: 'long', year: 'numeric' })}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'View Payments',
          onPress: () => navigation.navigate('Payments'),
        },
      ]
    );
  };

  const getStatusStyle = (status) => {
    const s = String(status || '').toUpperCase();
    if (s === 'RESOLVED') return { bg: '#DCFCE7', text: '#166534' };
    if (s === 'IN_PROGRESS') return { bg: '#FEF3C7', text: '#92400E' };
    return { bg: '#FEE2E2', text: '#991B1B' };
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={COLORS.primary} />
        <Text style={styles.loadingText}>Loading your accommodation details...</Text>
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[COLORS.primary]} />}
    >
      {recentFoodUpdate ? (
        <View style={styles.foodAlertBanner}>
          <Text style={styles.foodAlertIcon}>🍽️</Text>
          <Text style={styles.foodAlertText}>
            <Text style={{ fontWeight: '800' }}>Food Update: </Text>
            {recentFoodUpdate.message}
          </Text>
        </View>
      ) : null}

      {/* Welcome Banner Card */}
      <View style={styles.welcomeCard}>
        <Text style={styles.welcomeTitle}>Welcome, {profile?.name || 'Resident'}! 👋</Text>
        <View style={styles.pillsRow}>
          <View style={styles.pill}>
            <Text style={styles.pillText}>Block {profile?.block_number || '1'}</Text>
          </View>
          <View style={styles.pill}>
            <Text style={styles.pillText}>Floor {profile?.floor_number || '1'}</Text>
          </View>
          <View style={styles.pill}>
            <Text style={styles.pillText}>Room {profile?.room_number || '101'}</Text>
          </View>
          <View style={[styles.pill, styles.pillHighlight]}>
            <Text style={[styles.pillText, styles.pillHighlightText]}>
              Sharing: {profile?.room_type || profile?.sharing_type || '4 Sharing'}
            </Text>
          </View>
        </View>
      </View>

      {/* Rent & Electricity Payment Card */}
      <View style={[styles.card, isAfter10th && styles.cardWarningBorder]}>
        <Text style={styles.cardTitle}>💳 Rent & Electricity Payment</Text>
        <Text style={styles.cardSubtitle}>
          Billing Month: {today.toLocaleString('default', { month: 'long', year: 'numeric' })}
        </Text>

        <View style={styles.rentBreakdown}>
          <View style={styles.rentRow}>
            <Text style={styles.rentLabel}>MONTHLY SHARING RENT</Text>
            <Text style={styles.rentValue}>₹{baseRent.toLocaleString()}</Text>
          </View>
          <View style={styles.rentRow}>
            <Text style={styles.rentLabel}>ELECTRICITY CHARGES</Text>
            <Text style={styles.rentValue}>₹{electricityCharges.toLocaleString()}</Text>
          </View>
          {isAfter10th ? (
            <View style={[styles.rentRow, styles.penaltyBox]}>
              <Text style={styles.penaltyLabel}>
                LATE FEE PENALTY ({penaltyDays} days × ₹100)
              </Text>
              <Text style={styles.penaltyValue}>+₹{lateFeePenalty.toLocaleString()}</Text>
            </View>
          ) : null}
          <View style={[styles.rentRow, styles.totalRow]}>
            <Text style={styles.totalLabel}>TOTAL PAYABLE AMOUNT</Text>
            <Text style={styles.totalValue}>₹{totalPayable.toLocaleString()}</Text>
          </View>
        </View>

        <View style={[styles.noticeBanner, isAfter10th ? styles.noticeDanger : styles.noticeInfo]}>
          <Text style={[styles.noticeText, isAfter10th ? styles.noticeDangerText : styles.noticeInfoText]}>
            {isAfter10th
              ? '⚠️ Overdue Warning: Rent payment was due on the 10th. A late fee penalty of ₹100/day is being added daily starting from the 11th. Please pay immediately.'
              : 'ℹ️ Payment Reminder: Please pay your rent before the 10th of this month to avoid a late fee penalty of ₹100 per day.'}
          </Text>
        </View>

        <TouchableOpacity style={styles.razorpayBtn} onPress={handlePayWithRazorpay}>
          <Text style={styles.razorpayBtnText}>
            Pay ₹{totalPayable.toLocaleString()} via Razorpay 💳
          </Text>
        </TouchableOpacity>
      </View>

      {/* Interactive Nav Card: Recent Announcements */}
      <TouchableOpacity
        style={styles.card}
        activeOpacity={0.85}
        onPress={() => navigation.navigate('Circulars')}
      >
        <Text style={styles.cardTitle}>📢 Recent Announcements</Text>
        <Text style={styles.cardSubtitle}>Hostel circulars and notices</Text>

        {recentCirculars.length > 0 ? (
          recentCirculars.map((c) => (
            <View key={c.id} style={styles.listItem}>
              <Text style={styles.listItemTitle}>{c.title}</Text>
              <Text style={styles.listItemBody} numberOfLines={2}>{c.message}</Text>
              <Text style={styles.listItemDate}>{new Date(c.createdAt).toLocaleDateString()}</Text>
            </View>
          ))
        ) : (
          <Text style={styles.emptyText}>No announcements yet</Text>
        )}
        <Text style={styles.linkFooter}>View All Announcements →</Text>
      </TouchableOpacity>

      {/* Interactive Nav Card: Today's Menu */}
      <TouchableOpacity
        style={styles.card}
        activeOpacity={0.85}
        onPress={() => navigation.navigate('FoodMenu')}
      >
        <Text style={styles.cardTitle}>📋 Today's Menu</Text>
        <Text style={styles.cardSubtitle}>Check daily meals menu</Text>

        {Object.keys(groupedMenu).length > 0 ? (
          Object.entries(groupedMenu).map(([mealType, items]) => (
            <View key={mealType} style={styles.menuPreviewGroup}>
              <Text style={styles.menuGroupTitle}>{mealType}</Text>
              {items.map((item) => (
                <Text key={item.id} style={styles.menuItemText}>
                  • {item.item_name} {item.is_veg ? '🌱' : '🍖'}
                </Text>
              ))}
            </View>
          ))
        ) : (
          <Text style={styles.emptyText}>No menu available for today</Text>
        )}
        <Text style={styles.linkFooter}>View Full Menu →</Text>
      </TouchableOpacity>

      {/* Interactive Nav Card: My Complaints */}
      <TouchableOpacity
        style={styles.card}
        activeOpacity={0.85}
        onPress={() => navigation.navigate('Complaints')}
      >
        <Text style={styles.cardTitle}>📝 My Complaints</Text>
        <Text style={styles.cardSubtitle}>Track & log maintenance issues</Text>

        {recentComplaints.length > 0 ? (
          recentComplaints.map((comp) => {
            const st = getStatusStyle(comp.status);
            return (
              <View key={comp.id} style={styles.complaintRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.listItemTitle}>{comp.title}</Text>
                  <Text style={styles.listItemDate}>
                    {new Date(comp.createdAt).toLocaleDateString()}
                  </Text>
                </View>
                <View style={[styles.statusBadge, { backgroundColor: st.bg }]}>
                  <Text style={[styles.statusBadgeText, { color: st.text }]}>
                    {comp.status || 'OPEN'}
                  </Text>
                </View>
              </View>
            );
          })
        ) : (
          <Text style={styles.emptyText}>No complaints yet</Text>
        )}
        <Text style={styles.linkFooter}>View All Complaints →</Text>
      </TouchableOpacity>

      {/* Interactive Nav Card: Food Confirmation */}
      <TouchableOpacity
        style={[styles.card, { marginBottom: SPACING.xl }]}
        activeOpacity={0.85}
        onPress={() => navigation.navigate('FoodConfirmation')}
      >
        <Text style={styles.cardTitle}>🍽️ Food Confirmation</Text>
        <Text style={styles.cardSubtitle}>Daily meal confirmations</Text>
        <Text style={styles.confirmDesc}>
          Confirm or cancel your breakfast, lunch, and dinner preferences for tomorrow.
        </Text>
        <TouchableOpacity
          style={styles.primaryBtn}
          onPress={() => navigation.navigate('FoodConfirmation')}
        >
          <Text style={styles.primaryBtnText}>Submit Confirmation</Text>
        </TouchableOpacity>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  content: { padding: SPACING.md },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: COLORS.background },
  loadingText: { marginTop: 12, color: COLORS.textSecondary, fontSize: 14 },

  foodAlertBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.warningBg,
    borderWidth: 1,
    borderColor: COLORS.warning,
    borderRadius: 12,
    padding: 14,
    marginBottom: SPACING.md,
    gap: 10,
  },
  foodAlertIcon: { fontSize: 20 },
  foodAlertText: { flex: 1, color: '#78350F', fontSize: 13, lineHeight: 18 },

  welcomeCard: {
    backgroundColor: COLORS.primary,
    borderRadius: 20,
    padding: SPACING.lg,
    marginBottom: SPACING.md,
    ...SHADOWS.medium,
  },
  welcomeTitle: { color: '#FFFFFF', fontSize: 24, fontWeight: '800', marginBottom: 12 },
  pillsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  pill: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.3)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  pillText: { color: '#FFFFFF', fontSize: 12, fontWeight: '600' },
  pillHighlight: { backgroundColor: '#FFFFFF' },
  pillHighlightText: { color: COLORS.primaryDark, fontWeight: '700' },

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

  rentBreakdown: {
    backgroundColor: COLORS.surfaceMuted,
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 10,
  },
  rentRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  rentLabel: { fontSize: 11, fontWeight: '700', color: COLORS.textMuted },
  rentValue: { fontSize: 16, fontWeight: '800', color: COLORS.textPrimary },
  penaltyBox: {
    backgroundColor: COLORS.dangerBg,
    padding: 8,
    borderRadius: 8,
  },
  penaltyLabel: { fontSize: 11, fontWeight: '700', color: COLORS.danger, flex: 1 },
  penaltyValue: { fontSize: 15, fontWeight: '800', color: COLORS.danger },
  totalRow: { borderTopWidth: 1, borderTopColor: COLORS.border, paddingTop: 10 },
  totalLabel: { fontSize: 12, fontWeight: '800', color: COLORS.textPrimary },
  totalValue: { fontSize: 20, fontWeight: '900', color: COLORS.primaryDark },

  noticeBanner: { padding: 12, borderRadius: 10, marginTop: 12, borderWidth: 1 },
  noticeInfo: { backgroundColor: COLORS.infoBg, borderColor: COLORS.infoBorder },
  noticeDanger: { backgroundColor: COLORS.dangerBg, borderColor: COLORS.dangerBorder },
  noticeText: { fontSize: 12, lineHeight: 18 },
  noticeInfoText: { color: '#1E40AF' },
  noticeDangerText: { color: '#991B1B' },

  razorpayBtn: {
    backgroundColor: COLORS.primary,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 12,
  },
  razorpayBtnText: { color: '#FFFFFF', fontSize: 15, fontWeight: '700' },

  listItem: {
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  listItemTitle: { fontSize: 14, fontWeight: '700', color: COLORS.textPrimary },
  listItemBody: { fontSize: 13, color: COLORS.textSecondary, marginTop: 2 },
  listItemDate: { fontSize: 11, color: COLORS.textMuted, marginTop: 3 },
  emptyText: { fontSize: 13, color: COLORS.textMuted, fontStyle: 'italic', marginVertical: 6 },
  linkFooter: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.primary,
    marginTop: 10,
    textAlign: 'right',
  },

  menuPreviewGroup: { marginBottom: 8 },
  menuGroupTitle: { fontSize: 12, fontWeight: '800', color: COLORS.primary, marginBottom: 2 },
  menuItemText: { fontSize: 13, color: COLORS.textSecondary, marginLeft: 4 },

  complaintRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    gap: 8,
  },
  statusBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 },
  statusBadgeText: { fontSize: 11, fontWeight: '700' },

  confirmDesc: { fontSize: 13, color: COLORS.textSecondary, lineHeight: 19, marginBottom: 12 },
  primaryBtn: {
    backgroundColor: COLORS.primary,
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: 'center',
  },
  primaryBtnText: { color: '#FFFFFF', fontWeight: '700', fontSize: 14 },
});
