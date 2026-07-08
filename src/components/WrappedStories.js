// src/components/WrappedStories.js
import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Dimensions,
  TouchableOpacity,
  TouchableWithoutFeedback,
  Image,
  Animated,
  Easing,
  ActivityIndicator
} from 'react-native';
import { useAudioPlayer, useAudioPlayerStatus, setAudioModeAsync } from 'expo-audio';
import ViewShot from 'react-native-view-shot';
import * as Sharing from 'expo-sharing';
import Svg, { Rect, Path } from 'react-native-svg';
import { VibeGauge, BubblePack, ActivityHeatmap } from './InteractiveCharts';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

// 9:16 Responsive Fitting Calculations
const CONTROLS_HEIGHT = 150;
const maxCardHeight = SCREEN_HEIGHT - CONTROLS_HEIGHT;
const maxCardWidth = SCREEN_WIDTH - 24;

let CARD_WIDTH = maxCardWidth;
let CARD_HEIGHT = (maxCardWidth * 16) / 9;

if (CARD_HEIGHT > maxCardHeight) {
  CARD_HEIGHT = maxCardHeight;
  CARD_WIDTH = (maxCardHeight * 9) / 16;
}

const SLIDE_DURATION = 5000; // 5 seconds per slide
const NUM_SLIDES = 6;

export default function WrappedStories({ chatData, onFinish, onClose }) {
  const [currentSlide, setCurrentSlide] = useState(0);
  const [progress, setProgress] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  const viewShotRef = useRef(null);
  const timerRef = useRef(null);
  const progressStartTime = useRef(null);
  const progressElapsed = useRef(0);
  const hasStartedAudio = useRef(false);

  // expo-audio: create player with the preview URL (or empty string as placeholder)
  const previewUrl = chatData?.music?.previewUrl || null;
  const player = useAudioPlayer(previewUrl ? { uri: previewUrl } : null);
  const playerStatus = useAudioPlayerStatus(player);

  // CD Spin animation
  const spinValue = useRef(new Animated.Value(0)).current;
  const spinAnimation = useRef(null);

  // Configure audio session once on mount
  useEffect(() => {
    setAudioModeAsync({
      playsInSilentModeIOS: true,
      shouldRouteThroughEarpieceAndroid: false,
    }).catch(err => console.log('Audio mode error:', err));

    return () => {
      // expo-audio cleans up automatically when the component unmounts
      try { player?.remove(); } catch (_) {}
    };
  }, []);

  // Start / pause / resume audio based on slide and pause state
  useEffect(() => {
    if (!player || !previewUrl) return;

    if (currentSlide === 0 && !hasStartedAudio.current) {
      // First slide: start playing
      try {
        player.loop = true;
        player.volume = 0.6;
        player.play();
        hasStartedAudio.current = true;
      } catch (err) {
        console.log('Audio play error:', err);
      }
    } else if (hasStartedAudio.current) {
      // Subsequent state changes: pause / resume
      try {
        if (isPaused) {
          player.pause();
        } else {
          player.play();
        }
      } catch (err) {
        console.log('Audio control error:', err);
      }
    }
  }, [currentSlide, isPaused, player, previewUrl]);

  // CD rotation loop trigger
  useEffect(() => {
    if (currentSlide === 4 && !isPaused) {
      spinValue.setValue(0);
      spinAnimation.current = Animated.loop(
        Animated.timing(spinValue, {
          toValue: 1,
          duration: 6000,
          easing: Easing.linear,
          useNativeDriver: true,
        })
      );
      spinAnimation.current.start();
    } else {
      if (spinAnimation.current) {
        spinAnimation.current.stop();
      }
      spinValue.setValue(0);
    }
  }, [currentSlide, isPaused]);

  const spin = spinValue.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  // Story Progress Timer using requestAnimationFrame/setInterval fallback
  useEffect(() => {
    if (isPaused) {
      if (timerRef.current) clearInterval(timerRef.current);
      return;
    }

    const intervalMs = 50;
    progressStartTime.current = Date.now() - progressElapsed.current;

    timerRef.current = setInterval(() => {
      const elapsed = Date.now() - progressStartTime.current;
      progressElapsed.current = elapsed;
      const pct = elapsed / SLIDE_DURATION;

      if (pct >= 1) {
        handleNext();
      } else {
        setProgress(pct);
      }
    }, intervalMs);

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [currentSlide, isPaused]);

  const handleNext = () => {
    if (timerRef.current) clearInterval(timerRef.current);
    progressElapsed.current = 0;
    setProgress(0);

    if (currentSlide < NUM_SLIDES - 1) {
      setCurrentSlide(prev => prev + 1);
    } else {
      // finished slideshow, transition to dashboard
      handleCloseAndGoToDashboard();
    }
  };

  const handlePrev = () => {
    if (timerRef.current) clearInterval(timerRef.current);
    progressElapsed.current = 0;
    setProgress(0);

    if (currentSlide > 0) {
      setCurrentSlide(prev => prev - 1);
    }
  };

  const handleCloseAndGoToDashboard = () => {
    // expo-audio cleanup happens automatically; just stop playback
    try { player?.pause(); } catch (_) {}
    onFinish();
  };

  const handlePressIn = () => {
    setIsPaused(true);
  };

  const handlePressOut = (e) => {
    setIsPaused(false);
  };

  const handleTap = (e) => {
    const x = e.nativeEvent.locationX;
    const boundary = CARD_WIDTH * 0.35; // 35% width boundary
    if (x < boundary) {
      handlePrev();
    } else {
      handleNext();
    }
  };

  // Capture slide using view shot & share
  const handleShare = async () => {
    setIsPaused(true);
    if (viewShotRef.current) {
      try {
        const uri = await viewShotRef.current.capture();
        const available = await Sharing.isAvailableAsync();
        if (available) {
          await Sharing.shareAsync(uri, {
            mimeType: 'image/png',
            dialogTitle: 'Share your WrapChat Story!',
          });
        } else {
          alert('Sharing is not supported on this device');
        }
      } catch (err) {
        console.log('Capture error:', err);
      }
    }
    setIsPaused(false);
  };

  // Analytical facts extraction
  const sender1 = chatData.participants[0] || { name: 'A', share: 50 };
  const sender2 = chatData.participants[1] || { name: 'B', share: 50 };

  // Slide 3: Peak times habit sentence
  const getPeakHabitsDescription = () => {
    let nightMsgs = 0;
    let totalMsgs = chatData.totalMessages || 1;
    chatData.hourlyActivity.forEach((count, hour) => {
      if (hour >= 22 || hour < 4) nightMsgs += count;
    });
    const nightPct = Math.round((nightMsgs / totalMsgs) * 100);

    if (nightPct > 25) {
      return `Certified Night Owls! 🦇\n${nightPct}% of messages fly between 10 PM and 4 AM. Sleep is for the weak!`;
    }
    return `Balanced Typers! 🌅\nYour peak chatting hours are during daylight. A healthy circadian rhythm!`;
  };

  // Render story slide content
  const renderSlideContent = () => {
    switch (currentSlide) {
      case 0: // Welcome/Vibe Intro
        return (
          <View style={[styles.slideCard, styles.welcomeSlide]}>
            {/* Checkerboard Pattern Top/Bottom borders */}
            <View style={styles.checkeredRow}>{renderCheckerboard(20)}</View>

            <View style={styles.welcomeCenter}>
              <View style={styles.crosshairTL}><Text style={styles.crossText}>+</Text></View>
              <View style={styles.crosshairTR}><Text style={styles.crossText}>+</Text></View>
              <View style={styles.crosshairBL}><Text style={styles.crossText}>+</Text></View>
              <View style={styles.crosshairBR}><Text style={styles.crossText}>+</Text></View>

              <Text style={styles.welcomeSub}>WRAPCHAT '26</Text>
              
              <View style={styles.stencilContainer}>
                <Text style={styles.stencilText}>CHAT</Text>
                <Text style={styles.stencilText}>WRAPPED</Text>
              </View>

              <View style={styles.neonSlantContainer}>
                <Text style={styles.neonSlantText}>WhatsApp</Text>
                <View style={styles.brushStroke} />
              </View>

              <Text style={styles.namesFooter}>
                {sender1.name.toUpperCase()} × {sender2.name.toUpperCase()}
              </Text>
            </View>

            <View style={styles.checkeredRow}>{renderCheckerboard(20)}</View>
          </View>
        );

      case 1: // Message Count Share
        return (
          <View style={[styles.slideCard, styles.normalSlide]}>
            <Text style={styles.slideHeader}>TALK MARATHON</Text>
            <Text style={styles.slideSubtitle}>Who held the floor in this chat?</Text>
            
            <View style={styles.chartWrapper}>
              <BubblePack data={chatData.participants} />
            </View>

            <View style={styles.commentaryCard}>
              <Text style={styles.commentaryText}>
                {sender1.share > sender2.share
                  ? `🔥 ${sender1.name} dominated the screen time, typing ${sender1.share}% of the lines!`
                  : `🔥 ${sender2.name} took the crown, firing off ${sender2.share}% of all messages!`}
              </Text>
            </View>
          </View>
        );

      case 2: // Peak Times Heatmap
        return (
          <View style={[styles.slideCard, styles.normalSlide]}>
            <Text style={styles.slideHeader}>PEAK TIMELINES</Text>
            <Text style={styles.slideSubtitle}>Hour × Day distribution grid</Text>

            <View style={styles.chartWrapper}>
              <ActivityHeatmap data={chatData.heatmapGrid} />
            </View>

            <View style={styles.commentaryCard}>
              <Text style={styles.commentaryText}>
                {getPeakHabitsDescription()}
              </Text>
            </View>
          </View>
        );

      case 3: // Emoji Wrap
        return (
          <View style={[styles.slideCard, styles.emojiSlide]}>
            <Text style={styles.slideHeader}>EMOJI VIBES</Text>
            <Text style={styles.slideSubtitle}>Your top digital hieroglyphics</Text>

            <View style={styles.emojiCollage}>
              {chatData.topEmojis.slice(0, 5).map((item, idx) => {
                const sizes = [100, 75, 60, 50, 40];
                const rotations = ['-15deg', '10deg', '-5deg', '20deg', '-25deg'];
                const positions = [
                  { top: '22%', left: '30%' },
                  { top: '15%', left: '5%' },
                  { top: '48%', left: '55%' },
                  { top: '55%', left: '10%' },
                  { top: '75%', left: '40%' }
                ];

                return (
                  <Animated.View
                    key={'emoji-col-' + idx}
                    style={[
                      styles.absoluteEmoji,
                      positions[idx],
                      { transform: [{ rotate: rotations[idx] }] }
                    ]}
                  >
                    <Text style={{ fontSize: sizes[idx] }}>{item.emoji}</Text>
                    <View style={styles.emojiCountBadge}>
                      <Text style={styles.emojiBadgeText}>#{idx + 1} ({item.count})</Text>
                    </View>
                  </Animated.View>
                );
              })}
            </View>

            <Text style={styles.emojiCaption}>
              You used {chatData.topEmojis[0]?.emoji || '💬'} {chatData.topEmojis[0]?.count || 0} times. It speaks louder than words!
            </Text>
          </View>
        );

      case 4: // Chat Vibe & Music
        return (
          <View style={[styles.slideCard, styles.musicSlide]}>
            <Text style={styles.slideHeader}>THE VIBE ALBUM</Text>
            <Text style={styles.slideSubtitle}>If your chat was a vinyl record...</Text>

            <View style={styles.gaugeWrapper}>
              <VibeGauge score={chatData.vibeScore} title={chatData.vibeTitle} />
            </View>

            <View style={styles.playerContainer}>
              <Animated.View style={[styles.cdArtworkContainer, { transform: [{ rotate: spin }] }]}>
                {chatData.music.artworkUrl ? (
                  <Image source={{ uri: chatData.music.artworkUrl }} style={styles.cdImage} />
                ) : (
                  <View style={styles.fallbackCd} />
                )}
                {/* Center spindle */}
                <View style={styles.cdSpindle} />
              </Animated.View>

              <View style={styles.songMetadata}>
                <Text style={styles.songName} numberOfLines={1}>
                  {chatData.music.songName}
                </Text>
                <Text style={styles.artistName} numberOfLines={1}>
                  {chatData.music.artistName}
                </Text>
              </View>
            </View>

            <Text style={styles.musicVibeDesc}>
              "{chatData.vibeDescription}"
            </Text>
          </View>
        );

      case 5: // Personality Cards
        return (
          <View style={[styles.slideCard, styles.badgeSlide]}>
            <Text style={styles.slideHeader}>PERSONALITY DECKS</Text>
            <Text style={styles.slideSubtitle}>Your final chat character badges</Text>

            <View style={styles.badgesDeck}>
              {chatData.participants.slice(0, 2).map((p, pIdx) => (
                <View key={'p-card-' + pIdx} style={styles.badgeCard}>
                  {/* Card Header Slanted */}
                  <View style={[styles.cardHeader, { backgroundColor: p.color }]}>
                    <Text style={styles.cardHeaderName} numberOfLines={1}>
                      {p.name.toUpperCase()}
                    </Text>
                  </View>

                  {/* Card Badges */}
                  <View style={styles.cardBody}>
                    {p.badges.map((b, bIdx) => (
                      <View key={'badge-it-' + bIdx} style={styles.badgeItem}>
                        <Text style={styles.badgeItemTitle}>{b.title}</Text>
                        <Text style={styles.badgeItemDesc}>{b.desc}</Text>
                      </View>
                    ))}
                  </View>

                  <View style={styles.cardFooter}>
                    <Text style={styles.cardFooterText}>RANK #01 TEXTER</Text>
                  </View>
                </View>
              ))}
            </View>

            <Text style={styles.cardPrompt}>Tap anywhere to finish and view dashboard</Text>
          </View>
        );

      default:
        return null;
    }
  };

  // Checkerboard row renderer
  const renderCheckerboard = (squaresCount) => {
    const squares = [];
    const size = 15;
    for (let i = 0; i < squaresCount; i++) {
      const isBlack = i % 2 === 0;
      squares.push(
        <View
          key={'square-' + i}
          style={{
            width: size,
            height: size,
            backgroundColor: isBlack ? '#1e1c18' : '#f4efe6',
          }}
        />
      );
    }
    return squares;
  };

  return (
    <View style={styles.mainContainer}>
      {/* Stories progress indicator lines */}
      <View style={styles.progressHeader}>
        {Array(NUM_SLIDES)
          .fill(0)
          .map((_, index) => {
            let widthPercent = '0%';
            if (index < currentSlide) {
              widthPercent = '100%';
            } else if (index === currentSlide) {
              widthPercent = `${progress * 100}%`;
            }

            return (
              <View key={'bar-' + index} style={styles.progressTrack}>
                <View style={[styles.progressBar, { width: widthPercent }]} />
              </View>
            );
          })}
      </View>

      {/* Main 9:16 Frame */}
      <TouchableWithoutFeedback
        onPress={handleTap}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
      >
        <View style={styles.viewShotContainer}>
          <ViewShot
            ref={viewShotRef}
            style={[styles.storyCardContainer, { width: CARD_WIDTH, height: CARD_HEIGHT }]}
            options={{ format: 'png', quality: 0.9 }}
          >
            {renderSlideContent()}
          </ViewShot>
        </View>
      </TouchableWithoutFeedback>

      {/* Bottom control buttons */}
      <View style={styles.bottomBar}>
        <TouchableOpacity style={styles.shareBtn} onPress={handleShare}>
          <Text style={styles.shareBtnText}>SHARE STORY</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.closeBtn} onPress={handleCloseAndGoToDashboard}>
          <Text style={styles.closeBtnText}>CLOSE / STATS</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  mainContainer: {
    flex: 1,
    backgroundColor: '#11100e', // Dark theater mode backing for stories
    justifyContent: 'space-between',
    paddingTop: 55,
    paddingBottom: 25,
  },
  progressHeader: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    justifyContent: 'space-between',
    zIndex: 10,
  },
  progressTrack: {
    flex: 1,
    height: 4,
    backgroundColor: 'rgba(255,255,255,0.25)',
    marginHorizontal: 2,
    borderRadius: 2,
    overflow: 'hidden',
  },
  progressBar: {
    height: '100%',
    backgroundColor: '#25D366', // lime/neon progress
  },
  viewShotContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  storyCardContainer: {
    borderRadius: 16,
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: '#3a352c',
    backgroundColor: '#f4efe6', // Warm canvas color matches welcome screen
  },
  slideCard: {
    flex: 1,
    padding: 20,
    justifyContent: 'space-between',
  },
  welcomeSlide: {
    padding: 0,
    justifyContent: 'space-between',
    backgroundColor: '#f4efe6',
  },
  checkeredRow: {
    flexDirection: 'row',
    width: '100%',
    overflow: 'hidden',
    height: 15,
  },
  welcomeCenter: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 25,
  },
  crosshairTL: { position: 'absolute', top: 15, left: 15 },
  crosshairTR: { position: 'absolute', top: 15, right: 15 },
  crosshairBL: { position: 'absolute', bottom: 15, left: 15 },
  crosshairBR: { position: 'absolute', bottom: 15, right: 15 },
  crossText: {
    color: '#c2bbb0',
    fontFamily: 'monospace',
    fontSize: 16,
    fontWeight: 'bold',
  },
  welcomeSub: {
    fontSize: 13,
    letterSpacing: 4,
    fontWeight: '900',
    color: '#6e665a',
    fontFamily: 'monospace',
    marginBottom: 10,
  },
  stencilContainer: {
    alignItems: 'center',
  },
  stencilText: {
    fontSize: 54,
    fontWeight: '900',
    letterSpacing: -1,
    color: '#1e1c18',
    lineHeight: 52,
    textAlign: 'center',
    fontFamily: 'monospace',
  },
  neonSlantContainer: {
    transform: [{ rotate: '-8deg' }],
    backgroundColor: '#25D366', // vibrant green
    paddingHorizontal: 12,
    paddingVertical: 4,
    marginTop: 22,
    borderWidth: 2,
    borderColor: '#1e1c18',
  },
  neonSlantText: {
    fontSize: 22,
    fontWeight: '900',
    fontFamily: 'monospace',
    color: '#f4efe6',
  },
  brushStroke: {
    height: 3,
    backgroundColor: '#1e1c18',
    marginTop: 2,
  },
  namesFooter: {
    position: 'absolute',
    bottom: 25,
    fontFamily: 'monospace',
    fontWeight: 'bold',
    fontSize: 11,
    letterSpacing: 2,
    color: '#6e665a',
  },
  normalSlide: {
    backgroundColor: '#f4efe6',
  },
  slideHeader: {
    fontFamily: 'monospace',
    fontSize: 26,
    fontWeight: '900',
    letterSpacing: 2,
    color: '#1e1c18',
    textAlign: 'center',
    marginTop: 10,
  },
  slideSubtitle: {
    fontFamily: 'monospace',
    fontSize: 10,
    color: '#6e665a',
    textAlign: 'center',
    letterSpacing: 1,
    marginTop: 2,
    textTransform: 'uppercase',
  },
  chartWrapper: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  commentaryCard: {
    backgroundColor: '#eae3d5',
    borderWidth: 2,
    borderColor: '#1e1c18',
    padding: 14,
    borderRadius: 8,
    marginBottom: 10,
  },
  commentaryText: {
    fontFamily: 'monospace',
    fontSize: 11.5,
    color: '#1e1c18',
    lineHeight: 16,
    textAlign: 'center',
    fontWeight: 'bold',
  },
  emojiSlide: {
    backgroundColor: '#f4efe6',
  },
  emojiCollage: {
    flex: 1,
    position: 'relative',
  },
  absoluteEmoji: {
    position: 'absolute',
    alignItems: 'center',
  },
  emojiCountBadge: {
    backgroundColor: '#1e1c18',
    borderRadius: 8,
    paddingHorizontal: 6,
    paddingVertical: 2,
    marginTop: 4,
  },
  emojiBadgeText: {
    fontFamily: 'monospace',
    color: '#f4efe6',
    fontSize: 8,
    fontWeight: 'bold',
  },
  emojiCaption: {
    fontFamily: 'monospace',
    fontSize: 12,
    color: '#1e1c18',
    textAlign: 'center',
    fontWeight: 'bold',
    marginBottom: 20,
    paddingHorizontal: 10,
  },
  musicSlide: {
    backgroundColor: '#f4efe6',
  },
  gaugeWrapper: {
    alignItems: 'center',
    marginTop: 10,
  },
  playerContainer: {
    flexDirection: 'row',
    backgroundColor: '#eae3d5',
    borderWidth: 2,
    borderColor: '#1e1c18',
    padding: 12,
    borderRadius: 12,
    alignItems: 'center',
    marginVertical: 10,
  },
  cdArtworkContainer: {
    width: 65,
    height: 65,
    borderRadius: 32.5,
    borderWidth: 2,
    borderColor: '#1e1c18',
    overflow: 'hidden',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#333',
  },
  cdImage: {
    width: '100%',
    height: '100%',
  },
  fallbackCd: {
    width: '100%',
    height: '100%',
    backgroundColor: '#1e1c18',
  },
  cdSpindle: {
    position: 'absolute',
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: '#eae3d5',
    borderWidth: 2,
    borderColor: '#1e1c18',
  },
  songMetadata: {
    flex: 1,
    marginLeft: 15,
  },
  songName: {
    fontFamily: 'monospace',
    fontSize: 15,
    fontWeight: '900',
    color: '#1e1c18',
  },
  artistName: {
    fontFamily: 'monospace',
    fontSize: 11,
    color: '#6e665a',
    marginTop: 2,
    fontWeight: 'bold',
  },
  musicVibeDesc: {
    fontFamily: 'monospace',
    fontSize: 11,
    textAlign: 'center',
    color: '#6e665a',
    lineHeight: 15,
    marginBottom: 15,
    paddingHorizontal: 5,
  },
  badgeSlide: {
    backgroundColor: '#f4efe6',
  },
  badgesDeck: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 4,
  },
  badgeCard: {
    flex: 0.48,
    height: 250,
    backgroundColor: '#eae3d5',
    borderWidth: 2,
    borderColor: '#1e1c18',
    borderRadius: 12,
    overflow: 'hidden',
    justifyContent: 'space-between',
    paddingBottom: 8,
  },
  cardHeader: {
    paddingVertical: 8,
    paddingHorizontal: 4,
    borderBottomWidth: 2,
    borderColor: '#1e1c18',
    alignItems: 'center',
  },
  cardHeaderName: {
    fontFamily: 'monospace',
    color: '#ffffff',
    fontSize: 11,
    fontWeight: '900',
    textShadowColor: 'rgba(0,0,0,0.4)',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 1,
  },
  cardBody: {
    flex: 1,
    padding: 6,
    justifyContent: 'center',
  },
  badgeItem: {
    marginBottom: 10,
  },
  badgeItemTitle: {
    fontFamily: 'monospace',
    fontSize: 10,
    fontWeight: 'bold',
    color: '#1e1c18',
    textTransform: 'uppercase',
  },
  badgeItemDesc: {
    fontSize: 8,
    color: '#6e665a',
    lineHeight: 10,
    marginTop: 1,
  },
  cardFooter: {
    borderTopWidth: 1,
    borderColor: '#c2bbb0',
    paddingTop: 6,
    alignItems: 'center',
  },
  cardFooterText: {
    fontFamily: 'monospace',
    fontSize: 7.5,
    fontWeight: '900',
    color: '#8c8070',
    letterSpacing: 1,
  },
  cardPrompt: {
    fontFamily: 'monospace',
    fontSize: 9.5,
    color: '#6e665a',
    textAlign: 'center',
    letterSpacing: 1,
    marginBottom: 10,
  },
  bottomBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    height: 55,
    alignItems: 'center',
  },
  shareBtn: {
    flex: 0.58,
    backgroundColor: '#25D366',
    borderWidth: 2,
    borderColor: '#ffffff',
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  shareBtnText: {
    fontFamily: 'monospace',
    color: '#ffffff',
    fontWeight: '900',
    fontSize: 12,
    letterSpacing: 1,
  },
  closeBtn: {
    flex: 0.38,
    backgroundColor: '#1e1c18',
    borderWidth: 2,
    borderColor: '#3a352c',
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  closeBtnText: {
    fontFamily: 'monospace',
    color: '#f4efe6',
    fontWeight: '900',
    fontSize: 11,
    letterSpacing: 0.5,
  },
});
