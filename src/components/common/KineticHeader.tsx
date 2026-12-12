import React, { ReactNode } from 'react';
import { View, Text, TouchableOpacity, Image, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import { profileAvatars, getFirstName } from '../../constants/appConstants';
import { UserData } from '../../types';

interface KineticHeaderProps {
  userData?: UserData | null;
  fallbackName?: string | null;
  brandTitle?: string;
  onAvatarPress?: () => void;
  onSettingsPress?: () => void;
  rightContent?: ReactNode;
}

export default function KineticHeader({
  userData,
  fallbackName,
  brandTitle = 'GoFit',
  onAvatarPress,
  onSettingsPress,
  rightContent,
}: KineticHeaderProps) {
  const { tokens } = useTheme();
  const c = tokens.colors;
  const initial = getFirstName(userData?.name || fallbackName).charAt(0).toUpperCase();

  return (
    <View
      style={[
        styles.topAppBar,
        {
          backgroundColor: c.bg,
          borderBottomColor: c.borderSubtle,
        },
      ]}
    >
      <View style={styles.brandRow}>
        <TouchableOpacity
          style={[styles.avatarCircle, { backgroundColor: c.surfaceElevated, borderColor: c.border }]}
          activeOpacity={0.75}
          onPress={onAvatarPress}
        >
          {userData?.avatarId && profileAvatars[userData.avatarId] ? (
            <Image source={profileAvatars[userData.avatarId]} style={styles.avatarImage} />
          ) : (
            <Text style={[styles.avatarText, { color: c.textPrimary }]}>{initial}</Text>
          )}
        </TouchableOpacity>
        <Text style={[styles.brandLogo, { color: c.textPrimary }]}>{brandTitle}</Text>
      </View>

      {rightContent ? (
        rightContent
      ) : (
        <TouchableOpacity
          style={styles.settingsBtn}
          activeOpacity={0.7}
          onPress={onSettingsPress || onAvatarPress}
        >
          <Ionicons name="settings-outline" size={20} color={c.textSecondary} />
        </TouchableOpacity>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  topAppBar: {
    height: 54,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
  },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  avatarCircle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
  },
  avatarText: { fontSize: 14, fontWeight: '700' },
  avatarImage: { width: '100%', height: '100%' },
  brandLogo: { fontSize: 19, fontWeight: '700', letterSpacing: -0.4 },
  settingsBtn: { width: 36, height: 36, justifyContent: 'center', alignItems: 'center' },
});
