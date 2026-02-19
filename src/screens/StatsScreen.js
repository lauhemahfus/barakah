import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import SegmentedControl from '../components/SegmentedControl';
import Card from '../components/Card';
import ProgressBar from '../components/ProgressBar';
import StatCard from '../components/StatCard';
import EmptyState from '../components/EmptyState';
import WeeklyHeatmap from '../components/WeeklyHeatmap';
import { Colors, Spacing, BorderRadius } from '../constants/theme';
import {
  getSalahStats,
  getRozaStats,
  getQuranStats,
  getDhikrStats,
  getWeeklyHeatmapData,
} from '../db/queries';
import {
  getToday,
  getStartOfWeek,
  getStartOfMonth,
  getStartOfYear,
  subtractDays,
} from '../utils/dateHelpers';
import dayjs from 'dayjs';

const PERIODS = ['Daily', 'Weekly', 'Monthly', 'Yearly'];

export default function StatsScreen() {
  const [period, setPeriod] = useState(0);
  const [salahStats, setSalahStats] = useState(null);
  const [rozaStats, setRozaStats] = useState(null);
  const [quranStats, setQuranStats] = useState(null);
  const [dhikrStats, setDhikrStats] = useState([]);
  const [heatmapData, setHeatmapData] = useState({ salah: [], dhikr: [] });
  const [loading, setLoading] = useState(true);

  const getDateRange = useCallback(() => {
    const today = getToday();
    switch (period) {
      case 0: return { start: today, end: today };
      case 1: return { start: getStartOfWeek(), end: today };
      case 2: return { start: getStartOfMonth(), end: today };
      case 3: return { start: getStartOfYear(), end: today };
      default: return { start: today, end: today };
    }
  }, [period]);

  const loadStats = useCallback(async () => {
    setLoading(true);
    try {
      const { start, end } = getDateRange();

      const [salah, roza, quran, dhikr] = await Promise.all([
        getSalahStats(start, end),
        getRozaStats(start, end),
        getQuranStats(start, end),
        getDhikrStats(start, end),
      ]);

      setSalahStats(salah);
      setRozaStats(roza);
      setQuranStats(quran);
      setDhikrStats(dhikr);

      // Load weekly heatmap data
      const weekStart = getStartOfWeek();
      const todayStr = getToday();
      const weekData = await getWeeklyHeatmapData(weekStart, todayStr);
      
      // Build 7-day arrays (Sun-Sat)
      const weekStartDate = dayjs(weekStart);
      const salahHeatmap = [];
      const dhikrHeatmap = [];
      for (let i = 0; i < 7; i++) {
        const dateStr = weekStartDate.add(i, 'day').format('YYYY-MM-DD');
        const salahDay = weekData.salah.find((s) => s.date === dateStr);
        const dhikrDay = weekData.dhikr.find((d) => d.date === dateStr);
        salahHeatmap.push({ date: dateStr, value: salahDay?.fardCount || 0 });
        dhikrHeatmap.push({ date: dateStr, value: dhikrDay?.dhikrCount || 0 });
      }
      setHeatmapData({ salah: salahHeatmap, dhikr: dhikrHeatmap });
    } catch (e) {
      console.warn('Failed to load stats:', e);
    }
    setLoading(false);
  }, [getDateRange]);

  useEffect(() => {
    loadStats();
  }, [loadStats]);

  const getDaysInPeriod = useCallback(() => {
    switch (period) {
      case 0: return 1;
      case 1: return 7;
      case 2: return new Date().getDate();
      case 3: {
        const start = new Date(getStartOfYear());
        const now = new Date();
        return Math.ceil((now - start) / (1000 * 60 * 60 * 24)) + 1;
      }
      default: return 1;
    }
  }, [period]);

  const totalPossibleFard = getDaysInPeriod() * 5;
  const fardDone = salahStats?.fardDone || 0;
  const sunnahDone = salahStats?.sunnahDone || 0;
  const fardPercent = totalPossibleFard > 0 ? fardDone / totalPossibleFard : 0;
  const sunnahPercent = totalPossibleFard > 0 ? sunnahDone / totalPossibleFard : 0;

  const fastingDone = rozaStats?.fasting || 0;
  const totalRozaDays = getDaysInPeriod();
  const rozaPercent = totalRozaDays > 0 ? fastingDone / totalRozaDays : 0;

  const quranDaysRead = quranStats?.daysRead || 0;
  const quranEntries = quranStats?.entries || 0;

  const totalDhikrCount = dhikrStats.reduce((sum, d) => sum + (d.totalCount || 0), 0);

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      {/* Weekly Heatmap — always visible at top */}
      <Text style={styles.pageTitle}>Statistics</Text>
      <Text style={styles.sectionTitle}>This Week</Text>
      <Card>
        <WeeklyHeatmap
          data={heatmapData.salah}
          color={Colors.primary}
          label="Salah (Fard prayers per day)"
        />
        <View style={styles.heatmapDivider} />
        <WeeklyHeatmap
          data={heatmapData.dhikr}
          color={Colors.secondary}
          label="Dhikr (Total count per day)"
        />
      </Card>

      {/* Period Tabs */}
      <SegmentedControl
        segments={PERIODS}
        activeIndex={period}
        onPress={setPeriod}
        style={styles.segmented}
      />

      {/* Quick Stats */}
      <View style={styles.statRow}>
        <StatCard
          title="Fard"
          value={fardDone}
          subtitle={`of ${totalPossibleFard}`}
          color={Colors.primary}
          icon={<MaterialCommunityIcons name="mosque" size={18} color={Colors.primary} />}
          style={styles.statCardItem}
        />
        <View style={styles.statGap} />
        <StatCard
          title="Fasting"
          value={fastingDone}
          subtitle={`of ${totalRozaDays} days`}
          color={Colors.accent}
          icon={<MaterialCommunityIcons name="food-apple-outline" size={18} color={Colors.accent} />}
          style={styles.statCardItem}
        />
        <View style={styles.statGap} />
        <StatCard
          title="Dhikr"
          value={totalDhikrCount}
          subtitle="total"
          color={Colors.secondary}
          icon={<MaterialCommunityIcons name="counter" size={18} color={Colors.secondary} />}
          style={styles.statCardItem}
        />
      </View>

      {/* Salah Stats */}
      <Text style={styles.sectionTitle}>Salah</Text>
      <Card>
        <ProgressBar
          progress={fardPercent}
          label="Fard Prayers"
          showPercent
          color={Colors.primary}
        />
        <View style={styles.spacer} />
        <ProgressBar
          progress={sunnahPercent}
          label="Sunnah Prayers"
          showPercent
          color={Colors.secondary}
        />
        <View style={styles.spacer} />
        <View style={styles.inlineStats}>
          <View style={styles.inlineStat}>
            <Text style={styles.inlineValue}>{fardDone}</Text>
            <Text style={styles.inlineLabel}>Fard Done</Text>
          </View>
          <View style={styles.inlineStatDivider} />
          <View style={styles.inlineStat}>
            <Text style={styles.inlineValue}>{sunnahDone}</Text>
            <Text style={styles.inlineLabel}>Sunnah Done</Text>
          </View>
          <View style={styles.inlineStatDivider} />
          <View style={styles.inlineStat}>
            <Text style={[styles.inlineValue, { color: Colors.error }]}>
              {totalPossibleFard - fardDone}
            </Text>
            <Text style={styles.inlineLabel}>Fard Missed</Text>
          </View>
        </View>
      </Card>

      {/* Roza Stats */}
      <Text style={styles.sectionTitle}>Roza (Fasting)</Text>
      <Card>
        <ProgressBar
          progress={rozaPercent}
          label="Fasting Days"
          showPercent
          color={Colors.accent}
        />
        <View style={styles.spacer} />
        <View style={styles.inlineStats}>
          <View style={styles.inlineStat}>
            <Text style={styles.inlineValue}>{fastingDone}</Text>
            <Text style={styles.inlineLabel}>Fasting</Text>
          </View>
          <View style={styles.inlineStatDivider} />
          <View style={styles.inlineStat}>
            <Text style={styles.inlineValue}>{rozaStats?.notFasting || 0}</Text>
            <Text style={styles.inlineLabel}>Not Fasting</Text>
          </View>
          <View style={styles.inlineStatDivider} />
          <View style={styles.inlineStat}>
            <Text style={styles.inlineValue}>{rozaStats?.exempt || 0}</Text>
            <Text style={styles.inlineLabel}>Exempt</Text>
          </View>
        </View>
      </Card>

      {/* Quran Stats */}
      <Text style={styles.sectionTitle}>Quran</Text>
      <Card>
        <View style={styles.inlineStats}>
          <View style={styles.inlineStat}>
            <Text style={[styles.inlineValue, { color: Colors.primary }]}>{quranDaysRead}</Text>
            <Text style={styles.inlineLabel}>Days Read</Text>
          </View>
          <View style={styles.inlineStatDivider} />
          <View style={styles.inlineStat}>
            <Text style={[styles.inlineValue, { color: Colors.secondary }]}>{quranEntries}</Text>
            <Text style={styles.inlineLabel}>Entries Logged</Text>
          </View>
        </View>
      </Card>

      {/* Dhikr Stats */}
      <Text style={styles.sectionTitle}>Dhikr</Text>
      {dhikrStats.length === 0 ? (
        <Card>
          <Text style={styles.emptyText}>No dhikr data for this period</Text>
        </Card>
      ) : (
        <Card>
          {dhikrStats.map((d, index) => (
            <View key={d.dhikr_name}>
              <View style={styles.dhikrStatRow}>
                <Text style={styles.dhikrName}>{d.dhikr_name}</Text>
                <View style={styles.dhikrNumbers}>
                  <Text style={styles.dhikrCount}>{d.totalCount || 0}</Text>
                  <Text style={styles.dhikrDays}>{d.daysActive || 0}d</Text>
                </View>
              </View>
              {index < dhikrStats.length - 1 && <View style={styles.divider} />}
            </View>
          ))}
        </Card>
      )}

      <View style={styles.bottomPadding} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  content: {
    padding: Spacing.lg,
    paddingTop: Spacing.xxl,
  },
  pageTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: Colors.textPrimary,
    marginTop: Spacing.lg,
    marginBottom: Spacing.md,
  },
  segmented: {
    marginBottom: Spacing.lg,
  },
  heatmapDivider: {
    height: 1,
    backgroundColor: Colors.divider,
    marginVertical: Spacing.md,
  },
  statRow: {
    flexDirection: 'row',
    marginBottom: Spacing.lg,
  },
  statCardItem: {
    flex: 1,
  },
  statGap: {
    width: Spacing.sm,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.textPrimary,
    marginBottom: Spacing.md,
    marginTop: Spacing.sm,
  },
  spacer: {
    height: Spacing.md,
  },
  inlineStats: {
    flexDirection: 'row',
    marginTop: Spacing.sm,
  },
  inlineStat: {
    flex: 1,
    alignItems: 'center',
  },
  inlineStatDivider: {
    width: 1,
    backgroundColor: Colors.divider,
    marginHorizontal: Spacing.sm,
  },
  inlineValue: {
    fontSize: 20,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  inlineLabel: {
    fontSize: 11,
    color: Colors.textMuted,
    marginTop: 2,
  },
  dhikrStatRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: Spacing.sm,
  },
  dhikrName: {
    fontSize: 14,
    fontWeight: '500',
    color: Colors.textPrimary,
    flex: 1,
  },
  dhikrNumbers: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  dhikrCount: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.primary,
  },
  dhikrDays: {
    fontSize: 12,
    color: Colors.textMuted,
    backgroundColor: Colors.surfaceRaised,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 2,
    borderRadius: BorderRadius.sm,
  },
  divider: {
    height: 1,
    backgroundColor: Colors.divider,
  },
  emptyText: {
    fontSize: 14,
    color: Colors.textMuted,
    textAlign: 'center',
    paddingVertical: Spacing.lg,
  },
  bottomPadding: {
    height: 120,
  },
});
