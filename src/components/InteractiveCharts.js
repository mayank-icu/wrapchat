// src/components/InteractiveCharts.js
import React from 'react';
import { View, Text, StyleSheet, Dimensions } from 'react-native';
import Svg, { Path, Circle, Line, Rect, G, Text as SvgText } from 'react-native-svg';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

// ==========================================
// 1. VIBE GAUGE (Speedometer Dial)
// ==========================================
export const VibeGauge = ({ score = 50, title = 'Cozy & Balanced' }) => {
  // Angle calculations: score 0 to 100 maps to -180 to 0 degrees (semi-circle)
  const clampedScore = Math.max(0, Math.min(100, score));
  const angle = -180 + clampedScore * 1.8; // degrees
  const angleRad = (angle * Math.PI) / 180;

  // SVG dimensions
  const cx = 150;
  const cy = 130;
  const r = 90;
  const needleLength = 75;

  // Needle tip coordinates
  const needleX = cx + needleLength * Math.cos(angleRad);
  const needleY = cy + needleLength * Math.sin(angleRad);

  // Background arc paths
  // Left half of arc, right half of arc
  // A r r 0 0 1 x y
  const startX = cx - r;
  const startY = cy;
  const endX = cx + r;
  const endY = cy;

  // SVG Arc: M cx-r cy A r r 0 0 1 cx+r cy
  const arcPath = `M ${startX} ${startY} A ${r} ${r} 0 0 1 ${endX} ${endY}`;

  // Ticks calculation
  const ticks = [];
  for (let i = 0; i <= 10; i++) {
    const tickAngle = -180 + i * 18;
    const tickAngleRad = (tickAngle * Math.PI) / 180;
    const x1 = cx + (r - 8) * Math.cos(tickAngleRad);
    const y1 = cy + (r - 8) * Math.sin(tickAngleRad);
    const x2 = cx + r * Math.cos(tickAngleRad);
    const y2 = cy + r * Math.sin(tickAngleRad);
    ticks.push({ x1, y1, x2, y2, key: i });
  }

  // Choose needle and accent colors matching the beige/racing aesthetic
  const primaryColor = '#1e1c18'; // Racing black
  const accentColor = '#25D366'; // WhatsApp Green / Neon-Lime

  return (
    <View style={styles.gaugeContainer}>
      <Svg width="300" height="160" viewBox="0 0 300 160">
        {/* Background Track */}
        <Path
          d={arcPath}
          fill="none"
          stroke="#e5dfd3"
          strokeWidth="16"
          strokeLinecap="round"
        />

        {/* Dynamic Colored Track (Up to score) */}
        {clampedScore > 0 && (
          <Path
            d={`M ${startX} ${startY} A ${r} ${r} 0 0 1 ${cx + r * Math.cos((( -180 + clampedScore * 1.8) * Math.PI) / 180)} ${cy + r * Math.sin((( -180 + clampedScore * 1.8) * Math.PI) / 180)}`}
            fill="none"
            stroke={accentColor}
            strokeWidth="16"
            strokeLinecap="round"
          />
        )}

        {/* Ticks */}
        {ticks.map(t => (
          <Line
            key={t.key}
            x1={t.x1}
            y1={t.y1}
            x2={t.x2}
            y2={t.y2}
            stroke="#1e1c18"
            strokeWidth="2"
          />
        ))}

        {/* Needle Pin */}
        <Circle cx={cx} cy={cy} r="10" fill={primaryColor} />
        <Circle cx={cx} cy={cy} r="4" fill={accentColor} />

        {/* Needle Line */}
        <Line
          x1={cx}
          y1={cy}
          x2={needleX}
          y2={needleY}
          stroke={primaryColor}
          strokeWidth="4"
          strokeLinecap="round"
        />

        {/* Labels */}
        <SvgText x={startX - 10} y={startY + 20} fill="#6e665a" fontSize="10" fontWeight="bold" textAnchor="middle">0%</SvgText>
        <SvgText x={cx} y={cy - 20} fill="#1e1c18" fontSize="26" fontWeight="900" textAnchor="middle">{clampedScore}%</SvgText>
        <SvgText x={endX + 10} y={endY + 20} fill="#6e665a" fontSize="10" fontWeight="bold" textAnchor="middle">100%</SvgText>
      </Svg>

      <Text style={styles.vibeTitle}>{title.toUpperCase()}</Text>
    </View>
  );
};

// ==========================================
// 2. BUBBLE PACK (Participant Message Share)
// ==========================================
export const BubblePack = ({ data = [] }) => {
  // data: Array of { name: string, messageCount: number, share: number, color: string }
  // Safe layout configuration for up to 6 bubbles
  // Width and height of SVG viewport
  const svgWidth = 320;
  const svgHeight = 220;

  // Pre-configured centers for layout depending on count
  const getBubblePositions = (count) => {
    const center = { x: svgWidth / 2, y: svgHeight / 2 };
    if (count === 1) {
      return [{ x: center.x, y: center.y, r: 85 }];
    }
    if (count === 2) {
      // Side by side, larger on left/right depending on share
      const s1 = data[0]?.share || 50;
      const s2 = data[1]?.share || 50;
      
      const r1 = 45 + (s1 / 100) * 45;
      const r2 = 45 + (s2 / 100) * 45;

      // Position to touch or slightly overlap
      const offset = 60;
      return [
        { x: center.x - offset, y: center.y, r: r1 },
        { x: center.x + offset, y: center.y, r: r2 }
      ];
    }
    
    // 3 or more: Packed around the center in a cluster
    // Radii based on share
    const bubbles = data.map((d, index) => {
      const share = d.share || 20;
      const r = 30 + (share / 100) * 45;
      return { r, name: d.name, index };
    });

    // Positions mapping for a standard pentagonal pack
    const angles = [90, 210, 330, 0, 150, 270];
    return bubbles.map((b, idx) => {
      const angleRad = (angles[idx % angles.length] * Math.PI) / 180;
      const dist = 55; // distance from center
      return {
        x: center.x + dist * Math.cos(angleRad),
        y: center.y + dist * Math.sin(angleRad),
        r: b.r
      };
    });
  };

  const bubblePositions = getBubblePositions(data.length);

  return (
    <View style={styles.bubbleContainer}>
      <Svg width={svgWidth} height={svgHeight} viewBox={`0 0 ${svgWidth} ${svgHeight}`}>
        {data.map((item, index) => {
          const pos = bubblePositions[index];
          if (!pos) return null;

          const textColor = '#ffffff';
          const fontSizeName = pos.r > 55 ? 16 : 12;
          const fontSizePercent = pos.r > 55 ? 20 : 15;

          return (
            <G key={item.name + '-' + index}>
              {/* Animated/Glowing background shadow ring */}
              <Circle
                cx={pos.x}
                cy={pos.y}
                r={pos.r + 4}
                fill="none"
                stroke={item.color || '#25D366'}
                strokeWidth="1"
                strokeDasharray="4 2"
                opacity="0.6"
              />

              {/* Main Bubble */}
              <Circle
                cx={pos.x}
                cy={pos.y}
                r={pos.r}
                fill={item.color || '#25D366'}
                stroke="#1e1c18"
                strokeWidth="3"
              />

              {/* Text Label: Name */}
              <SvgText
                x={pos.x}
                y={pos.y - 6}
                fill={textColor}
                fontSize={fontSizeName}
                fontWeight="900"
                textAnchor="middle"
                alignmentBaseline="middle"
              >
                {item.name.substring(0, 10)}
              </SvgText>

              {/* Text Label: Percentage */}
              <SvgText
                x={pos.x}
                y={pos.y + 12}
                fill={textColor}
                fontSize={fontSizePercent}
                fontWeight="bold"
                textAnchor="middle"
                alignmentBaseline="middle"
              >
                {item.share}%
              </SvgText>

              {/* Msg count */}
              {pos.r > 45 && (
                <SvgText
                  x={pos.x}
                  y={pos.y + 28}
                  fill={textColor}
                  fontSize="9"
                  opacity="0.9"
                  textAnchor="middle"
                  alignmentBaseline="middle"
                >
                  {item.messageCount} msgs
                </SvgText>
              )}
            </G>
          );
        })}
      </Svg>
    </View>
  );
};

// ==========================================
// 3. ACTIVITY HEATMAP (Hour vs Weekday Grid)
// ==========================================
export const ActivityHeatmap = ({ data = [] }) => {
  // data: 2D array [7][24] representing message intensity
  // Rows: 7 days of week (0 = Sunday, 1 = Monday, etc.)
  // Cols: 24 hours (0 to 23)
  
  const daysOfWeek = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const hoursLabels = ['12a', '4a', '8a', '12p', '4p', '8p'];

  // Dimensions
  const svgWidth = 350;
  const svgHeight = 130;
  const leftMargin = 32;
  const topMargin = 16;

  const cellW = 11;
  const cellH = 11;
  const gap = 2;

  // Find max value in grid for normalization
  let maxVal = 0;
  for (let d = 0; d < 7; d++) {
    for (let h = 0; h < 24; h++) {
      const val = data[d]?.[h] || 0;
      if (val > maxVal) maxVal = val;
    }
  }

  // Generate blocks
  const cells = [];
  for (let d = 0; d < 7; d++) {
    for (let h = 0; h < 24; h++) {
      const val = data[d]?.[h] || 0;
      const x = leftMargin + h * (cellW + gap);
      const y = topMargin + d * (cellH + gap);
      cells.push({ d, h, val, x, y });
    }
  }

  // Get color based on value
  const getCellColor = (val) => {
    if (val === 0) return '#eae3d5'; // Background empty shade
    if (maxVal === 0) return '#adff2f';
    
    // Scale color opacity based on frequency
    const intensity = val / maxVal;
    
    // Using Neon Lime Green (#adff2f) or WhatsApp Green (#25D366)
    // Let's interpolate opacity or color
    if (intensity < 0.25) return '#cbeeb1'; // light green
    if (intensity < 0.5) return '#90e457';  // medium-light green
    if (intensity < 0.75) return '#51cf24'; // solid green
    return '#1c9c00'; // dark green
  };

  return (
    <View style={styles.heatmapContainer}>
      <Svg width={svgWidth} height={svgHeight} viewBox={`0 0 ${svgWidth} ${svgHeight}`}>
        {/* Render hour labels */}
        {hoursLabels.map((label, index) => {
          // Put labels at 0, 4, 8, 12, 16, 20
          const hourIdx = index * 4;
          const x = leftMargin + hourIdx * (cellW + gap) + cellW/2;
          return (
            <SvgText
              key={'hl-' + index}
              x={x}
              y={10}
              fill="#6e665a"
              fontSize="7.5"
              fontWeight="bold"
              textAnchor="middle"
            >
              {label}
            </SvgText>
          );
        })}

        {/* Render weekday labels (only Sun, Wed, Sat to keep tidy) */}
        {daysOfWeek.map((day, dIdx) => {
          if (dIdx % 2 !== 0 && dIdx !== 6) return null; // Only show Sun, Tue, Thu, Sat or similar to avoid clutter
          const y = topMargin + dIdx * (cellH + gap) + cellH - 2;
          return (
            <SvgText
              key={'dl-' + dIdx}
              x={5}
              y={y}
              fill="#6e665a"
              fontSize="8"
              fontWeight="bold"
            >
              {day}
            </SvgText>
          );
        })}

        {/* Render cells */}
        {cells.map((c, idx) => (
          <Rect
            key={'cell-' + idx}
            x={c.x}
            y={c.y}
            width={cellW}
            height={cellH}
            rx={2}
            ry={2}
            fill={getCellColor(c.val)}
            stroke="#ffffff"
            strokeWidth="0.5"
          />
        ))}
      </Svg>
      <View style={styles.legendContainer}>
        <Text style={styles.legendText}>Less</Text>
        <View style={[styles.legendBox, { backgroundColor: '#eae3d5' }]} />
        <View style={[styles.legendBox, { backgroundColor: '#cbeeb1' }]} />
        <View style={[styles.legendBox, { backgroundColor: '#90e457' }]} />
        <View style={[styles.legendBox, { backgroundColor: '#51cf24' }]} />
        <View style={[styles.legendBox, { backgroundColor: '#1c9c00' }]} />
        <Text style={styles.legendText}>More</Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  gaugeContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
  },
  vibeTitle: {
    fontFamily: 'monospace',
    fontSize: 16,
    fontWeight: '900',
    color: '#1e1c18',
    marginTop: 15,
    letterSpacing: 2,
    textAlign: 'center',
  },
  bubbleContainer: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  heatmapContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 5,
  },
  legendContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 6,
  },
  legendText: {
    fontFamily: 'monospace',
    fontSize: 9,
    color: '#6e665a',
    marginHorizontal: 4,
    textTransform: 'uppercase',
  },
  legendBox: {
    width: 9,
    height: 9,
    borderRadius: 1.5,
    marginHorizontal: 1.5,
    borderWidth: 0.5,
    borderColor: '#ffffff',
  },
});
