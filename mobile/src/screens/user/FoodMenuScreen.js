import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import axiosInstance from '../../api/axiosConfig';
import { COLORS, SPACING, SHADOWS } from '../../styles/theme';

const MEAL_ICONS = {
  BREAKFAST: '🌅',
  LUNCH: '☀️',
  DINNER: '🌙',
};

export default function FoodMenuScreen({ navigation }) {
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [viewType, setViewType] = useState('daily'); // 'daily' | 'weekly'
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [menuForDate, setMenuForDate] = useState([]);
  const [allMenus, setAllMenus] = useState([]);
  const [error, setError] = useState('');

  const fetchMenuData = useCallback(async () => {
    try {
      setError('');
      if (viewType === 'daily') {
        const res = await axiosInstance.get('/food-menus/date', {
          params: { date: selectedDate },
        });
        if (res.data?.success) {
          setMenuForDate(Array.isArray(res.data.data) ? res.data.data : []);
        }
      } else {
        const res = await axiosInstance.get('/food-menus');
        if (res.data?.success) {
          setAllMenus(Array.isArray(res.data.data) ? res.data.data : []);
        }
      }
    } catch (e) {
      setError('Failed to load food menu. Please try again.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [viewType, selectedDate]);

  useEffect(() => {
    setLoading(true);
    fetchMenuData();
  }, [fetchMenuData]);

  const shiftDate = (days) => {
    const d = new Date(selectedDate + 'T00:00:00');
    d.setDate(d.getDate() + days);
    setSelectedDate(d.toISOString().split('T')[0]);
  };

  const setToday = () => {
    setSelectedDate(new Date().toISOString().split('T')[0]);
  };

  const formatDateDisplay = (dateStr) => {
    const d = new Date(dateStr + 'T00:00:00');
    return d.toLocaleDateString('en-IN', {
      weekday: 'long',
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  const groupByMealType = (items) => {
    const grouped = { BREAKFAST: [], LUNCH: [], DINNER: [] };
    (items || []).forEach((item) => {
      const key = String(item.meal_type || '').toUpperCase();
      if (grouped[key]) grouped[key].push(item);
    });
    return grouped;
  };

  const getWeekDates = () => {
    const dates = [];
    const current = new Date();
    const day = current.getDay();
    const distanceToMonday = day === 0 ? -6 : 1 - day;
    const monday = new Date(current);
    monday.setDate(current.getDate() + distanceToMonday);
    for (let i = 0; i < 7; i++) {
      const d = new Date(monday);
      d.setDate(monday.getDate() + i);
      dates.push(d.toISOString().split('T')[0]);
    }
    return dates;
  };

  const dailyMenus = groupByMealType(menuForDate);
  const weekDates = getWeekDates();

  const renderMealSection = (mealType, items) => (
    <View key={mealType} style={styles.mealCard}>
      <Text style={styles.mealHeader}>
        {MEAL_ICONS[mealType] || '🍴'} {mealType}
      </Text>
      {items.length === 0 ? (
        <Text style={styles.noItems}>No menu items available for {mealType.toLowerCase()}</Text>
      ) : (
        items.map((item, idx) => (
          <View key={item.id || idx} style={styles.mealItem}>
            <View style={styles.itemHeader}>
              <Text style={styles.itemName}>{item.item_name}</Text>
              <View style={[styles.tag, item.is_veg ? styles.vegTag : styles.nonVegTag]}>
                <Text style={[styles.tagText, item.is_veg ? styles.vegText : styles.nonVegText]}>
                  {item.is_veg ? '🌱 Veg' : '🍗 Non-Veg'}
                </Text>
              </View>
            </View>
            {item.description ? <Text style={styles.itemDesc}>{item.description}</Text> : null}
            <Text style={item.is_available ? styles.available : styles.unavailable}>
              {item.is_available ? '✓ Available' : '✗ Not Available'}
            </Text>
          </View>
        ))
      )}
    </View>
  );

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => {
            setRefreshing(true);
            fetchMenuData();
          }}
          colors={[COLORS.primary]}
        />
      }
    >
      <View style={styles.headerRow}>
        <View style={{ flex: 1 }}>
          <Text style={styles.title}>🍽️ Food Menu</Text>
          <Text style={styles.subtitle}>Check daily and weekly delicious meals</Text>
        </View>
        <TouchableOpacity
          style={styles.confirmQuickBtn}
          onPress={() => navigation.navigate('FoodConfirmation')}
        >
          <Text style={styles.confirmQuickBtnText}>Confirm Meals →</Text>
        </TouchableOpacity>
      </View>

      {error ? <Text style={styles.errorText}>{error}</Text> : null}

      {/* View Toggle Tabs */}
      <View style={styles.tabsRow}>
        <TouchableOpacity
          style={[styles.tabBtn, viewType === 'daily' && styles.tabBtnActive]}
          onPress={() => setViewType('daily')}
        >
          <Text style={[styles.tabText, viewType === 'daily' && styles.tabTextActive]}>
            📅 Daily Menu
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tabBtn, viewType === 'weekly' && styles.tabBtnActive]}
          onPress={() => setViewType('weekly')}
        >
          <Text style={[styles.tabText, viewType === 'weekly' && styles.tabTextActive]}>
            🗓️ Weekly Food Menu
          </Text>
        </TouchableOpacity>
      </View>

      {viewType === 'daily' ? (
        <>
          <View style={styles.dateBar}>
            <View style={styles.dateActions}>
              <TouchableOpacity style={styles.dateNavBtn} onPress={() => shiftDate(-1)}>
                <Text style={styles.dateNavText}>← Prev</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.dateTodayBtn} onPress={setToday}>
                <Text style={styles.dateTodayText}>Today</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.dateNavBtn} onPress={() => shiftDate(1)}>
                <Text style={styles.dateNavText}>Next →</Text>
              </TouchableOpacity>
            </View>
            <Text style={styles.selectedDateText}>📅 {formatDateDisplay(selectedDate)}</Text>
          </View>

          {loading ? (
            <ActivityIndicator size="large" color={COLORS.primary} style={{ marginTop: 24 }} />
          ) : (
            <>
              {renderMealSection('BREAKFAST', dailyMenus.BREAKFAST)}
              {renderMealSection('LUNCH', dailyMenus.LUNCH)}
              {renderMealSection('DINNER', dailyMenus.DINNER)}
            </>
          )}
        </>
      ) : loading ? (
        <ActivityIndicator size="large" color={COLORS.primary} style={{ marginTop: 24 }} />
      ) : (
        weekDates.map((dateStr) => {
          const dayItems = groupByMealType(allMenus.filter((m) => m.menu_date === dateStr));
          const d = new Date(dateStr + 'T00:00:00');
          return (
            <View key={dateStr} style={styles.weekDayCard}>
              <Text style={styles.weekDayTitle}>
                {d.toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'short' })}
              </Text>
              {['BREAKFAST', 'LUNCH', 'DINNER'].map((meal) => (
                <View key={meal} style={styles.weekMealRow}>
                  <Text style={styles.weekMealLabel}>
                    {MEAL_ICONS[meal]} {meal}:
                  </Text>
                  <Text style={styles.weekMealItems}>
                    {dayItems[meal].length > 0
                      ? dayItems[meal].map((i) => `${i.item_name} ${i.is_veg ? '🌱' : '🍗'}`).join(', ')
                      : 'Not set'}
                  </Text>
                </View>
              ))}
            </View>
          );
        })
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  content: { padding: SPACING.md, paddingBottom: SPACING.xl },
  headerRow: { flexDirection: 'row', alignItems: 'center', marginBottom: SPACING.md, gap: 8 },
  title: { fontSize: 22, fontWeight: '800', color: COLORS.textPrimary },
  subtitle: { fontSize: 13, color: COLORS.textMuted, marginTop: 2 },
  confirmQuickBtn: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
  },
  confirmQuickBtnText: { color: '#FFFFFF', fontWeight: '700', fontSize: 12 },
  errorText: { color: COLORS.danger, marginBottom: SPACING.sm },

  tabsRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    paddingBottom: 10,
  },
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

  dateBar: {
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    padding: 12,
    marginBottom: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  dateActions: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  dateNavBtn: {
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 8,
  },
  dateNavText: { fontWeight: '700', color: COLORS.textSecondary, fontSize: 13 },
  dateTodayBtn: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 18,
    paddingVertical: 8,
    borderRadius: 8,
  },
  dateTodayText: { fontWeight: '700', color: '#FFFFFF', fontSize: 13 },
  selectedDateText: { fontSize: 14, fontWeight: '700', color: COLORS.textPrimary, textAlign: 'center' },

  mealCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    padding: SPACING.md,
    marginBottom: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    ...SHADOWS.small,
  },
  mealHeader: { fontSize: 16, fontWeight: '800', color: COLORS.primaryDark, marginBottom: 10 },
  noItems: { fontSize: 13, color: COLORS.textMuted, fontStyle: 'italic' },
  mealItem: {
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  itemHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  itemName: { fontSize: 15, fontWeight: '700', color: COLORS.textPrimary, flex: 1 },
  tag: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 10 },
  vegTag: { backgroundColor: '#DCFCE7' },
  nonVegTag: { backgroundColor: '#FEE2E2' },
  tagText: { fontSize: 11, fontWeight: '700' },
  vegText: { color: '#166534' },
  nonVegText: { color: '#991B1B' },
  itemDesc: { fontSize: 13, color: COLORS.textSecondary, marginTop: 4 },
  available: { fontSize: 12, color: COLORS.success, fontWeight: '600', marginTop: 4 },
  unavailable: { fontSize: 12, color: COLORS.danger, fontWeight: '600', marginTop: 4 },

  weekDayCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    padding: SPACING.md,
    marginBottom: SPACING.sm,
    borderWidth: 1,
    borderColor: COLORS.border,
    ...SHADOWS.small,
  },
  weekDayTitle: { fontSize: 15, fontWeight: '800', color: COLORS.primaryDark, marginBottom: 8 },
  weekMealRow: { marginBottom: 6 },
  weekMealLabel: { fontSize: 12, fontWeight: '700', color: COLORS.textPrimary },
  weekMealItems: { fontSize: 13, color: COLORS.textSecondary, marginTop: 1 },
});
