import React, { useState, useRef } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Dimensions,
  FlatList,
  Animated,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Colors, Spacing, BorderRadius, Shadows } from '../constants/theme';
import { t, LANGUAGES } from '../constants/i18n';
import {
  getHijriDate,
  getHijriDateBangla,
  getGregorianDate,
  getGregorianDateBangla,
  setHijriAdjustment,
} from '../utils/dateHelpers';

const { width } = Dimensions.get('window');

const HIJRI_ADJUSTMENTS = [-2, -1, 0, 1, 2];

export default function OnboardingScreen({ onComplete, updateSetting }) {
  const [currentPage, setCurrentPage] = useState(0);
  const [selectedLang, setSelectedLang] = useState('en');
  const [hijriAdj, setHijriAdj] = useState(0);
  const flatListRef = useRef(null);
  const scrollX = useRef(new Animated.Value(0)).current;

  const lang = selectedLang;

  const handleLanguageSelect = (langKey) => {
    setSelectedLang(langKey);
  };

  const handleHijriAdjust = (delta) => {
    const newAdj = hijriAdj + delta;
    if (newAdj >= -2 && newAdj <= 2) {
      setHijriAdj(newAdj);
      setHijriAdjustment(newAdj); // Live preview
    }
  };

  const handleNext = () => {
    if (currentPage < 2) {
      flatListRef.current?.scrollToIndex({ index: currentPage + 1, animated: true });
      setCurrentPage(currentPage + 1);
    }
  };

  const handleFinish = async () => {
    await updateSetting('language', selectedLang);
    await updateSetting('hijriAdjustment', String(hijriAdj));
    await updateSetting('onboardingComplete', 'true');
    onComplete();
  };

  const pages = [
    // Page 1: Welcome
    {
      key: 'welcome',
      render: () => (
        <View style={styles.page}>
          <View style={styles.welcomeContent}>
            <Text style={styles.bismillah}>﷽</Text>
            <Text style={styles.welcomeTitle}>
              {t('welcomeToBarakah', lang)}
            </Text>
            <Text style={styles.welcomeSubtitle}>
              {t('welcomeSubtitle', lang)}
            </Text>
            <View style={styles.featureList}>
              <FeatureItem icon="mosque" text={t('salah', lang)} lang={lang} />
              <FeatureItem icon="counter" text={t('dhikr', lang)} lang={lang} />
              <FeatureItem icon="book-open-variant" text={t('quran', lang)} lang={lang} />
              <FeatureItem icon="food-off" text={t('roza', lang)} lang={lang} />
              <FeatureItem icon="chart-bar" text={t('stats', lang)} lang={lang} />
            </View>
          </View>
          <TouchableOpacity
            onPress={handleNext}
            style={styles.primaryBtn}
            activeOpacity={0.8}
          >
            <Text style={styles.primaryBtnText}>{t('continueText', lang)}</Text>
            <MaterialCommunityIcons name="arrow-right" size={20} color={Colors.white} />
          </TouchableOpacity>
        </View>
      ),
    },
    // Page 2: Language   
    {
      key: 'language',
      render: () => (
        <View style={styles.page}>
          <View style={styles.pageContent}>
            <MaterialCommunityIcons name="translate" size={48} color={Colors.primary} />
            <Text style={styles.pageTitle}>{t('chooseYourLanguage', lang)}</Text>
            <View style={styles.languageOptions}>
              {Object.values(LANGUAGES).map((l) => (
                <TouchableOpacity
                  key={l.key}
                  onPress={() => handleLanguageSelect(l.key)}
                  style={[
                    styles.languageCard,
                    selectedLang === l.key && styles.languageCardActive,
                  ]}
                  activeOpacity={0.7}
                >
                  <View style={styles.languageCardContent}>
                    <Text style={[
                      styles.languageNative,
                      selectedLang === l.key && styles.languageNativeActive,
                    ]}>
                      {l.nativeLabel}
                    </Text>
                    <Text style={[
                      styles.languageLabel,
                      selectedLang === l.key && styles.languageLabelActive,
                    ]}>
                      {l.label}
                    </Text>
                  </View>
                  {selectedLang === l.key && (
                    <MaterialCommunityIcons name="check-circle" size={24} color={Colors.primary} />
                  )}
                </TouchableOpacity>
              ))}
            </View>
          </View>
          <TouchableOpacity
            onPress={handleNext}
            style={styles.primaryBtn}
            activeOpacity={0.8}
          >
            <Text style={styles.primaryBtnText}>{t('continueText', lang)}</Text>
            <MaterialCommunityIcons name="arrow-right" size={20} color={Colors.white} />
          </TouchableOpacity>
        </View>
      ),
    },
    // Page 3: Hijri date adjustment   
    {
      key: 'hijri',
      render: () => (
        <View style={styles.page}>
          <View style={styles.pageContent}>
            <MaterialCommunityIcons name="calendar-star" size={48} color={Colors.primary} />
            <Text style={styles.pageTitle}>{t('adjustHijriDate', lang)}</Text>
            <Text style={styles.pageDesc}>
              {t('hijriAdjustOnboardDesc', lang)}
            </Text>

            {/* Current Hijri Date Preview */}
            <View style={styles.hijriPreview} key={`hijri-${hijriAdj}`}>
              <Text style={styles.hijriPreviewDate}>
                {lang === 'bn' ? getHijriDateBangla() : getHijriDate()}
              </Text>
              <Text style={styles.hijriPreviewGreg}>
                {lang === 'bn' ? getGregorianDateBangla() : getGregorianDate()}
              </Text>
            </View>

            {/* Adjustment Controls */}
            <View style={styles.hijriAdjRow}>
              <TouchableOpacity
                onPress={() => handleHijriAdjust(-1)}
                style={[styles.hijriAdjButton, hijriAdj <= -2 && styles.hijriAdjButtonDisabled]}
                disabled={hijriAdj <= -2}
                activeOpacity={0.6}
              >
                <MaterialCommunityIcons
                  name="minus"
                  size={24}
                  color={hijriAdj <= -2 ? Colors.divider : Colors.primary}
                />
              </TouchableOpacity>
              <View style={styles.hijriAdjValueContainer}>
                <Text style={styles.hijriAdjValue}>
                  {hijriAdj > 0 ? `+${hijriAdj}` : String(hijriAdj)}
                </Text>
                <Text style={styles.hijriAdjLabel}>{t('days', lang)}</Text>
              </View>
              <TouchableOpacity
                onPress={() => handleHijriAdjust(1)}
                style={[styles.hijriAdjButton, hijriAdj >= 2 && styles.hijriAdjButtonDisabled]}
                disabled={hijriAdj >= 2}
                activeOpacity={0.6}
              >
                <MaterialCommunityIcons
                  name="plus"
                  size={24}
                  color={hijriAdj >= 2 ? Colors.divider : Colors.primary}
                />
              </TouchableOpacity>
            </View>
          </View>
          <TouchableOpacity
            onPress={handleFinish}
            style={styles.primaryBtn}
            activeOpacity={0.8}
          >
            <Text style={styles.primaryBtnText}>{t('getStarted', lang)}</Text>
            <MaterialCommunityIcons name="check" size={20} color={Colors.white} />
          </TouchableOpacity>
        </View>
      ),
    },
  ];

  return (
    <View style={styles.container}>
      <FlatList
        ref={flatListRef}
        data={pages}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        scrollEnabled={false}
        keyExtractor={(item) => item.key}
        renderItem={({ item }) => item.render()}
        onScroll={Animated.event(
          [{ nativeEvent: { contentOffset: { x: scrollX } } }],
          { useNativeDriver: false }
        )}
      />

      {/* Page Indicator Dots */}
      <View style={styles.dotsContainer}>
        {pages.map((_, index) => {
          const inputRange = [(index - 1) * width, index * width, (index + 1) * width];
          const dotWidth = scrollX.interpolate({
            inputRange,
            outputRange: [8, 24, 8],
            extrapolate: 'clamp',
          });
          const dotOpacity = scrollX.interpolate({
            inputRange,
            outputRange: [0.3, 1, 0.3],
            extrapolate: 'clamp',
          });
          return (
            <Animated.View
              key={index}
              style={[
                styles.dot,
                { width: dotWidth, opacity: dotOpacity },
              ]}
            />
          );
        })}
      </View>
    </View>
  );
}

function FeatureItem({ icon, text }) {
  return (
    <View style={styles.featureItem}>
      <View style={styles.featureIconContainer}>
        <MaterialCommunityIcons name={icon} size={20} color={Colors.primary} />
      </View>
      <Text style={styles.featureText}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  page: {
    width,
    flex: 1,
    paddingHorizontal: Spacing.xl,
    paddingTop: 80,
    paddingBottom: 100,
    justifyContent: 'space-between',
  },
  welcomeContent: {
    alignItems: 'center',
    flex: 1,
    justifyContent: 'center',
  },
  bismillah: {
    fontSize: 48,
    color: Colors.primary,
    marginBottom: Spacing.xl,
  },
  welcomeTitle: {
    fontSize: 28,
    fontWeight: '700',
    color: Colors.textPrimary,
    textAlign: 'center',
    letterSpacing: -0.5,
    marginBottom: Spacing.sm,
  },
  welcomeSubtitle: {
    fontSize: 16,
    color: Colors.textSecondary,
    textAlign: 'center',
    marginBottom: Spacing.xxxl,
  },
  featureList: {
    width: '100%',
    gap: Spacing.md,
  },
  featureItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderRadius: BorderRadius.lg,
    padding: Spacing.md,
    ...Shadows.subtle,
  },
  featureIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.primary + '15',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: Spacing.md,
  },
  featureText: {
    fontSize: 16,
    fontWeight: '500',
    color: Colors.textPrimary,
  },
  pageContent: {
    alignItems: 'center',
    flex: 1,
    justifyContent: 'center',
  },
  pageTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: Colors.textPrimary,
    textAlign: 'center',
    marginTop: Spacing.xl,
    marginBottom: Spacing.md,
    letterSpacing: -0.3,
  },
  pageDesc: {
    fontSize: 14,
    color: Colors.textSecondary,
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: Spacing.xl,
    paddingHorizontal: Spacing.lg,
  },
  languageOptions: {
    width: '100%',
    gap: Spacing.md,
    marginTop: Spacing.lg,
  },
  languageCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: Colors.surface,
    borderRadius: BorderRadius.lg,
    padding: Spacing.lg,
    borderWidth: 2,
    borderColor: 'transparent',
    ...Shadows.subtle,
  },
  languageCardActive: {
    borderColor: Colors.primary,
    backgroundColor: Colors.primary + '08',
  },
  languageCardContent: {
    flex: 1,
  },
  languageNative: {
    fontSize: 20,
    fontWeight: '600',
    color: Colors.textPrimary,
    marginBottom: 2,
  },
  languageNativeActive: {
    color: Colors.primary,
  },
  languageLabel: {
    fontSize: 14,
    color: Colors.textMuted,
  },
  languageLabelActive: {
    color: Colors.primary,
  },
  hijriPreview: {
    backgroundColor: Colors.surface,
    borderRadius: BorderRadius.lg,
    padding: Spacing.lg,
    alignItems: 'center',
    marginBottom: Spacing.xl,
    width: '100%',
    ...Shadows.subtle,
  },
  hijriPreviewDate: {
    fontSize: 18,
    fontWeight: '600',
    color: Colors.primary,
    marginBottom: 4,
  },
  hijriPreviewGreg: {
    fontSize: 14,
    color: Colors.textSecondary,
  },
  hijriAdjRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.xl,
  },
  hijriAdjButton: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: Colors.surface,
    borderWidth: 2,
    borderColor: Colors.primary + '30',
    alignItems: 'center',
    justifyContent: 'center',
    ...Shadows.subtle,
  },
  hijriAdjButtonDisabled: {
    borderColor: Colors.divider,
    opacity: 0.5,
  },
  hijriAdjValueContainer: {
    alignItems: 'center',
    minWidth: 60,
  },
  hijriAdjValue: {
    fontSize: 32,
    fontWeight: '700',
    color: Colors.primary,
  },
  hijriAdjLabel: {
    fontSize: 12,
    color: Colors.textMuted,
    marginTop: 2,
  },
  primaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.primary,
    borderRadius: BorderRadius.lg,
    paddingVertical: Spacing.md + 4,
    gap: Spacing.sm,
    ...Shadows.card,
  },
  primaryBtnText: {
    fontSize: 17,
    fontWeight: '700',
    color: Colors.white,
  },
  dotsContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    position: 'absolute',
    bottom: 50,
    left: 0,
    right: 0,
    gap: Spacing.xs,
  },
  dot: {
    height: 8,
    borderRadius: 4,
    backgroundColor: Colors.primary,
  },
});
