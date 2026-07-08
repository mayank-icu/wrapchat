// src/components/Dashboard.js
import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Dimensions,
} from 'react-native';
import { VibeGauge, ActivityHeatmap } from './InteractiveCharts';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

export default function Dashboard({ chatData, onReset }) {
  const [activeTab, setActiveTab] = useState('overview');

  const sender1 = chatData.participants[0] || { name: 'A', share: 50, messageCount: 0 };
  const sender2 = chatData.participants[1] || { name: 'B', share: 50, messageCount: 0 };

  const tabs = [
    { id: 'overview', label: 'OVERVIEW' },
    { id: 'vocabulary', label: 'VOCAB & EMOJIS' },
    { id: 'activity', label: 'TIMELINES' },
    { id: 'response', label: 'RESPONSES' },
  ];

  // Helper to format response time in seconds to human readable
  const formatResponseTime = (seconds) => {
    if (seconds < 60) {
      return `${seconds} sec`;
    }
    const mins = Math.round(seconds / 60);
    if (mins < 60) {
      return `${mins} min`;
    }
    const hours = Math.round(mins / 60);
    return `${hours} hrs`;
  };

  const renderOverview = () => {
    return (
      <View style={styles.tabContent}>
        {/* Head-to-Head Stats Grid */}
        <View style={styles.sectionCard}>
          <Text style={styles.sectionTitle}>HEAD-TO-HEAD SPEED STATS</Text>
          <View style={styles.statsTable}>
            {/* Headers */}
            <View style={styles.tableRowHeader}>
              <Text style={[styles.colHeader, { flex: 1.5 }]}>METRIC</Text>
              <Text style={[styles.colHeader, { color: sender1.color, flex: 1 }]}>
                {sender1.name.toUpperCase()}
              </Text>
              <Text style={[styles.colHeader, { color: sender2.color, flex: 1 }]}>
                {sender2.name.toUpperCase()}
              </Text>
            </View>

            {/* Row 1: Message Count */}
            <View style={styles.tableRow}>
              <Text style={[styles.cellMetric, { flex: 1.5 }]}>MESSAGES</Text>
              <Text style={[styles.cellVal, { flex: 1 }]}>{sender1.messageCount} ({sender1.share}%)</Text>
              <Text style={[styles.cellVal, { flex: 1 }]}>{sender2.messageCount} ({sender2.share}%)</Text>
            </View>

            {/* Row 2: Average Msg Length */}
            <View style={styles.tableRow}>
              <Text style={[styles.cellMetric, { flex: 1.5 }]}>AVG LENGTH</Text>
              <Text style={[styles.cellVal, { flex: 1 }]}>{sender1.avgMsgLength} chars</Text>
              <Text style={[styles.cellVal, { flex: 1 }]}>{sender2.avgMsgLength} chars</Text>
            </View>

            {/* Row 3: Word Count */}
            <View style={styles.tableRow}>
              <Text style={[styles.cellMetric, { flex: 1.5 }]}>CLEAN WORDS</Text>
              <Text style={[styles.cellVal, { flex: 1 }]}>{sender1.wordCount}</Text>
              <Text style={[styles.cellVal, { flex: 1 }]}>{sender2.wordCount}</Text>
            </View>

            {/* Row 4: Total Emojis */}
            <View style={styles.tableRow}>
              <Text style={[styles.cellMetric, { flex: 1.5 }]}>EMOJIS SENT</Text>
              <Text style={[styles.cellVal, { flex: 1 }]}>{sender1.emojisCount}</Text>
              <Text style={[styles.cellVal, { flex: 1 }]}>{sender2.emojisCount}</Text>
            </View>

            {/* Row 5: Media Files */}
            <View style={styles.tableRow}>
              <Text style={[styles.cellMetric, { flex: 1.5 }]}>MEDIA SHARED</Text>
              <Text style={[styles.cellVal, { flex: 1 }]}>{sender1.mediaCount}</Text>
              <Text style={[styles.cellVal, { flex: 1 }]}>{sender2.mediaCount}</Text>
            </View>
          </View>
        </View>

        {/* Vibe Score Card */}
        <View style={styles.sectionCard}>
          <Text style={styles.sectionTitle}>CHAT VIBE ANALYSIS</Text>
          <VibeGauge score={chatData.vibeScore} title={chatData.vibeTitle} />
          <Text style={styles.vibeDetailsText}>{chatData.vibeDescription}</Text>
        </View>

        {/* Personality Badges Deck */}
        <View style={styles.sectionCard}>
          <Text style={styles.sectionTitle}>PARTICIPANT BADGES</Text>
          <View style={styles.badgesContainer}>
            {[sender1, sender2].map((p, idx) => (
              <View key={'dash-badge-' + idx} style={styles.badgeColumn}>
                <Text style={[styles.badgeColumnHeader, { color: p.color }]}>
                  {p.name.toUpperCase()}
                </Text>
                {p.badges.map((b, bIdx) => (
                  <View key={'b-item-' + bIdx} style={styles.badgeCardItem}>
                    <Text style={styles.badgeItemTitle}>{b.title}</Text>
                    <Text style={styles.badgeItemDesc}>{b.desc}</Text>
                  </View>
                ))}
              </View>
            ))}
          </View>
        </View>
      </View>
    );
  };

  const renderVocabulary = () => {
    const maxWordCount = chatData.topWords[0]?.count || 1;
    const maxEmojiCount = chatData.topEmojis[0]?.count || 1;

    return (
      <View style={styles.tabContent}>
        {/* Top Words Column Bar Chart */}
        <View style={styles.sectionCard}>
          <Text style={styles.sectionTitle}>TOP WORDS EXCHANGED</Text>
          <Text style={styles.sectionSubtitle}>Cleaned dictionary items (excludes stopwords)</Text>
          <View style={styles.wordsList}>
            {chatData.topWords.slice(0, 10).map((item, index) => {
              const widthPct = `${(item.count / maxWordCount) * 100}%`;
              return (
                <View key={'word-it-' + index} style={styles.barChartRow}>
                  <Text style={styles.barLabel}>{item.word}</Text>
                  <View style={styles.barTrack}>
                    <View style={[styles.barFill, { width: widthPct }]} />
                  </View>
                  <Text style={styles.barValue}>{item.count}</Text>
                </View>
              );
            })}
          </View>
        </View>

        {/* Top Emojis Column Bar Chart */}
        <View style={styles.sectionCard}>
          <Text style={styles.sectionTitle}>TOP EMOJIS</Text>
          <Text style={styles.sectionSubtitle}>Most frequent communication markers</Text>
          <View style={styles.emojisList}>
            {chatData.topEmojis.slice(0, 10).map((item, index) => {
              const widthPct = `${(item.count / maxEmojiCount) * 100}%`;
              return (
                <View key={'emoji-it-' + index} style={styles.barChartRow}>
                  <Text style={[styles.barLabel, { fontSize: 16 }]}>{item.emoji}</Text>
                  <View style={styles.barTrack}>
                    <View style={[styles.barFill, { width: widthPct, backgroundColor: '#25D366' }]} />
                  </View>
                  <Text style={styles.barValue}>{item.count}</Text>
                </View>
              );
            })}
          </View>
        </View>
      </View>
    );
  };

  const renderActivity = () => {
    // Generate daily activity stats
    const weekdays = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const maxDayCount = Math.max(...chatData.dailyActivity, 1);

    return (
      <View style={styles.tabContent}>
        {/* Heatmap Section */}
        <View style={styles.sectionCard}>
          <Text style={styles.sectionTitle}>CHAT INTENSITY MATRIX</Text>
          <Text style={styles.sectionSubtitle}>Hour of Day vs Weekday grid</Text>
          <View style={{ marginVertical: 15 }}>
            <ActivityHeatmap data={chatData.heatmapGrid} />
          </View>
        </View>

        {/* Weekday distribution horizontal list */}
        <View style={styles.sectionCard}>
          <Text style={styles.sectionTitle}>WEEKDAYS FREQUENCY</Text>
          <View style={styles.wordsList}>
            {chatData.dailyActivity.map((count, index) => {
              const widthPct = `${(count / maxDayCount) * 100}%`;
              return (
                <View key={'day-it-' + index} style={styles.barChartRow}>
                  <Text style={[styles.barLabel, { width: 90 }]}>{weekdays[index]}</Text>
                  <View style={styles.barTrack}>
                    <View style={[styles.barFill, { width: widthPct, backgroundColor: '#c2bbb0' }]} />
                  </View>
                  <Text style={styles.barValue}>{count}</Text>
                </View>
              );
            })}
          </View>
        </View>
      </View>
    );
  };

  const renderResponseTimes = () => {
    const isSender1Faster = sender1.avgResponseTime < sender2.avgResponseTime;

    return (
      <View style={styles.tabContent}>
        {/* Response speed dial stats */}
        <View style={styles.sectionCard}>
          <Text style={styles.sectionTitle}>RESPONSE SPEED COMPARISON</Text>
          
          <View style={styles.dialComparisonGrid}>
            <View style={styles.dialCard}>
              <Text style={styles.dialName}>{sender1.name.toUpperCase()}</Text>
              <Text style={[styles.dialStat, { color: sender1.color }]}>
                {formatResponseTime(sender1.avgResponseTime)}
              </Text>
              <Text style={styles.dialLabel}>Average Reply Delay</Text>
            </View>

            <View style={styles.dialCard}>
              <Text style={styles.dialName}>{sender2.name.toUpperCase()}</Text>
              <Text style={[styles.dialStat, { color: sender2.color }]}>
                {formatResponseTime(sender2.avgResponseTime)}
              </Text>
              <Text style={styles.dialLabel}>Average Reply Delay</Text>
            </View>
          </View>

          <View style={styles.comparisonCallout}>
            <Text style={styles.calloutTitle}>🔥 SPEED DIFFERENCE</Text>
            <Text style={styles.calloutText}>
              {isSender1Faster
                ? `${sender1.name} replies on average ${formatResponseTime(sender2.avgResponseTime - sender1.avgResponseTime)} faster than ${sender2.name}.`
                : `${sender2.name} replies on average ${formatResponseTime(sender1.avgResponseTime - sender2.avgResponseTime)} faster than ${sender1.name}.`}
            </Text>
          </View>
        </View>

        {/* Texting style card */}
        <View style={styles.sectionCard}>
          <Text style={styles.sectionTitle}>DIGITAL ATTRIBUTES</Text>
          
          <View style={styles.attributesList}>
            {/* Attribute Item 1 */}
            <View style={styles.attributeItem}>
              <Text style={styles.attributeLabel}>💬 LAUGHTER FREQUENCY</Text>
              <Text style={styles.attributeValue}>
                {sender1.name}: {sender1.laughCount} msgs • {sender2.name}: {sender2.laughCount} msgs
              </Text>
              <Text style={styles.attributeDescription}>
                Messages containing joke indicators ("lol", "haha", "😂").
              </Text>
            </View>

            {/* Attribute Item 2 */}
            <View style={styles.attributeItem}>
              <Text style={styles.attributeLabel}>❓ QUESTIONS ASKED</Text>
              <Text style={styles.attributeValue}>
                {sender1.name}: {sender1.questionCount} msgs • {sender2.name}: {sender2.questionCount} msgs
              </Text>
              <Text style={styles.attributeDescription}>
                Number of lines containing a question mark (curious quotient).
              </Text>
            </View>

            {/* Attribute Item 3 */}
            <View style={styles.attributeItem}>
              <Text style={styles.attributeLabel}>❗ EXCLAMATIONS</Text>
              <Text style={styles.attributeValue}>
                {sender1.name}: {sender1.exclamationCount} msgs • {sender2.name}: {sender2.exclamationCount} msgs
              </Text>
              <Text style={styles.attributeDescription}>
                Number of lines containing an exclamation mark (hype scale).
              </Text>
            </View>
          </View>
        </View>
      </View>
    );
  };

  const renderActiveTab = () => {
    switch (activeTab) {
      case 'overview':
        return renderOverview();
      case 'vocabulary':
        return renderVocabulary();
      case 'activity':
        return renderActivity();
      case 'response':
        return renderResponseTimes();
      default:
        return null;
    }
  };

  return (
    <View style={styles.dashboardContainer}>
      {/* Header Bar */}
      <View style={styles.header}>
        <View style={styles.headerTitleRow}>
          <Text style={styles.logoText}>WRAPCHAT</Text>
          <TouchableOpacity style={styles.resetButton} onPress={onReset}>
            <Text style={styles.resetButtonText}>RESET</Text>
          </TouchableOpacity>
        </View>
        <Text style={styles.chatTitle}>
          {sender1.name.toUpperCase()} × {sender2.name.toUpperCase()} STATISTICS
        </Text>
      </View>

      {/* Tab Navigation */}
      <View style={styles.tabBar}>
        {tabs.map((t) => {
          const isActive = activeTab === t.id;
          return (
            <TouchableOpacity
              key={t.id}
              style={[styles.tabButton, isActive && styles.activeTabButton]}
              onPress={() => setActiveTab(t.id)}
            >
              <Text style={[styles.tabButtonText, isActive && styles.activeTabButtonText]}>
                {t.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Scrollable Tab Content */}
      <ScrollView contentContainerStyle={styles.scrollContent}>
        {renderActiveTab()}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  dashboardContainer: {
    flex: 1,
    backgroundColor: '#f4efe6',
  },
  header: {
    backgroundColor: '#f4efe6',
    borderBottomWidth: 3,
    borderColor: '#1e1c18',
    paddingHorizontal: 16,
    paddingTop: 45,
    paddingBottom: 15,
  },
  headerTitleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  logoText: {
    fontFamily: 'monospace',
    fontSize: 22,
    fontWeight: '900',
    letterSpacing: 2,
    color: '#1e1c18',
  },
  resetButton: {
    backgroundColor: '#1e1c18',
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: '#1e1c18',
  },
  resetButtonText: {
    fontFamily: 'monospace',
    color: '#25D366',
    fontSize: 10,
    fontWeight: '900',
  },
  chatTitle: {
    fontFamily: 'monospace',
    fontSize: 10,
    fontWeight: 'bold',
    color: '#6e665a',
    marginTop: 4,
    letterSpacing: 1.5,
  },
  tabBar: {
    flexDirection: 'row',
    backgroundColor: '#eae3d5',
    borderBottomWidth: 2,
    borderColor: '#1e1c18',
  },
  tabButton: {
    flex: 1,
    paddingVertical: 12,
    alignItems: 'center',
  },
  activeTabButton: {
    backgroundColor: '#1e1c18',
  },
  tabButtonText: {
    fontFamily: 'monospace',
    fontSize: 8.5,
    fontWeight: '900',
    color: '#6e665a',
    letterSpacing: 0.5,
  },
  activeTabButtonText: {
    color: '#25D366',
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 40,
  },
  tabContent: {
    flex: 1,
  },
  sectionCard: {
    backgroundColor: '#eae3d5',
    borderWidth: 2,
    borderColor: '#1e1c18',
    borderRadius: 8,
    padding: 16,
    marginBottom: 16,
  },
  sectionTitle: {
    fontFamily: 'monospace',
    fontSize: 13,
    fontWeight: '900',
    color: '#1e1c18',
    letterSpacing: 1,
    marginBottom: 4,
  },
  sectionSubtitle: {
    fontFamily: 'sans-serif',
    fontSize: 10,
    color: '#6e665a',
    marginBottom: 12,
  },
  statsTable: {
    marginTop: 10,
  },
  tableRowHeader: {
    flexDirection: 'row',
    borderBottomWidth: 1.5,
    borderColor: '#1e1c18',
    paddingBottom: 6,
    marginBottom: 6,
  },
  colHeader: {
    fontFamily: 'monospace',
    fontSize: 10.5,
    fontWeight: '900',
  },
  tableRow: {
    flexDirection: 'row',
    borderBottomWidth: 0.5,
    borderColor: '#c2bbb0',
    paddingVertical: 8,
  },
  cellMetric: {
    fontFamily: 'monospace',
    fontSize: 10.5,
    fontWeight: 'bold',
    color: '#6e665a',
  },
  cellVal: {
    fontFamily: 'sans-serif',
    fontSize: 11,
    fontWeight: 'bold',
    color: '#1e1c18',
  },
  vibeDetailsText: {
    fontFamily: 'monospace',
    fontSize: 11,
    color: '#6e665a',
    lineHeight: 15,
    textAlign: 'center',
    marginTop: 10,
    paddingHorizontal: 8,
  },
  badgesContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 10,
  },
  badgeColumn: {
    flex: 0.48,
  },
  badgeColumnHeader: {
    fontFamily: 'monospace',
    fontSize: 11,
    fontWeight: '900',
    marginBottom: 8,
    textAlign: 'center',
    borderBottomWidth: 1,
    borderColor: '#c2bbb0',
    paddingBottom: 4,
  },
  badgeCardItem: {
    backgroundColor: '#f4efe6',
    borderWidth: 1,
    borderColor: '#1e1c18',
    borderRadius: 6,
    padding: 8,
    marginBottom: 8,
  },
  badgeItemTitle: {
    fontFamily: 'monospace',
    fontSize: 10,
    fontWeight: '900',
    color: '#1e1c18',
  },
  badgeItemDesc: {
    fontSize: 8.5,
    color: '#6e665a',
    lineHeight: 11,
    marginTop: 2,
  },
  // Bar Chart Layout
  wordsList: {
    marginTop: 5,
  },
  emojisList: {
    marginTop: 5,
  },
  barChartRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 6,
  },
  barLabel: {
    width: 75,
    fontFamily: 'monospace',
    fontSize: 11,
    color: '#1e1c18',
    fontWeight: 'bold',
  },
  barTrack: {
    flex: 1,
    height: 10,
    backgroundColor: '#f4efe6',
    borderWidth: 1,
    borderColor: '#1e1c18',
    borderRadius: 2,
    marginHorizontal: 8,
    overflow: 'hidden',
  },
  barFill: {
    height: '100%',
    backgroundColor: '#1e1c18',
  },
  barValue: {
    width: 30,
    fontFamily: 'monospace',
    fontSize: 10.5,
    color: '#6e665a',
    textAlign: 'right',
    fontWeight: 'bold',
  },
  // Dial/Response Layout
  dialComparisonGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginVertical: 12,
  },
  dialCard: {
    flex: 0.48,
    backgroundColor: '#f4efe6',
    borderWidth: 1.5,
    borderColor: '#1e1c18',
    borderRadius: 8,
    padding: 12,
    alignItems: 'center',
  },
  dialName: {
    fontFamily: 'monospace',
    fontSize: 11,
    fontWeight: 'bold',
    color: '#6e665a',
  },
  dialStat: {
    fontFamily: 'monospace',
    fontSize: 18,
    fontWeight: '900',
    marginVertical: 6,
  },
  dialLabel: {
    fontFamily: 'sans-serif',
    fontSize: 9,
    color: '#8c8070',
  },
  comparisonCallout: {
    backgroundColor: '#eae3d5',
    borderWidth: 1.5,
    borderColor: '#25D366',
    padding: 10,
    borderRadius: 6,
    marginTop: 5,
  },
  calloutTitle: {
    fontFamily: 'monospace',
    fontSize: 10,
    fontWeight: '900',
    color: '#25D366',
  },
  calloutText: {
    fontFamily: 'monospace',
    fontSize: 10,
    color: '#1e1c18',
    lineHeight: 14,
    marginTop: 2,
    fontWeight: 'bold',
  },
  attributesList: {
    marginTop: 5,
  },
  attributeItem: {
    borderBottomWidth: 1,
    borderColor: '#c2bbb0',
    paddingVertical: 10,
  },
  attributeLabel: {
    fontFamily: 'monospace',
    fontSize: 10.5,
    fontWeight: '900',
    color: '#1e1c18',
  },
  attributeValue: {
    fontFamily: 'sans-serif',
    fontSize: 11,
    fontWeight: 'bold',
    color: '#25D366',
    marginVertical: 2,
  },
  attributeDescription: {
    fontFamily: 'sans-serif',
    fontSize: 9.5,
    color: '#6e665a',
    lineHeight: 13,
  },
});
