// src/components/WelcomeScreen.js
import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Alert,
  Dimensions,
} from 'react-native';
import * as DocumentPicker from 'expo-document-picker';
import * as FileSystem from 'expo-file-system';
import Svg, { Path, Rect } from 'react-native-svg';
import { parseWhatsAppChat, generateSampleChat } from '../utils/parser';
import { analyzeChat } from '../utils/analyzer';
import { fetchVibeMusic } from '../utils/music';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

export default function WelcomeScreen({ onDataLoaded }) {
  
  // Run parse → analyze → music pipeline and call onDataLoaded
  const processAndLoad = async (rawText) => {
    const parsed = parseWhatsAppChat(rawText);
    if (!parsed || parsed.messages.length === 0) {
      Alert.alert(
        'Invalid Format',
        'We couldn\'t find any messages matching the WhatsApp export format. Please export WITHOUT media and select the .txt file.'
      );
      return;
    }

    const analyzed = analyzeChat(parsed);

    // Fetch vibe-matched music (non-blocking — falls back gracefully)
    let music = { songName: 'No track found', artistName: '', artworkUrl: null, previewUrl: null };
    try {
      music = await fetchVibeMusic(analyzed.vibe?.musicSearchTerm || 'happy pop');
    } catch (e) {
      console.log('Music fetch failed:', e);
    }

    onDataLoaded({ ...analyzed, music });
  };

  // Pick WhatsApp Export .txt File
  const handlePickDocument = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: 'text/plain',
        copyToCacheDirectory: true,
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        const fileUri = result.assets[0].uri;
        const fileContent = await FileSystem.readAsStringAsync(fileUri, {
          encoding: FileSystem.EncodingType.UTF8,
        });
        await processAndLoad(fileContent);
      }
    } catch (err) {
      console.log('Document picker error:', err);
      Alert.alert('Error', 'Failed to pick or parse the file.');
    }
  };

  // Generate and Load Sample Chat
  const handleTrySampleChat = async () => {
    try {
      const sampleTxt = generateSampleChat();
      await processAndLoad(sampleTxt);
    } catch (err) {
      console.log('Sample chat error:', err);
      Alert.alert('Error', 'Failed to load the sample chat.');
    }
  };

  // Render a checkered background banner
  const renderCheckerboard = (rowsCount) => {
    const columns = Math.ceil(SCREEN_WIDTH / 16);
    const rows = [];
    
    for (let r = 0; r < rowsCount; r++) {
      const squares = [];
      for (let c = 0; c < columns; c++) {
        const isBlack = (r + c) % 2 === 0;
        squares.push(
          <View
            key={`sq-${r}-${c}`}
            style={{
              width: 16,
              height: 16,
              backgroundColor: isBlack ? '#1e1c18' : '#f4efe6',
            }}
          />
        );
      }
      rows.push(
        <View key={`row-${r}`} style={{ flexDirection: 'row' }}>
          {squares}
        </View>
      );
    }
    return rows;
  };

  return (
    <ScrollView contentContainerStyle={styles.scrollContainer} style={styles.outerContainer}>
      {/* Top Checkerboard Accent */}
      <View style={styles.topChecker}>
        {renderCheckerboard(3)}
      </View>

      {/* Main Content Area */}
      <View style={styles.contentCard}>
        {/* Tiny Crosshairs in corners of the inner canvas */}
        <View style={[styles.crosshair, styles.tl]}><Text style={styles.crossText}>+</Text></View>
        <View style={[styles.crosshair, styles.tr]}><Text style={styles.crossText}>+</Text></View>
        <View style={[styles.crosshair, styles.bl]}><Text style={styles.crossText}>+</Text></View>
        <View style={[styles.crosshair, styles.br]}><Text style={styles.crossText}>+</Text></View>

        {/* Industrial Subheading */}
        <View style={styles.headerIndicator}>
          <View style={styles.barTiny} />
          <Text style={styles.indicatorText}>STATUS: READY TO WRAP</Text>
          <View style={styles.barTiny} />
        </View>

        {/* Compressed Gothic-Stencil Text */}
        <View style={styles.stencilContainer}>
          <Text style={styles.subTitleText}>CHAT</Text>
          <Text style={styles.mainTitleText}>WRAPPED</Text>
        </View>

        {/* Overlapping Slanted Neon-Lime Label */}
        <View style={styles.neonLabelWrapper}>
          <View style={styles.neonLabelContainer}>
            <Text style={styles.neonLabelText}>WhatsApp</Text>
            {/* Custom Brush Underline SVG */}
            <Svg height="8" width="140" style={styles.brushStroke}>
              <Path
                d="M5 2 C 30 1, 90 2, 135 4 C 110 5, 50 6, 8 5 Z"
                fill="#1e1c18"
              />
            </Svg>
          </View>
        </View>

        {/* Feature Highlights Grid */}
        <View style={styles.featuresGrid}>
          <View style={styles.featureItem}>
            <Text style={styles.featureIcon}>📊</Text>
            <View style={styles.featureTextContainer}>
              <Text style={styles.featureTitle}>INTERACTIVE CHARTS</Text>
              <Text style={styles.featureDesc}>Beautiful SVG stats, hour heatmaps & bubble packs.</Text>
            </View>
          </View>

          <View style={styles.featureItem}>
            <Text style={styles.featureIcon}>🎵</Text>
            <View style={styles.featureTextContainer}>
              <Text style={styles.featureTitle}>VIBE PLAYLISTS</Text>
              <Text style={styles.featureDesc}>Matches background music to your chat's overall energy.</Text>
            </View>
          </View>

          <View style={styles.featureItem}>
            <Text style={styles.featureIcon}>🛡️</Text>
            <View style={styles.featureTextContainer}>
              <Text style={styles.featureTitle}>100% OFFLINE SECURITY</Text>
              <Text style={styles.featureDesc}>No data leaves your phone. Offline parsing on device.</Text>
            </View>
          </View>
        </View>

        {/* User Interaction Triggers */}
        <View style={styles.actionContainer}>
          <TouchableOpacity
            style={styles.primaryButton}
            onPress={handlePickDocument}
            activeOpacity={0.85}
          >
            <Text style={styles.primaryButtonText}>UPLOAD CHAT EXPORT (.txt)</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.secondaryButton}
            onPress={handleTrySampleChat}
            activeOpacity={0.8}
          >
            <Text style={styles.secondaryButtonText}>TRY SAMPLE CHAT</Text>
          </TouchableOpacity>
        </View>

        {/* Fineprint / Instructions */}
        <View style={styles.instructionsContainer}>
          <Text style={styles.instructionsHeader}>HOW TO EXPORT CHAT FROM WHATSAPP:</Text>
          <Text style={styles.instructionStep}>1. Open your WhatsApp chat with a friend or partner.</Text>
          <Text style={styles.instructionStep}>2. Tap their profile header → Scroll to "Export Chat".</Text>
          <Text style={styles.instructionStep}>3. Select "WITHOUT MEDIA" to generate a tidy .txt file.</Text>
          <Text style={styles.instructionStep}>4. Load the generated .txt file here to check your stats!</Text>
        </View>
      </View>

      {/* Bottom Checkerboard Accent */}
      <View style={styles.bottomChecker}>
        {renderCheckerboard(2)}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  outerContainer: {
    flex: 1,
    backgroundColor: '#f4efe6', // Warm canvas color
  },
  scrollContainer: {
    flexGrow: 1,
    justifyContent: 'space-between',
    paddingVertical: 40,
    alignItems: 'center',
  },
  topChecker: {
    width: '100%',
    overflow: 'hidden',
    height: 48,
  },
  bottomChecker: {
    width: '100%',
    overflow: 'hidden',
    height: 32,
    marginTop: 20,
  },
  contentCard: {
    width: SCREEN_WIDTH - 28,
    backgroundColor: '#f4efe6',
    borderWidth: 3,
    borderColor: '#1e1c18',
    borderRadius: 2,
    padding: 24,
    position: 'relative',
    marginVertical: 15,
  },
  // Crosshairs in corners
  crosshair: {
    position: 'absolute',
    width: 20,
    height: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tl: { top: 6, left: 6 },
  tr: { top: 6, right: 6 },
  bl: { bottom: 6, left: 6 },
  br: { bottom: 6, right: 6 },
  crossText: {
    color: '#c2bbb0',
    fontFamily: 'monospace',
    fontSize: 18,
    fontWeight: 'bold',
  },
  headerIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
  },
  barTiny: {
    height: 2,
    width: 14,
    backgroundColor: '#1e1c18',
  },
  indicatorText: {
    fontFamily: 'monospace',
    fontSize: 9,
    fontWeight: '900',
    color: '#1e1c18',
    marginHorizontal: 8,
    letterSpacing: 1,
  },
  stencilContainer: {
    alignItems: 'center',
    marginTop: 5,
  },
  subTitleText: {
    fontFamily: 'monospace',
    fontSize: 26,
    fontWeight: '900',
    color: '#1e1c18',
    letterSpacing: 8,
    lineHeight: 28,
    textAlign: 'center',
  },
  mainTitleText: {
    fontFamily: 'monospace',
    fontSize: 52,
    fontWeight: '900',
    color: '#1e1c18',
    letterSpacing: -2,
    lineHeight: 52,
    textAlign: 'center',
  },
  neonLabelWrapper: {
    alignItems: 'center',
    zIndex: 10,
    marginTop: -8,
    marginBottom: 30,
  },
  neonLabelContainer: {
    backgroundColor: '#25D366', // lime/whatsapp green sticker
    borderWidth: 2,
    borderColor: '#1e1c18',
    paddingHorizontal: 16,
    paddingVertical: 5,
    transform: [{ rotate: '-6deg' }],
    shadowColor: '#000',
    shadowOffset: { width: 3, height: 3 },
    shadowOpacity: 0.15,
    shadowRadius: 0,
    elevation: 3,
  },
  neonLabelText: {
    fontFamily: 'monospace',
    color: '#f4efe6',
    fontSize: 20,
    fontWeight: '900',
    letterSpacing: 0.5,
  },
  brushStroke: {
    marginTop: 2,
    alignSelf: 'center',
  },
  featuresGrid: {
    borderTopWidth: 2,
    borderBottomWidth: 2,
    borderColor: '#1e1c18',
    paddingVertical: 20,
    marginBottom: 25,
  },
  featureItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 16,
  },
  featureIcon: {
    fontSize: 20,
    marginRight: 12,
  },
  featureTextContainer: {
    flex: 1,
  },
  featureTitle: {
    fontFamily: 'monospace',
    fontSize: 11.5,
    fontWeight: '900',
    color: '#1e1c18',
    letterSpacing: 0.5,
  },
  featureDesc: {
    fontFamily: 'sans-serif',
    fontSize: 10.5,
    color: '#6e665a',
    marginTop: 2,
    lineHeight: 14,
  },
  actionContainer: {
    marginBottom: 20,
  },
  primaryButton: {
    backgroundColor: '#1e1c18',
    borderWidth: 2,
    borderColor: '#1e1c18',
    borderRadius: 4,
    paddingVertical: 14,
    alignItems: 'center',
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 3, height: 3 },
    shadowOpacity: 0.2,
    shadowRadius: 0,
    elevation: 3,
  },
  primaryButtonText: {
    fontFamily: 'monospace',
    color: '#25D366',
    fontWeight: '900',
    fontSize: 13,
    letterSpacing: 0.5,
  },
  secondaryButton: {
    backgroundColor: '#f4efe6',
    borderWidth: 2,
    borderColor: '#1e1c18',
    borderRadius: 4,
    paddingVertical: 12,
    alignItems: 'center',
  },
  secondaryButtonText: {
    fontFamily: 'monospace',
    color: '#1e1c18',
    fontWeight: '900',
    fontSize: 13.5,
  },
  instructionsContainer: {
    backgroundColor: '#eae3d5',
    borderWidth: 1.5,
    borderColor: '#c2bbb0',
    borderRadius: 4,
    padding: 12,
  },
  instructionsHeader: {
    fontFamily: 'monospace',
    fontSize: 9.5,
    fontWeight: '950',
    color: '#1e1c18',
    marginBottom: 6,
    letterSpacing: 0.5,
  },
  instructionStep: {
    fontFamily: 'sans-serif',
    fontSize: 9.5,
    color: '#6e665a',
    lineHeight: 13,
    marginBottom: 3,
  },
});
