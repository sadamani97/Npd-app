import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import axiosInstance from '../../api/axiosConfig';
import { COLORS, SPACING, SHADOWS } from '../../styles/theme';

const CATEGORIES = [
  { key: 'MAINTENANCE', label: '🔧 Maintenance' },
  { key: 'CLEANLINESS', label: '🧹 Cleanliness' },
  { key: 'FOOD', label: '🍽️ Food' },
  { key: 'NOISE', label: '🔊 Noise' },
  { key: 'OTHER', label: '📝 Other' },
];

const getCategoryIcon = (cat) => {
  const icons = {
    MAINTENANCE: '🔧',
    CLEANLINESS: '🧹',
    FOOD: '🍽️',
    NOISE: '🔊',
    OTHER: '📝',
  };
  return icons[String(cat || '').toUpperCase()] || '📝';
};

export default function ComplaintsScreen() {
  const [view, setView] = useState('list'); // 'list' | 'form'
  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('OTHER');
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  const fetchComplaints = useCallback(async () => {
    try {
      setError('');
      const res = await axiosInstance.get('/complaints');
      if (res.data?.success) {
        setComplaints(Array.isArray(res.data.data) ? res.data.data : []);
      }
    } catch (e) {
      setError('Failed to load complaints.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchComplaints();
  }, [fetchComplaints]);

  const handleSubmit = async () => {
    if (!title.trim() || !description.trim()) {
      setError('Please fill in both title and description');
      return;
    }
    setError('');
    setSuccessMessage('');
    setSubmitting(true);

    try {
      const res = await axiosInstance.post('/complaints', {
        title: title.trim(),
        description: description.trim(),
        category,
      });
      if (res.data?.success) {
        setSuccessMessage('✅ Complaint registered successfully!');
        setTitle('');
        setDescription('');
        setCategory('OTHER');
        fetchComplaints();
        setTimeout(() => {
          setView('list');
          setSuccessMessage('');
        }, 1500);
      }
    } catch (e) {
      setError(e.response?.data?.message || 'Failed to submit complaint');
    } finally {
      setSubmitting(false);
    }
  };

  const getStatusStyle = (status) => {
    const s = String(status || '').toUpperCase();
    if (s === 'RESOLVED') return { bg: '#DCFCE7', text: '#166534' };
    if (s === 'IN_PROGRESS') return { bg: '#FEF3C7', text: '#92400E' };
    return { bg: '#FEE2E2', text: '#991B1B' };
  };

  if (loading && view === 'list') {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={COLORS.primary} />
        <Text style={styles.loadingText}>Loading complaints...</Text>
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={
        view === 'list' ? (
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              fetchComplaints();
            }}
            colors={[COLORS.primary]}
          />
        ) : undefined
      }
    >
      {view === 'list' ? (
        <>
          <View style={styles.headerRow}>
            <Text style={styles.headerTitle}>📝 My Complaints</Text>
            <TouchableOpacity style={styles.newBtn} onPress={() => setView('form')}>
              <Text style={styles.newBtnText}>+ New Complaint</Text>
            </TouchableOpacity>
          </View>

          {error ? <Text style={styles.errorText}>{error}</Text> : null}

          {complaints.length > 0 ? (
            complaints.map((c) => {
              const st = getStatusStyle(c.status);
              return (
                <View key={c.id} style={styles.complaintCard}>
                  <View style={styles.cardTop}>
                    <View style={styles.titleWrap}>
                      <Text style={styles.catIcon}>{getCategoryIcon(c.category)}</Text>
                      <Text style={styles.cardTitle}>{c.title}</Text>
                    </View>
                    <View style={[styles.statusBadge, { backgroundColor: st.bg }]}>
                      <Text style={[styles.statusText, { color: st.text }]}>
                        {c.status || 'OPEN'}
                      </Text>
                    </View>
                  </View>

                  <Text style={styles.cardDesc}>{c.description}</Text>

                  <View style={styles.metaRow}>
                    <Text style={styles.metaText}>
                      <Text style={{ fontWeight: '700' }}>Category: </Text>
                      {c.category}
                    </Text>
                    <Text style={styles.metaText}>
                      <Text style={{ fontWeight: '700' }}>Date: </Text>
                      {new Date(c.createdAt).toLocaleDateString()}
                    </Text>
                  </View>
                </View>
              );
            })
          ) : (
            <View style={styles.emptyCard}>
              <Text style={styles.emptyText}>No complaints yet</Text>
              <TouchableOpacity style={styles.newBtn} onPress={() => setView('form')}>
                <Text style={styles.newBtnText}>Create Your First Complaint</Text>
              </TouchableOpacity>
            </View>
          )}
        </>
      ) : (
        <>
          <View style={styles.headerRow}>
            <Text style={styles.headerTitle}>📝 New Complaint</Text>
            <TouchableOpacity style={styles.backBtn} onPress={() => setView('list')}>
              <Text style={styles.backBtnText}>← Back to List</Text>
            </TouchableOpacity>
          </View>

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

          <View style={styles.formCard}>
            <Text style={styles.label}>Complaint Title</Text>
            <TextInput
              style={styles.input}
              placeholder="Brief title of your complaint..."
              placeholderTextColor={COLORS.textMuted}
              value={title}
              onChangeText={setTitle}
              maxLength={100}
            />
            <Text style={styles.counter}>{title.length}/100</Text>

            <Text style={styles.label}>Category</Text>
            <View style={styles.catGrid}>
              {CATEGORIES.map((cat) => (
                <TouchableOpacity
                  key={cat.key}
                  style={[styles.catChip, category === cat.key && styles.catChipActive]}
                  onPress={() => setCategory(cat.key)}
                >
                  <Text style={[styles.catText, category === cat.key && styles.catTextActive]}>
                    {cat.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <Text style={styles.label}>Description</Text>
            <TextInput
              style={[styles.input, styles.textArea]}
              placeholder="Describe the issue in detail..."
              placeholderTextColor={COLORS.textMuted}
              value={description}
              onChangeText={setDescription}
              multiline
              numberOfLines={4}
            />

            <TouchableOpacity
              style={styles.submitBtn}
              onPress={handleSubmit}
              disabled={submitting}
            >
              {submitting ? (
                <ActivityIndicator color="#FFF" />
              ) : (
                <Text style={styles.submitBtnText}>Submit Complaint</Text>
              )}
            </TouchableOpacity>
          </View>
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  content: { padding: SPACING.md, paddingBottom: SPACING.xl },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: COLORS.background },
  loadingText: { marginTop: 10, color: COLORS.textMuted },

  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.md,
  },
  headerTitle: { fontSize: 22, fontWeight: '800', color: COLORS.textPrimary },
  newBtn: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 10,
  },
  newBtnText: { color: '#FFFFFF', fontWeight: '700', fontSize: 13 },
  backBtn: {
    backgroundColor: '#E2E8F0',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
  },
  backBtnText: { color: COLORS.textPrimary, fontWeight: '700', fontSize: 13 },

  errorText: { color: COLORS.danger, marginBottom: SPACING.sm },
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

  complaintCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    padding: SPACING.md,
    marginBottom: SPACING.sm,
    borderWidth: 1,
    borderColor: COLORS.border,
    ...SHADOWS.small,
  },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  titleWrap: { flexDirection: 'row', alignItems: 'center', flex: 1, gap: 6 },
  catIcon: { fontSize: 18 },
  cardTitle: { fontSize: 15, fontWeight: '800', color: COLORS.textPrimary, flex: 1 },
  statusBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 },
  statusText: { fontSize: 11, fontWeight: '700' },
  cardDesc: { fontSize: 13, color: COLORS.textSecondary, marginTop: 8, lineHeight: 19 },
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 10,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  metaText: { fontSize: 12, color: COLORS.textMuted },

  emptyCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    padding: SPACING.xl,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  emptyText: { fontSize: 15, color: COLORS.textMuted, marginBottom: 14 },

  formCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    ...SHADOWS.small,
  },
  label: { fontSize: 13, fontWeight: '700', color: COLORS.textPrimary, marginTop: 10, marginBottom: 6 },
  input: {
    backgroundColor: COLORS.surfaceMuted,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 11,
    fontSize: 14,
    color: COLORS.textPrimary,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  counter: { fontSize: 11, color: COLORS.textMuted, textAlign: 'right', marginTop: 4 },
  catGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  catChip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: '#F1F5F9',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  catChipActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  catText: { fontSize: 12, fontWeight: '600', color: COLORS.textSecondary },
  catTextActive: { color: '#FFFFFF' },
  textArea: { height: 100, textAlignVertical: 'top' },
  submitBtn: {
    backgroundColor: COLORS.primary,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: SPACING.lg,
  },
  submitBtnText: { color: '#FFFFFF', fontWeight: '700', fontSize: 15 },
});
