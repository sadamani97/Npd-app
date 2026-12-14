import React, { useState, useEffect, useContext, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { AuthContext } from '../../context/AuthContext';
import axiosInstance from '../../api/axiosConfig';
import { COLORS, SPACING, SHADOWS } from '../../styles/theme';

export default function CircularsScreen() {
  const { user } = useContext(AuthContext);
  const [activeTab, setActiveTab] = useState('announcements'); // 'announcements' | 'updates'
  const [filter, setFilter] = useState('all'); // 'all' | 'high' | 'normal'
  const [selectedCircular, setSelectedCircular] = useState(null);
  const [circulars, setCirculars] = useState([]);
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchData = useCallback(async () => {
    try {
      const requests = [axiosInstance.get('/circulars')];
      if (user?.id) {
        requests.push(axiosInstance.get(`/payments/history/${user.id}`));
      }
      const [circRes, payRes] = await Promise.allSettled(requests);

      if (circRes.status === 'fulfilled' && circRes.value.data?.success) {
        setCirculars(Array.isArray(circRes.value.data.data) ? circRes.value.data.data : []);
      }
      if (payRes && payRes.status === 'fulfilled' && payRes.value.data?.success) {
        const list = payRes.value.data.data?.payments || payRes.value.data.data || [];
        setPayments(Array.isArray(list) ? list : []);
      }
    } catch (e) {
      console.log('Error loading circulars', e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [user?.id]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const getPriorityBadge = (priority) => {
    switch (String(priority || '').toUpperCase()) {
      case 'HIGH':
        return { label: '🔴 High Priority', bg: '#FEE2E2', text: '#991B1B' };
      case 'MEDIUM':
        return { label: '🟡 Medium Priority', bg: '#FEF3C7', text: '#92400E' };
      case 'LOW':
        return { label: '🟢 Low Priority', bg: '#DCFCE7', text: '#166534' };
      default:
        return { label: 'Normal', bg: '#E2E8F0', text: '#475569' };
    }
  };

  const filteredCirculars = circulars.filter((c) => {
    if (filter === 'high') return c.priority === 'HIGH';
    if (filter === 'normal') return c.priority !== 'HIGH';
    return true;
  });

  const getRecentUpdates = () => {
    const updates = [];
    circulars.forEach((c) => {
      updates.push({
        id: `circular-${c.id}`,
        icon: c.title?.includes('Food') ? '🍽️' : '📢',
        title: c.title,
        message: c.message,
        date: new Date(c.createdAt),
        priority: c.priority,
      });
    });

    payments.forEach((p) => {
      const monthDate = new Date(p.month + '-02T00:00:00');
      const monthName = isNaN(monthDate)
        ? p.month
        : monthDate.toLocaleString('default', { month: 'long', year: 'numeric' });
      const createdDate = p.createdAt ? new Date(p.createdAt) : monthDate;

      updates.push({
        id: `rent-gen-${p.id}`,
        icon: '✉️',
        title: `Rent Invoice Generated - ${monthName}`,
        message: `Your rent bill of ₹${(Number(p.rent_amount || 0) + Number(p.electricity_amount || 0)).toLocaleString()} for ${monthName} has been generated. Status: ${p.payment_status}.`,
        date: createdDate,
      });

      if (p.payment_status === 'PENDING') {
        const today = new Date();
        const isOverdue =
          today.getDate() > 10 &&
          today.getMonth() === monthDate.getMonth() &&
          today.getFullYear() === monthDate.getFullYear();

        updates.push({
          id: `rent-remind-${p.id}`,
          icon: '💳',
          title: isOverdue
            ? `⚠️ Rent Overdue Warning - ${monthName}`
            : `📅 Rent Payment Reminder - ${monthName}`,
          message: isOverdue
            ? `Your payment for ${monthName} is overdue past the 10th. A late fee penalty of ₹100/day accumulates daily.`
            : `Please pay your rent for ${monthName} before the 10th to avoid late fees.`,
          date: today > monthDate ? today : monthDate,
          priority: isOverdue ? 'HIGH' : 'NORMAL',
        });
      }
    });

    return updates.sort((a, b) => b.date - a.date);
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={COLORS.primary} />
        <Text style={styles.loadingText}>Loading notifications...</Text>
      </View>
    );
  }

  if (selectedCircular) {
    const badge = getPriorityBadge(selectedCircular.priority);
    return (
      <ScrollView style={styles.container} contentContainerStyle={styles.content}>
        <TouchableOpacity style={styles.backBtn} onPress={() => setSelectedCircular(null)}>
          <Text style={styles.backBtnText}>← Back to List</Text>
        </TouchableOpacity>

        <View style={styles.detailCard}>
          <Text style={styles.detailTitle}>{selectedCircular.title}</Text>
          <View style={styles.detailMetaRow}>
            <View style={[styles.badge, { backgroundColor: badge.bg }]}>
              <Text style={[styles.badgeText, { color: badge.text }]}>{badge.label}</Text>
            </View>
            <Text style={styles.dateText}>
              📅 {new Date(selectedCircular.createdAt).toLocaleDateString('en-US', {
                weekday: 'short',
                year: 'numeric',
                month: 'short',
                day: 'numeric',
              })}
            </Text>
          </View>

          <Text style={styles.detailSectionTitle}>📌 Details</Text>
          <Text style={styles.detailBody}>{selectedCircular.message}</Text>

          <View style={styles.detailFooter}>
            <Text style={styles.footerMeta}>Created by: Admin</Text>
          </View>
        </View>
      </ScrollView>
    );
  }

  const recentUpdates = getRecentUpdates();

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => {
            setRefreshing(true);
            fetchData();
          }}
          colors={[COLORS.primary]}
        />
      }
    >
      <Text style={styles.title}>📢 Circulars & Updates</Text>
      <Text style={styles.subtitle}>Stay informed with hostel notices & rent reminders</Text>

      {/* Main Tabs */}
      <View style={styles.tabsRow}>
        <TouchableOpacity
          style={[styles.tabBtn, activeTab === 'announcements' && styles.tabBtnActive]}
          onPress={() => setActiveTab('announcements')}
        >
          <Text style={[styles.tabText, activeTab === 'announcements' && styles.tabTextActive]}>
            📢 Announcements
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tabBtn, activeTab === 'updates' && styles.tabBtnActive]}
          onPress={() => setActiveTab('updates')}
        >
          <Text style={[styles.tabText, activeTab === 'updates' && styles.tabTextActive]}>
            🔔 Recent Updates
          </Text>
        </TouchableOpacity>
      </View>

      {activeTab === 'announcements' ? (
        <>
          <View style={styles.filterRow}>
            {[
              { key: 'all', label: 'All' },
              { key: 'high', label: '🔴 High Priority' },
              { key: 'normal', label: 'Normal' },
            ].map((f) => (
              <TouchableOpacity
                key={f.key}
                style={[styles.filterChip, filter === f.key && styles.filterChipActive]}
                onPress={() => setFilter(f.key)}
              >
                <Text style={[styles.filterText, filter === f.key && styles.filterTextActive]}>
                  {f.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {filteredCirculars.length === 0 ? (
            <View style={styles.emptyCard}>
              <Text style={styles.emptyText}>No announcements found</Text>
            </View>
          ) : (
            filteredCirculars.map((c) => {
              const badge = getPriorityBadge(c.priority);
              return (
                <TouchableOpacity
                  key={c.id}
                  style={styles.card}
                  onPress={() => setSelectedCircular(c)}
                >
                  <View style={styles.cardTop}>
                    <Text style={styles.cardTitle}>{c.title}</Text>
                    <View style={[styles.badge, { backgroundColor: badge.bg }]}>
                      <Text style={[styles.badgeText, { color: badge.text }]}>{badge.label}</Text>
                    </View>
                  </View>
                  <Text style={styles.cardBody} numberOfLines={2}>{c.message}</Text>
                  <View style={styles.cardBottom}>
                    <Text style={styles.dateText}>
                      📅 {new Date(c.createdAt).toLocaleDateString()}
                    </Text>
                    <Text style={styles.readMore}>Read Details →</Text>
                  </View>
                </TouchableOpacity>
              );
            })
          )}
        </>
      ) : recentUpdates.length === 0 ? (
        <View style={styles.emptyCard}>
          <Text style={styles.emptyText}>No recent updates</Text>
        </View>
      ) : (
        recentUpdates.map((u) => (
          <View key={u.id} style={styles.card}>
            <View style={styles.updateHeader}>
              <Text style={styles.updateIcon}>{u.icon}</Text>
              <Text style={styles.cardTitle}>{u.title}</Text>
            </View>
            <Text style={styles.cardBody}>{u.message}</Text>
            <Text style={styles.dateText}>
              {isNaN(u.date) ? '' : u.date.toLocaleDateString()}
            </Text>
          </View>
        ))
      )}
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

  tabsRow: { flexDirection: 'row', gap: 10, marginBottom: SPACING.md },
  tabBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: '#E2E8F0',
    alignItems: 'center',
  },
  tabBtnActive: { backgroundColor: COLORS.primary },
  tabText: { fontSize: 13, fontWeight: '700', color: '#475569' },
  tabTextActive: { color: '#FFFFFF' },

  filterRow: { flexDirection: 'row', gap: 8, marginBottom: SPACING.md },
  filterChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  filterChipActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  filterText: { fontSize: 12, fontWeight: '600', color: COLORS.textSecondary },
  filterTextActive: { color: '#FFFFFF' },

  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    padding: SPACING.md,
    marginBottom: SPACING.sm,
    borderWidth: 1,
    borderColor: COLORS.border,
    ...SHADOWS.small,
  },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 },
  cardTitle: { fontSize: 15, fontWeight: '800', color: COLORS.textPrimary, flex: 1 },
  badge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 10 },
  badgeText: { fontSize: 10, fontWeight: '700' },
  cardBody: { fontSize: 13, color: COLORS.textSecondary, marginTop: 6, lineHeight: 19 },
  cardBottom: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 10,
  },
  dateText: { fontSize: 11, color: COLORS.textMuted },
  readMore: { fontSize: 12, fontWeight: '700', color: COLORS.primary },

  updateHeader: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  updateIcon: { fontSize: 18 },

  backBtn: {
    alignSelf: 'flex-start',
    backgroundColor: '#E2E8F0',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
    marginBottom: SPACING.md,
  },
  backBtnText: { fontWeight: '700', color: COLORS.textPrimary, fontSize: 13 },
  detailCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    padding: SPACING.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    ...SHADOWS.small,
  },
  detailTitle: { fontSize: 20, fontWeight: '800', color: COLORS.textPrimary, marginBottom: 10 },
  detailMetaRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 16 },
  detailSectionTitle: { fontSize: 14, fontWeight: '800', color: COLORS.primaryDark, marginBottom: 6 },
  detailBody: { fontSize: 14, color: COLORS.textSecondary, lineHeight: 22 },
  detailFooter: {
    marginTop: 20,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  footerMeta: { fontSize: 12, color: COLORS.textMuted },

  emptyCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    padding: SPACING.xl,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  emptyText: { fontSize: 14, color: COLORS.textMuted },
});
