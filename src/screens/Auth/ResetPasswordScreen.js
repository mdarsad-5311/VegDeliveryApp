import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  StatusBar,
  KeyboardAvoidingView,
  Platform,
  Modal,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import PasswordInput from '../../components/common/PasswordInput';
import PrimaryButton from '../../components/common/PrimaryButton';
import { authAPI, formatApiError } from '../../services';
import colors from '../../constants/colors';
import typography from '../../constants/typography';
import { spacing, borderRadius } from '../../constants/theme';

export const ResetPasswordScreen = ({ navigation, route }) => {
  const { email = '', resetToken = '' } = route?.params || {};
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [errors, setErrors] = useState({});
  const [apiError, setApiError] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [showSuccessModal, setShowSuccessModal] = useState(false);

  const validate = () => {
    const newErrors = {};
    if (!newPassword) {
      newErrors.newPassword = 'New password is required';
    } else if (newPassword.length < 8) {
      newErrors.newPassword = 'Password must be at least 8 characters';
    }

    if (!confirmPassword) {
      newErrors.confirmPassword = 'Confirm your new password';
    } else if (confirmPassword !== newPassword) {
      newErrors.confirmPassword = 'Passwords do not match';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleResetPassword = async () => {
    if (!validate()) return;
    setApiError(null);
    setIsLoading(true);
    try {
      await authAPI.resetPassword({
        email,
        reset_token: resetToken,
        new_password: newPassword,
      });
      setShowSuccessModal(true);
    } catch (err) {
      const msg = formatApiError(err);
      setApiError(typeof msg === 'string' ? msg : 'Unable to reset password. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSuccessDone = () => {
    setShowSuccessModal(false);
    navigation.navigate('Login');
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
          <Text style={styles.topBarTitle}>Reset Password</Text>
          <View style={styles.topBarSpacer} />
        </View>

        <View style={styles.content}>
          <Text style={styles.heading}>Create New Password</Text>
          <Text style={styles.subtitle}>
            Enter a strong new password for your FreshVeg account.
          </Text>

          <PasswordInput
            label="New Password"
            placeholder="Minimum 8 characters"
            value={newPassword}
            onChangeText={text => {
              setNewPassword(text);
              if (errors.newPassword) setErrors(prev => ({ ...prev, newPassword: null }));
            }}
            error={errors.newPassword}
          />

          <PasswordInput
            label="Confirm Password"
            placeholder="Re-enter new password"
            value={confirmPassword}
            onChangeText={text => {
              setConfirmPassword(text);
              if (errors.confirmPassword) {
                setErrors(prev => ({ ...prev, confirmPassword: null }));
              }
            }}
            error={errors.confirmPassword}
          />

          {apiError && <Text style={styles.apiErrorText}>{apiError}</Text>}

          <PrimaryButton
            title="Reset Password"
            onPress={handleResetPassword}
            loading={isLoading}
            disabled={isLoading}
            style={styles.submitBtn}
          />
        </View>
      </KeyboardAvoidingView>

      <Modal visible={showSuccessModal} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Password Reset Successful</Text>
            <Text style={styles.modalMessage}>
              Your password has been updated. Please log in with your new password.
            </Text>
            <PrimaryButton title="Back to Login" onPress={handleSuccessDone} />
          </View>
        </View>
      </Modal>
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
  apiErrorText: {
    ...typography.bodySmall,
    color: colors.error,
    marginBottom: spacing.md,
  },
  submitBtn: { marginTop: spacing.md },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'center',
    padding: spacing.xl,
  },
  modalCard: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.lg,
    padding: spacing.xl,
  },
  modalTitle: {
    ...typography.titleLarge,
    color: colors.textPrimary,
    marginBottom: spacing.sm,
  },
  modalMessage: {
    ...typography.bodyMedium,
    color: colors.textSecondary,
    marginBottom: spacing.lg,
  },
});

export default ResetPasswordScreen;
