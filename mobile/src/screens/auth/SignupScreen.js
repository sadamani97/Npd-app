import React, { useState, useContext } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from 'react-native';
import { AuthContext } from '../../context/AuthContext';
import { COLORS, SPACING } from '../../styles/theme';

export default function SignupScreen({ navigation }) {
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const { register } = useContext(AuthContext);

  const handleSignup = async () => {
    const raw = identifier.trim();
    const isEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(raw);
    const digits = raw.replace(/\D/g, '');
    const isPhone = /^\d{10}$/.test(digits);

    if (!raw || (!isEmail && !isPhone)) {
      setError('Registered Email or 10-digit Phone Number is required');
      return;
    }
    if (!password || password.length < 6) {
      setError('Password must be at least 6 characters');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords must match');
      return;
    }

    setError('');
    setSuccessMsg('');
    setLoading(true);

    const payload = {
      name: '',
      email: isEmail ? raw : '',
      phone: isEmail ? '' : digits,
      password,
    };

    const result = await register(payload);
    setLoading(false);

    if (result.success) {
      setSuccessMsg('Account activated! Redirecting to sign in...');
      setTimeout(() => navigation.navigate('Login'), 1600);
    } else {
      setError(result.error);
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={styles.container}
    >
      <View style={[styles.orb, styles.orbTopLeft]} pointerEvents="none" />
      <View style={[styles.orb, styles.orbBottomRight]} pointerEvents="none" />

      <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
        <View style={styles.card}>
          <View style={styles.header}>
            <View style={styles.badge}>
              <Text style={styles.badgeText}>✨ RESIDENT ACTIVATION</Text>
            </View>
            <Text style={styles.title}>Hostel Management</Text>
            <Text style={styles.subtitle}>Activate Resident Account</Text>
          </View>

          {error ? (
            <View style={styles.alertDanger}>
              <Text style={styles.alertDangerText}>{error}</Text>
            </View>
          ) : null}

          {successMsg ? (
            <View style={styles.alertSuccess}>
              <Text style={styles.alertSuccessText}>{successMsg}</Text>
            </View>
          ) : null}

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Registered Email or Phone Number</Text>
            <TextInput
              style={styles.input}
              placeholder="Enter registered email or 10-digit phone"
              placeholderTextColor="#64748B"
              value={identifier}
              onChangeText={setIdentifier}
              keyboardType="email-address"
              autoCapitalize="none"
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Create Password</Text>
            <TextInput
              style={styles.input}
              placeholder="Create a password (min 6 chars)"
              placeholderTextColor="#64748B"
              value={password}
              onChangeText={setPassword}
              secureTextEntry
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Confirm Password</Text>
            <TextInput
              style={styles.input}
              placeholder="Confirm your password"
              placeholderTextColor="#64748B"
              value={confirmPassword}
              onChangeText={setConfirmPassword}
              secureTextEntry
            />
          </View>

          <TouchableOpacity
            style={[styles.button, loading && styles.buttonDisabled]}
            onPress={handleSignup}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="#FFF" />
            ) : (
              <Text style={styles.buttonText}>Activate Account</Text>
            )}
          </TouchableOpacity>

          <View style={styles.footer}>
            <Text style={styles.footerText}>Already activated? </Text>
            <TouchableOpacity onPress={() => navigation.navigate('Login')}>
              <Text style={styles.footerLink}>Sign In</Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.authBg },
  orb: {
    position: 'absolute',
    borderRadius: 200,
    opacity: 0.35,
  },
  orbTopLeft: {
    width: 280,
    height: 280,
    backgroundColor: '#38BDF8',
    top: -90,
    left: -80,
  },
  orbBottomRight: {
    width: 300,
    height: 300,
    backgroundColor: '#6366F1',
    bottom: -110,
    right: -80,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: SPACING.lg,
  },
  card: {
    backgroundColor: COLORS.authCardBg,
    borderWidth: 1,
    borderColor: COLORS.authCardBorder,
    borderRadius: 22,
    padding: SPACING.lg,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 18 },
    shadowOpacity: 0.45,
    shadowRadius: 24,
    elevation: 10,
  },
  header: { alignItems: 'center', marginBottom: SPACING.lg },
  badge: {
    backgroundColor: 'rgba(56, 189, 248, 0.18)',
    borderWidth: 1,
    borderColor: 'rgba(56, 189, 248, 0.4)',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 20,
    marginBottom: 12,
  },
  badgeText: { color: '#7DD3FC', fontSize: 11, fontWeight: '700', letterSpacing: 0.8 },
  title: { fontSize: 26, fontWeight: '800', color: '#F8FAFC', textAlign: 'center' },
  subtitle: { fontSize: 14, color: '#94A3B8', marginTop: 4, textAlign: 'center' },
  alertDanger: {
    backgroundColor: 'rgba(239, 68, 68, 0.16)',
    borderWidth: 1,
    borderColor: 'rgba(248, 113, 113, 0.45)',
    borderRadius: 10,
    padding: 12,
    marginBottom: SPACING.md,
  },
  alertDangerText: { color: '#FCA5A5', fontSize: 13, textAlign: 'center', fontWeight: '600' },
  alertSuccess: {
    backgroundColor: 'rgba(16, 185, 129, 0.16)',
    borderWidth: 1,
    borderColor: 'rgba(52, 211, 153, 0.45)',
    borderRadius: 10,
    padding: 12,
    marginBottom: SPACING.md,
  },
  alertSuccessText: { color: '#6EE7B7', fontSize: 13, textAlign: 'center', fontWeight: '600' },
  inputGroup: { marginBottom: SPACING.md },
  label: { fontSize: 13, fontWeight: '600', color: '#CBD5E1', marginBottom: 6 },
  input: {
    backgroundColor: 'rgba(15, 23, 42, 0.9)',
    borderRadius: 10,
    paddingHorizontal: SPACING.md,
    paddingVertical: 13,
    fontSize: 15,
    color: '#F8FAFC',
    borderWidth: 1,
    borderColor: 'rgba(148, 163, 184, 0.28)',
  },
  button: {
    backgroundColor: COLORS.primary,
    paddingVertical: 15,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: SPACING.sm,
  },
  buttonDisabled: { opacity: 0.7 },
  buttonText: { color: '#FFFFFF', fontSize: 16, fontWeight: '700' },
  footer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: SPACING.lg,
  },
  footerText: { color: '#94A3B8', fontSize: 13 },
  footerLink: { color: '#38BDF8', fontSize: 13, fontWeight: '700' },
});
