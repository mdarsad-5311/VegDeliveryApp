import React from 'react';
import renderer, { act } from 'react-test-renderer';
import ForgotPasswordScreen from '../src/screens/Auth/ForgotPasswordScreen';
import OTPVerificationScreen from '../src/screens/Auth/OTPVerificationScreen';
import ResetPasswordScreen from '../src/screens/Auth/ResetPasswordScreen';
import apiClient, { authAPI } from '../src/services/api';

describe('Phase E3: Forgot Password & OTP Integration', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('authAPI calls exact password recovery endpoints', async () => {
    const postSpy = jest.spyOn(apiClient, 'post').mockResolvedValue({ data: { detail: 'ok' } });

    await authAPI.forgotPassword({ email: 'user@example.com' });
    expect(postSpy).toHaveBeenCalledWith('/auth/forgot-password/', { email: 'user@example.com' });

    await authAPI.verifyResetOtp({ email: 'user@example.com', otp: '123456' });
    expect(postSpy).toHaveBeenCalledWith('/auth/verify-reset-otp/', {
      email: 'user@example.com',
      otp: '123456',
    });

    await authAPI.resetPassword({
      email: 'user@example.com',
      reset_token: 'tok_abc',
      new_password: 'NewPassword123!',
    });
    expect(postSpy).toHaveBeenCalledWith('/auth/reset-password/', {
      email: 'user@example.com',
      reset_token: 'tok_abc',
      new_password: 'NewPassword123!',
    });
  });

  it('ForgotPasswordScreen validates email and navigates on success', async () => {
    const navigation = { navigate: jest.fn(), goBack: jest.fn() };
    const spy = jest.spyOn(authAPI, 'forgotPassword').mockResolvedValue({ data: { detail: 'sent' } });

    let tree;
    await act(async () => {
      tree = renderer.create(<ForgotPasswordScreen navigation={navigation} />);
    });

    const btn = tree.root.findByProps({ title: 'Send Verification Code' });
    await act(async () => {
      btn.props.onPress();
    });
    expect(spy).not.toHaveBeenCalled();

    const input = tree.root.findByProps({ placeholder: 'you@example.com' });
    await act(async () => {
      input.props.onChangeText('Customer@Example.com');
    });
    await act(async () => {
      tree.root.findByProps({ title: 'Send Verification Code' }).props.onPress();
    });

    expect(spy).toHaveBeenCalledWith({ email: 'customer@example.com' });
    expect(navigation.navigate).toHaveBeenCalledWith('OTPVerification', {
      email: 'customer@example.com',
      nextScreen: 'ResetPassword',
    });
  });

  it('OTPVerificationScreen verifies OTP and navigates with resetToken', async () => {
    const navigation = { navigate: jest.fn(), goBack: jest.fn() };
    const route = { params: { email: 'customer@example.com', nextScreen: 'ResetPassword' } };
    const spy = jest
      .spyOn(authAPI, 'verifyResetOtp')
      .mockResolvedValue({ data: { reset_token: 'rtok_xyz' } });

    let tree;
    await act(async () => {
      tree = renderer.create(<OTPVerificationScreen navigation={navigation} route={route} />);
    });

    const otpInput = tree.root.findByProps({ length: 6 });
    await act(async () => {
      otpInput.props.onChange('482910');
    });
    await act(async () => {
      tree.root.findByProps({ title: 'Verify OTP' }).props.onPress();
    });

    expect(spy).toHaveBeenCalledWith({ email: 'customer@example.com', otp: '482910' });
    expect(navigation.navigate).toHaveBeenCalledWith('ResetPassword', {
      email: 'customer@example.com',
      resetToken: 'rtok_xyz',
    });
  });

  it('ResetPasswordScreen validates mismatch/weak password and resets via API', async () => {
    const navigation = { navigate: jest.fn(), goBack: jest.fn() };
    const route = { params: { email: 'customer@example.com', resetToken: 'rtok_xyz' } };
    const spy = jest.spyOn(authAPI, 'resetPassword').mockResolvedValue({ data: { detail: 'ok' } });

    let tree;
    await act(async () => {
      tree = renderer.create(<ResetPasswordScreen navigation={navigation} route={route} />);
    });

    const newInput = tree.root.findByProps({ label: 'New Password' });
    const confirmInput = tree.root.findByProps({ label: 'Confirm Password' });

    await act(async () => {
      newInput.props.onChangeText('123');
      confirmInput.props.onChangeText('123');
    });
    await act(async () => {
      tree.root.findByProps({ title: 'Reset Password' }).props.onPress();
    });
    expect(spy).not.toHaveBeenCalled();

    await act(async () => {
      newInput.props.onChangeText('StrongPass123!');
      confirmInput.props.onChangeText('StrongPass123!');
    });
    await act(async () => {
      tree.root.findByProps({ title: 'Reset Password' }).props.onPress();
    });

    expect(spy).toHaveBeenCalledWith({
      email: 'customer@example.com',
      reset_token: 'rtok_xyz',
      new_password: 'StrongPass123!',
    });

    await act(async () => {
      tree.root.findByProps({ title: 'Back to Login' }).props.onPress();
    });
    expect(navigation.navigate).toHaveBeenCalledWith('Login');
  });
});
