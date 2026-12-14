import React, { useContext, useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  TextInput,
  Alert,
} from 'react-native';
import { AuthContext } from '../../context/AuthContext';
import axiosInstance from '../../api/axiosConfig';
import { COLORS, SPACING, SHADOWS } from '../../styles/theme';

export default function ProfileScreen({ navigation }) {
  const { user, logout } = useContext(AuthContext);
  const [profile, setProfile] = useState(null);
  const [formData, setFormData] = useState({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [error, setError] = useState('');

  const fetchProfile = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const res = await axiosInstance.get('/auth/me');
      if (res.data?.success && res.data.data) {
        setProfile(res.data.data);
        setFormData(res.data.data);
      } else if (user?.id) {
        const fallback = await axiosInstance.get(`/users/${user.id}`);
        if (fallback.data?.success) {
          setProfile(fallback.data.data);
          setFormData(fallback.data.data);
        }
      }
    } catch (e) {
      setError(e?.response?.data?.message || 'Failed to load profile');
    } finally {
      setLoading(false);
    }
  }, [user?.id]);

  useEffect(() => {
    fetchProfile();
  }, [fetchProfile]);

  const handleSave = async () => {
    if (!profile?.id) return;
    setSaving(true);
    setError('');
    try {
      const res = await axiosInstance.put(`/users/${profile.id}`, {
        name: formData.name,
        email: formData.email,
        emergency_name: formData.emergency_name,
        emergency_phone: formData.emergency_phone,
      });
      if (res.data?.success) {
        const updated = res.data.data || formData;
        setProfile(updated);
        setFormData(updated);
        setIsEditing(false);
        Alert.alert('Success', 'Profile updated successfully!');
      } else {
        setError(res.data?.message || 'Failed to update profile');
      }
    } catch (e) {
      setError(e?.response?.data?.message || 'Failed to update profile');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={COLORS.primary} />
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.profileHeader}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>
            {(profile?.name || user?.name || 'R').charAt(0).toUpperCase()}
          </Text>
        </View>
        <Text style={styles.headerTitle}>👤 My Profile</Text>
        <Text style={styles.subtitle}>Manage your account information</Text>
      </View>

      {error ? (
        <View style={styles.alertDanger}>
          <Text style={styles.alertDangerText}>{error}</Text>
        </View>
      ) : null}

      {/* Personal Information */}
      <View style={styles.card}>
        <View style={styles.sectionHeaderRow}>
          <Text style={styles.sectionTitle}>Personal Information</Text>
          {!isEditing ? (
            <TouchableOpacity style={styles.editBtn} onPress={() => setIsEditing(true)}>
              <Text style={styles.editBtnText}>✏️ Edit</Text>
            </TouchableOpacity>
          ) : null}
        </View>

        <Text style={styles.label}>Name</Text>
        <TextInput
          style={[styles.input, !isEditing && styles.inputDisabled]}
          value={formData.name || ''}
          onChangeText={(v) => setFormData((prev) => ({ ...prev, name: v }))}
          editable={isEditing}
        />

        <Text style={styles.label}>Phone Number</Text>
        <TextInput
          style={[styles.input, styles.inputDisabled]}
          value={formData.phone || ''}
          editable={false}
        />
        <Text style={styles.hint}>Cannot be changed</Text>

        <Text style={styles.label}>Email</Text>
        <TextInput
          style={[styles.input, !isEditing && styles.inputDisabled]}
          value={formData.email || ''}
          onChangeText={(v) => setFormData((prev) => ({ ...prev, email: v }))}
          editable={isEditing}
          keyboardType="email-address"
          autoCapitalize="none"
        />
      </View>

      {/* Hostel Details */}
      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Hostel Details</Text>
        <View style={styles.rowTwo}>
          <View style={{ flex: 1 }}>
            <Text style={styles.label}>Block Number</Text>
            <TextInput
              style={[styles.input, styles.inputDisabled]}
              value={String(formData.block_number || 'N/A')}
              editable={false}
            />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.label}>Room Number</Text>
            <TextInput
              style={[styles.input, styles.inputDisabled]}
              value={String(formData.room_number || 'N/A')}
              editable={false}
            />
          </View>
        </View>

        <Text style={styles.label}>Room Type / Sharing</Text>
        <TextInput
          style={[styles.input, styles.inputDisabled]}
          value={String(formData.room_type || formData.sharing_type || 'N/A')}
          editable={false}
        />
      </View>

      {/* Emergency Contacts */}
      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Emergency Contacts</Text>
        <Text style={styles.label}>Emergency Contact Name</Text>
        <TextInput
          style={[styles.input, !isEditing && styles.inputDisabled]}
          value={formData.emergency_name || ''}
          onChangeText={(v) => setFormData((prev) => ({ ...prev, emergency_name: v }))}
          editable={isEditing}
          placeholder="Not provided"
          placeholderTextColor={COLORS.textMuted}
        />

        <Text style={styles.label}>Emergency Contact Phone</Text>
        <TextInput
          style={[styles.input, !isEditing && styles.inputDisabled]}
          value={formData.emergency_phone || ''}
          onChangeText={(v) => setFormData((prev) => ({ ...prev, emergency_phone: v }))}
          editable={isEditing}
          keyboardType="phone-pad"
          placeholder="Not provided"
          placeholderTextColor={COLORS.textMuted}
        />
      </View>

      {isEditing ? (
        <View style={styles.editActions}>
          <TouchableOpacity
            style={styles.cancelBtn}
            onPress={() => {
              setFormData(profile);
              setIsEditing(false);
            }}
          >
            <Text style={styles.cancelBtnText}>Cancel</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.saveBtn} onPress={handleSave} disabled={saving}>
            {saving ? (
              <ActivityIndicator color="#FFF" />
            ) : (
              <Text style={styles.saveBtnText}>Save Changes</Text>
            )}
          </TouchableOpacity>
        </View>
      ) : null}

      <TouchableOpacity
        style={styles.complaintsQuickBtn}
        onPress={() => navigation.navigate('Complaints')}
      >
        <Text style={styles.complaintsQuickText}>📝 View & Raise My Complaints</Text>
      </TouchableOpacity>

      <TouchableOpacity style={styles.logoutBtn} onPress={logout}>
        <Text style={styles.logoutText}>Sign Out</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  content: { padding: SPACING.md, paddingBottom: SPACING.xl },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: COLORS.background },

  profileHeader: { alignItems: 'center', marginVertical: SPACING.md },
  avatar: {
    width: 76,
    height: 76,
    borderRadius: 38,
    backgroundColor: COLORS.primary,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 10,
    ...SHADOWS.medium,
  },
  avatarText: { color: '#FFFFFF', fontSize: 30, fontWeight: '800' },
  headerTitle: { fontSize: 22, fontWeight: '800', color: COLORS.textPrimary },
  subtitle: { fontSize: 13, color: COLORS.textMuted, marginTop: 2 },

  alertDanger: {
    backgroundColor: COLORS.dangerBg,
    borderWidth: 1,
    borderColor: COLORS.dangerBorder,
    padding: 12,
    borderRadius: 10,
    marginBottom: SPACING.md,
  },
  alertDangerText: { color: '#991B1B', fontWeight: '600', fontSize: 13 },

  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    padding: SPACING.md,
    marginBottom: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    ...SHADOWS.small,
  },
  sectionHeaderRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  sectionTitle: { fontSize: 16, fontWeight: '800', color: COLORS.primaryDark, marginBottom: 4 },
  editBtn: {
    backgroundColor: '#EEF2FF',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  editBtnText: { color: COLORS.primaryDark, fontWeight: '700', fontSize: 12 },

  label: { fontSize: 12, fontWeight: '700', color: COLORS.textSecondary, marginTop: 10, marginBottom: 4 },
  input: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: COLORS.textPrimary,
  },
  inputDisabled: {
    backgroundColor: '#F1F5F9',
    color: COLORS.textSecondary,
  },
  hint: { fontSize: 11, color: COLORS.textMuted, marginTop: 2 },
  rowTwo: { flexDirection: 'row', gap: 10 },

  editActions: { flexDirection: 'row', gap: 10, marginBottom: SPACING.md },
  cancelBtn: {
    flex: 1,
    backgroundColor: '#E2E8F0',
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
  },
  cancelBtnText: { color: COLORS.textPrimary, fontWeight: '700', fontSize: 15 },
  saveBtn: {
    flex: 1,
    backgroundColor: COLORS.primary,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
  },
  saveBtnText: { color: '#FFFFFF', fontWeight: '700', fontSize: 15 },

  complaintsQuickBtn: {
    backgroundColor: '#EEF2FF',
    borderWidth: 1,
    borderColor: '#C7D2FE',
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
    marginBottom: SPACING.sm,
  },
  complaintsQuickText: { color: COLORS.primaryDark, fontWeight: '700', fontSize: 14 },

  logoutBtn: {
    backgroundColor: COLORS.dangerBg,
    borderWidth: 1,
    borderColor: COLORS.dangerBorder,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
  },
  logoutText: { color: COLORS.danger, fontWeight: '800', fontSize: 15 },
});
