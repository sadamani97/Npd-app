import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
} from 'react-native';
import axiosInstance from '../../api/axiosConfig';
import { COLORS, SPACING, SHADOWS } from '../../styles/theme';

const getTomorrowISO = () => {
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  return tomorrow.toISOString().split('T')[0];
};

export default function FoodConfirmationScreen({ navigation }) {
  const [confirmationDate, setConfirmationDate] = useState(getTomorrowISO());
  const [breakfast, setBreakfast] = useState(false);
  const [lunch, setLunch] = useState(false);
  const [dinner, setDinner] = useState(false);
  const [notes, setNotes] = useState('');
  const [existingConfirmation, setExistingConfirmation] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  const checkExistingConfirmation = useCallback(async (date) => {
    try {
      const res = await axiosInstance.get('/food-confirmations/user/date', {
        params: { confirmation_date: date },
      });
      if (res.data?.success && res.data.data) {
        setExistingConfirmation(res.data.data);
        setBreakfast(Boolean(res.data.data.breakfast));
        setLunch(Boolean(res.data.data.lunch));
        setDinner(Boolean(res.data.data.dinner));
        setNotes(res.data.data.notes || '');
      } else {
        setExistingConfirmation(null);
        setBreakfast(false);
        setLunch(false);
        setDinner(false);
        setNotes('');
      }
    } catch (err) {
      setExistingConfirmation(null);
    }
  }, []);

  useEffect(() => {
    checkExistingConfirmation(confirmationDate);
  }, [confirmationDate, checkExistingConfirmation]);

  const shiftDate = (days) => {
    const minStr = getTomorrowISO();
    const d = new Date(confirmationDate + 'T00:00:00');
    d.setDate(d.getDate() + days);
    const nextStr = d.toISOString().split('T')[0];
    if (nextStr >= minStr) {
      setConfirmationDate(nextStr);
    }
  };

  const handleSubmit = async () => {
    if (!breakfast && !lunch && !dinner) {
      setError('Please select at least one meal to confirm');
      return;
    }

    setLoading(true);
    setError('');
    setSuccessMessage('');

    try {
      const res = await axiosInstance.post('/food-confirmations', {
        confirmation_date: confirmationDate,
        breakfast,
        lunch,
        dinner,
        notes,
      });

      if (res.data?.success) {
        const meals = [];
        if (breakfast) meals.push('Breakfast');
        if (lunch) meals.push('Lunch');
        if (dinner) meals.push('Dinner');
        setSuccessMessage(`✅ Meal confirmation recorded for ${meals.join(', ')}`);
        setExistingConfirmation(res.data.data);
        setTimeout(() => navigation.goBack(), 1400);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to submit confirmation');
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = async () => {
    if (!existingConfirmation) return;
    setLoading(true);
    setError('');
    setSuccessMessage('');

    try {
      const res = await axiosInstance.post('/food-confirmations/cancel', {
        confirmation_date: confirmationDate,
      });
      if (res.data?.success) {
        setSuccessMessage('✅ Meal confirmation cancelled');
        setBreakfast(false);
        setLunch(false);
        setDinner(false);
        setNotes('');
        setExistingConfirmation(null);
        setTimeout(() => navigation.goBack(), 1400);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to cancel confirmation');
    } finally {
      setLoading(false);
    }
  };

  const formattedDate = new Date(confirmationDate + 'T00:00:00').toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  const meals = [
    { key: 'breakfast', label: 'Breakfast', subtitle: 'Morning Meal', icon: '🌅', value: breakfast, toggle: () => setBreakfast(!breakfast) },
    { key: 'lunch', label: 'Lunch', subtitle: 'Afternoon Meal', icon: '☀️', value: lunch, toggle: () => setLunch(!lunch) },
    { key: 'dinner', label: 'Dinner', subtitle: 'Night Meal', icon: '🌙', value: dinner, toggle: () => setDinner(!dinner) },
  ];

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.title}>🍽️ Food Confirmation System</Text>
      <Text style={styles.subtitle}>Confirm your daily meal attendance for tomorrow</Text>

      {error ? (
        <View style={styles.alertDanger}>
          <Text style={styles.alertDangerText}>{error}</Text>
        </View>
      ) : null}

      {successMessage ? (
        <View style={styles.alertSuccess}>
          <Text style={styles.alertSuccessText}>{successMessage}</Text>
        </View>
      ) : null}

      <View style={styles.card}>
        <Text style={styles.label}>Target Confirmation Date</Text>
        <View style={styles.dateRow}>
          <TouchableOpacity
            style={[styles.dateBtn, confirmationDate <= getTomorrowISO() && styles.dateBtnDisabled]}
            onPress={() => shiftDate(-1)}
            disabled={confirmationDate <= getTomorrowISO()}
          >
            <Text style={styles.dateBtnText}>←</Text>
          </TouchableOpacity>
          <View style={styles.dateDisplay}>
            <Text style={styles.dateText}>📅 {formattedDate}</Text>
          </View>
          <TouchableOpacity style={styles.dateBtn} onPress={() => shiftDate(1)}>
            <Text style={styles.dateBtnText}>→</Text>
          </TouchableOpacity>
        </View>

        <Text style={[styles.label, { marginTop: SPACING.md }]}>Select Meals Required</Text>
        {meals.map((m) => (
          <TouchableOpacity
            key={m.key}
            style={[styles.mealToggleCard, m.value && styles.mealToggleActive]}
            onPress={m.toggle}
          >
            <Text style={styles.mealIcon}>{m.icon}</Text>
            <View style={{ flex: 1 }}>
              <Text style={styles.mealLabel}>{m.label}</Text>
              <Text style={styles.mealSub}>{m.subtitle}</Text>
            </View>
            <View style={[styles.checkPill, m.value && styles.checkPillActive]}>
              <Text style={[styles.checkText, m.value && styles.checkTextActive]}>
                {m.value ? '✅ Selected' : '+ Add Meal'}
              </Text>
            </View>
          </TouchableOpacity>
        ))}

        <Text style={[styles.label, { marginTop: SPACING.md }]}>Special Dietary Notes (Optional)</Text>
        <TextInput
          style={styles.notesInput}
          placeholder="E.g. Vegetarian preference, allergies, or special notes..."
          placeholderTextColor={COLORS.textMuted}
          value={notes}
          onChangeText={setNotes}
          multiline
          numberOfLines={3}
        />

        {existingConfirmation ? (
          <View style={styles.infoBox}>
            <Text style={styles.infoText}>
              <Text style={{ fontWeight: '800' }}>Current Confirmed Status: </Text>
              {existingConfirmation.breakfast ? 'Breakfast ' : ''}
              {existingConfirmation.lunch ? 'Lunch ' : ''}
              {existingConfirmation.dinner ? 'Dinner' : ''}
            </Text>
          </View>
        ) : null}

        <TouchableOpacity style={styles.submitBtn} onPress={handleSubmit} disabled={loading}>
          {loading ? (
            <ActivityIndicator color="#FFF" />
          ) : (
            <Text style={styles.submitBtnText}>
              {existingConfirmation ? 'Update Confirmation' : 'Submit Food Confirmation'}
            </Text>
          )}
        </TouchableOpacity>

        {existingConfirmation ? (
          <TouchableOpacity style={styles.cancelBtn} onPress={handleCancel} disabled={loading}>
            <Text style={styles.cancelBtnText}>Cancel Confirmation</Text>
          </TouchableOpacity>
        ) : null}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  content: { padding: SPACING.md, paddingBottom: SPACING.xl },
  title: { fontSize: 22, fontWeight: '800', color: COLORS.textPrimary },
  subtitle: { fontSize: 13, color: COLORS.textMuted, marginTop: 2, marginBottom: SPACING.md },

  alertDanger: {
    backgroundColor: COLORS.dangerBg,
    borderWidth: 1,
    borderColor: COLORS.dangerBorder,
    padding: 12,
    borderRadius: 10,
    marginBottom: SPACING.md,
  },
  alertDangerText: { color: '#991B1B', fontWeight: '600', fontSize: 13 },
  alertSuccess: {
    backgroundColor: COLORS.successBg,
    borderWidth: 1,
    borderColor: COLORS.successBorder,
    padding: 12,
    borderRadius: 10,
    marginBottom: SPACING.md,
  },
  alertSuccessText: { color: '#065F46', fontWeight: '600', fontSize: 13 },

  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    ...SHADOWS.small,
  },
  label: { fontSize: 13, fontWeight: '700', color: COLORS.textPrimary, marginBottom: 8 },
  dateRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  dateBtn: {
    backgroundColor: '#EEF2FF',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 10,
  },
  dateBtnDisabled: { opacity: 0.4 },
  dateBtnText: { fontSize: 16, fontWeight: '800', color: COLORS.primaryDark },
  dateDisplay: {
    flex: 1,
    backgroundColor: COLORS.surfaceMuted,
    padding: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
  },
  dateText: { fontSize: 13, fontWeight: '700', color: COLORS.textPrimary },

  mealToggleCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surfaceMuted,
    marginBottom: 10,
    gap: 12,
  },
  mealToggleActive: {
    borderColor: COLORS.primary,
    backgroundColor: '#EEF2FF',
  },
  mealIcon: { fontSize: 26 },
  mealLabel: { fontSize: 15, fontWeight: '800', color: COLORS.textPrimary },
  mealSub: { fontSize: 12, color: COLORS.textMuted },
  checkPill: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 12,
    backgroundColor: '#E2E8F0',
  },
  checkPillActive: { backgroundColor: COLORS.primary },
  checkText: { fontSize: 12, fontWeight: '700', color: COLORS.textSecondary },
  checkTextActive: { color: '#FFFFFF' },

  notesInput: {
    backgroundColor: COLORS.surfaceMuted,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    padding: 12,
    height: 84,
    textAlignVertical: 'top',
    fontSize: 14,
    color: COLORS.textPrimary,
  },
  infoBox: {
    backgroundColor: COLORS.infoBg,
    borderWidth: 1,
    borderColor: COLORS.infoBorder,
    padding: 10,
    borderRadius: 10,
    marginTop: 12,
  },
  infoText: { fontSize: 13, color: '#1E40AF' },

  submitBtn: {
    backgroundColor: COLORS.primary,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: SPACING.md,
  },
  submitBtnText: { color: '#FFFFFF', fontSize: 15, fontWeight: '700' },
  cancelBtn: {
    backgroundColor: COLORS.dangerBg,
    borderWidth: 1,
    borderColor: COLORS.dangerBorder,
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 10,
  },
  cancelBtnText: { color: COLORS.danger, fontSize: 14, fontWeight: '700' },
});
