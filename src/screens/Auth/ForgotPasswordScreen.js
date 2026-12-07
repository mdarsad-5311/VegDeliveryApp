import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  StatusBar,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import CustomTextInput from '../../components/common/CustomTextInput';
import PrimaryButton from '../../components/common/PrimaryButton';
import { authAPI, formatApiError } from '../../services';
import colors from '../../constants/colors';
import typography from '../../constants/typography';
import { spacing } from '../../constants/theme';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const ForgotPasswordScreen = ({ navigation }) => {
  const [email, setEmail] = useState('');
  const [error, setError] = useState(null);
  const [isLoading, setIsLoading] = useState(false);

  const handleContinue = async () => {
    const trimmed = email.trim().toLowerCase();
    if (!trimmed) {
      setError('Email address is required');
      return;
    }
    if (!EMAIL_REGEX.test(trimmed)) {
      setError('Please enter a valid email address');
      return;
    }

    setError(null);
    setIsLoading(true);
    try {
      await authAPI.forgotPassword({ email: trimmed });
      navigation.navigate('OTPVerification', {
        email: trimmed,
        nextScreen: 'ResetPassword',
      });
    } catch (err) {
      const msg = formatApiError(err);
      setError(typeof msg === 'string' ? msg : 'Unable to send reset code. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar
        barStyle="dark-content"
        backgroundColor={colors.surface}
        translucent={false}
      />
      <KeyboardAvoidingView
        style={styles.container}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={styles.topBar}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => navigation.goBack()}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
            <Text style={styles.backArrow}>←</Text>
          </TouchableOpacity>
          <Text style={styles.topBarTitle}>Forgot Password</Text>
          <View style={styles.topBarSpacer} />
        </View>

        <View style={styles.content}>
          <View style={styles.iconWrapper}>
            <Text style={styles.lockIcon}>🔐</Text>
          </View>

          <Text style={styles.heading}>Forgot Password?</Text>
          <Text style={styles.subtitle}>
            Enter your registered email address to receive a 6-digit verification code.
          </Text>

          <CustomTextInput
            label="Email Address"
            placeholder="you@example.com"
            value={email}
            onChangeText={text => {
              setEmail(text);
              if (error) setError(null);
            }}
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            error={error}
          />

          <PrimaryButton
            title="Send Verification Code"
            onPress={handleContinue}
            loading={isLoading}
            disabled={isLoading}
            style={styles.continueBtn}
          />

          <TouchableOpacity
            style={styles.backToLoginBtn}
            onPress={() => navigation.navigate('Login')}
            activeOpacity={0.7}>
            <Text style={styles.backToLoginText}>Back to Login</Text>
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.surface },
  container: { flex: 1 },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  backButton: { padding: spacing.xs },
  backArrow: { fontSize: 22, color: colors.textPrimary, fontWeight: '600' },
  topBarTitle: { ...typography.titleLarge, color: colors.textPrimary },
  topBarSpacer: { width: 32 },
  content: { flex: 1, padding: spacing.xl, paddingTop: spacing.xxl },
  iconWrapper: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: colors.surfaceMuted,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: spacing.lg,
  },
  lockIcon: { fontSize: 28 },
  heading: { ...typography.headlineMedium, color: colors.textPrimary, marginBottom: spacing.sm },
  subtitle: {
    ...typography.bodyMedium,
    color: colors.textSecondary,
    lineHeight: 22,
    marginBottom: spacing.xl,
  },
  continueBtn: { marginTop: spacing.md },
  backToLoginBtn: { alignItems: 'center', marginTop: spacing.xl },
  backToLoginText: {
    ...typography.labelLarge,
    color: colors.primary,
    fontWeight: '600',
  },
});

export default ForgotPasswordScreen;
