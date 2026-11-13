import { View, Text, StyleSheet, Platform } from "react-native";
import { useEffect, useRef, useState } from "react";
import { Colors } from "../../constants/colors";
import { Fonts } from "../../constants/fonts";

// Web: uses a conic-gradient canvas circle. Native: uses a segmented arc overlay.
// Falls back gracefully in all environments with no extra dependencies.

function useCountUp(target, duration = 800) {
  const [value, setValue] = useState(0);
  useEffect(() => {
    if (target === 0) { setValue(0); return; }
    const steps = 40;
    const inc = target / steps;
    let cur = 0;
    const tid = setInterval(() => {
      cur += inc;
      if (cur >= target) { setValue(target); clearInterval(tid); }
      else setValue(cur);
    }, duration / steps);
    return () => clearInterval(tid);
  }, [target, duration]);
  return value;
}

// Web renders a true conic-gradient circle with inline style
function WebRing({ percent, size, stroke, shown }) {
  const half = size / 2;
  const pct = Math.min(100, Math.max(0, shown));
  const filled = `conic-gradient(${Colors.orange} ${pct * 3.6}deg, ${Colors.orangeSoft} 0deg)`;
  return (
    <View style={{ width: size, height: size, alignItems: "center", justifyContent: "center" }}>
      <View
        style={[
          { width: size, height: size, borderRadius: half, position: "absolute" },
          // @ts-ignore web-only style
          { background: filled },
        ]}
      />
      <View
        style={{
          width: size - stroke * 2,
          height: size - stroke * 2,
          borderRadius: (size - stroke * 2) / 2,
          backgroundColor: Colors.white,
          alignItems: "center",
          justifyContent: "center",
          position: "absolute",
        }}
      />
      <Text style={{ fontFamily: Fonts.headingBold, fontSize: size * 0.21, color: Colors.primary, zIndex: 1 }}>
        {Math.round(shown)}%
      </Text>
    </View>
  );
}

// Native renders using a layered border circle approach
function NativeRing({ percent, size, stroke, shown }) {
  const half = size / 2;
  const pct = Math.min(100, Math.max(0, shown));
  return (
    <View style={{ width: size, height: size, alignItems: "center", justifyContent: "center" }}>
      {/* Track */}
      <View
        style={{
          position: "absolute",
          width: size,
          height: size,
          borderRadius: half,
          borderWidth: stroke,
          borderColor: Colors.orangeSoft,
        }}
      />
      {/* Fill - show/hide semicircle segments */}
      {pct > 0 && (
        <View
          style={{
            position: "absolute",
            width: size,
            height: size,
            borderRadius: half,
            borderWidth: stroke,
            borderColor: Colors.orange,
            borderTopColor: pct < 25 ? Colors.orangeSoft : Colors.orange,
            borderRightColor: pct < 50 ? Colors.orangeSoft : Colors.orange,
            borderBottomColor: pct < 75 ? Colors.orangeSoft : Colors.orange,
            borderLeftColor: pct < 100 ? Colors.orangeSoft : Colors.orange,
            transform: [{ rotate: "-90deg" }],
          }}
        />
      )}
      <Text style={{ fontFamily: Fonts.headingBold, fontSize: size * 0.21, color: Colors.primary }}>
        {Math.round(shown)}%
      </Text>
    </View>
  );
}

export default function ProgressRing({ percent = 0, size = 104, stroke = 10, label }) {
  const shown = useCountUp(percent);
  const Ring = Platform.OS === "web" ? WebRing : NativeRing;
  return (
    <View
      style={{ width: size, height: size, alignItems: "center", justifyContent: "center" }}
      accessibilityRole="progressbar"
      accessibilityLabel={label || `${Math.round(percent)}%`}
      accessibilityValue={{ min: 0, max: 100, now: Math.round(percent) }}
    >
      <Ring percent={percent} size={size} stroke={stroke} shown={shown} />
    </View>
  );
}
