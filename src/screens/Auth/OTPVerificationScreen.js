import React, { useState, useEffect } from 'react';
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
import OTPInput from '../../components/common/OTPInput';
import PrimaryButton from '../../components/common/PrimaryButton';
import { authAPI, formatApiError } from '../../services';
import colors from '../../constants/colors';
import typography from '../../constants/typography';
import { spacing } from '../../constants/theme';

export const OTPVerificationScreen = ({ navigation, route }) => {
  const { email = '', nextScreen = 'ResetPassword' } = route?.params || {};
  const [otp, setOtp] = useState('');
  const [error, setError] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [timer, setTimer] = useState(60);

  useEffect(() => {
    if (timer <= 0) return undefined;
    const interval = setInterval(() => {
      setTimer(prev => prev - 1);
    }, 1000);
    return () => clearInterval(interval);
  }, [timer]);

  const handleVerify = async () => {
    if (otp.length !== 6) {
      setError('Please enter the complete 6-digit verification code');
      return;
    }

    setError(null);
    setIsLoading(true);
    try {
      const res = await authAPI.verifyResetOtp({ email, otp });
      const resetToken = res?.data?.reset_token;
      if (!resetToken) {
        setError('Verification failed. Please request a new code.');
        return;
      }
      navigation.navigate(nextScreen, { email, resetToken });
    } catch (err) {
      const msg = formatApiError(err);
      setError(typeof msg === 'string' ? msg : 'Invalid or expired verification code.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleResendOTP = async () => {
    if (timer > 0 || isLoading) return;
    setError(null);
    try {
      await authAPI.forgotPassword({ email });
      setOtp('');
      setTimer(60);
    } catch (err) {
      const msg = formatApiError(err);
      setError(typeof msg === 'string' ? msg : 'Unable to resend verification code.');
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
          <Text style={styles.topBarTitle}>OTP Verification</Text>
          <View style={styles.topBarSpacer} />
        </View>

        <View style={styles.content}>
          <Text style={styles.heading}>Verify Your Email</Text>
          <Text style={styles.subtitle}>
            Enter the 6-digit code sent to {email || 'your registered email'}.
          </Text>

          <OTPInput
            length={6}
            value={otp}
            onChange={text => {
              setOtp(text);
              if (error) setError(null);
            }}
            hasError={Boolean(error)}
          />

          {error && <Text style={styles.errorText}>{error}</Text>}

          <PrimaryButton
            title="Verify OTP"
            onPress={handleVerify}
            loading={isLoading}
            disabled={isLoading || otp.length !== 6}
            style={styles.verifyBtn}
          />

          <View style={styles.resendRow}>
            {timer > 0 ? (
              <Text style={styles.timerText}>Resend code in {timer}s</Text>
            ) : (
              <TouchableOpacity onPress={handleResendOTP} activeOpacity={0.7}>
                <Text style={styles.resendActiveText}>Resend OTP</Text>
              </TouchableOpacity>
            )}
          </View>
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
  heading: { ...typography.headlineMedium, color: colors.textPrimary, marginBottom: spacing.sm },
  subtitle: {
    ...typography.bodyMedium,
    color: colors.textSecondary,
    lineHeight: 22,
    marginBottom: spacing.xl,
  },
  errorText: {
    ...typography.bodySmall,
    color: colors.error,
    marginTop: spacing.md,
    textAlign: 'center',
  },
  verifyBtn: { marginTop: spacing.xl },
  resendRow: { alignItems: 'center', marginTop: spacing.xl },
  timerText: { ...typography.bodyMedium, color: colors.textSecondary },
  resendActiveText: {
    ...typography.labelLarge,
    color: colors.primary,
    fontWeight: '600',
  },
});

export default OTPVerificationScreen;
