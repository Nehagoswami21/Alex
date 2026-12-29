export function analyzeVideoFrame(videoEl, canvasEl, prevCentroid = null) {
  if (!videoEl || !canvasEl || videoEl.readyState < 2 || !videoEl.videoWidth) {
    return null;
  }

  const w = 96;
  const h = 72;
  canvasEl.width = w;
  canvasEl.height = h;
  const ctx = canvasEl.getContext('2d', { willReadFrequently: true });
  if (!ctx) return null;

  ctx.drawImage(videoEl, 0, 0, w, h);
  const { data } = ctx.getImageData(0, 0, w, h);

  let totalLum = 0;
  let centerLum = 0;
  let centerPixels = 0;
  let fgWeightSum = 0;
  let weightedX = 0;
  let weightedY = 0;
  let leftMass = 0;
  let rightMass = 0;

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const idx = (y * w + x) * 4;
      const r = data[idx];
      const g = data[idx + 1];
      const b = data[idx + 2];
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;
      totalLum += lum;

      const inCenter = x >= 24 && x <= 72 && y >= 10 && y <= 56;
      if (inCenter) {
        centerLum += lum;
        centerPixels += 1;
      }

      // Skin-tone / subject prominence heuristic in upper-center zone
      const isWarmSubject = r > 70 && r > g * 1.04 && g >= b * 0.92;
      const wFactor = isWarmSubject ? 2.5 : inCenter && lum > 55 && lum < 230 ? 0.6 : 0;

      if (wFactor > 0) {
        fgWeightSum += wFactor;
        weightedX += (x / w) * wFactor;
        weightedY += (y / h) * wFactor;
      }

      if (y >= Math.floor(h * 0.55) && lum > 40) {
        if (x < w / 2) leftMass += 1;
        else rightMass += 1;
      }
    }
  }

  const avgLum = totalLum / (w * h);
  const avgCenterLum = centerPixels ? centerLum / centerPixels : avgLum;

  // Lighting score: rewards natural frontal light (95-185), penalizes very dark or harsh backlight
  let lighting_score = 92;
  if (avgCenterLum < 55) lighting_score = Math.max(25, Math.round(30 + avgCenterLum));
  else if (avgCenterLum < 85) lighting_score = Math.round(62 + ((avgCenterLum - 55) / 30) * 24);
  else if (avgCenterLum > 225) lighting_score = 68;
  if (avgLum - avgCenterLum > 42) {
    // Strong backlight behind user
    lighting_score = Math.max(38, lighting_score - 22);
  }

  const cx = fgWeightSum > 0 ? weightedX / fgWeightSum : 0.5;
  const cy = fgWeightSum > 0 ? weightedY / fgWeightSum : 0.42;

  const horizOffset = Math.abs(cx - 0.5);
  // Ideal eye/head centroid sits between 0.28 and 0.50 vertically
  const vertOffset = cy < 0.26 ? 0.26 - cy : cy > 0.52 ? cy - 0.52 : 0;
  const framing_score = Math.max(
    30,
    Math.min(100, Math.round(98 - horizOffset * 150 - vertOffset * 130))
  );

  const shoulderImbalance = Math.abs(leftMass - rightMass) / Math.max(1, leftMass + rightMass);
  const motionDelta = prevCentroid
    ? Math.hypot(cx - prevCentroid.x, cy - prevCentroid.y)
    : 0;
  const presenceLow = fgWeightSum < 35 || avgCenterLum < 20;

  let posture_score = Math.max(
    35,
    Math.min(
      100,
      Math.round(96 - shoulderImbalance * 75 - vertOffset * 120 - Math.min(0.15, motionDelta) * 90)
    )
  );
  let adjFraming = framing_score;
  if (presenceLow) {
    posture_score = Math.min(posture_score, 42);
    adjFraming = Math.min(adjFraming, 38);
  }

  let status_hint = 'Great posture & eye-level framing';
  if (presenceLow) {
    status_hint = 'Subject unclear/away — sit centered in front of the camera';
  } else if (lighting_score < 60) {
    status_hint = 'Low / backlit lighting — face a soft light source';
  } else if (horizOffset > 0.14) {
    status_hint = 'Center yourself horizontally in the camera frame';
  } else if (cy > 0.55) {
    status_hint = 'Sit taller or raise laptop so webcam sits at eye level';
  } else if (cy < 0.24) {
    status_hint = 'Step slightly back so top headroom stays balanced';
  } else if (shoulderImbalance > 0.24) {
    status_hint = 'Square your shoulders evenly toward the camera';
  } else if (motionDelta > 0.08) {
    status_hint = 'Stay calm and steady while explaining trade-offs';
  }

  return {
    lighting_score,
    framing_score: adjFraming,
    posture_score,
    status_hint,
    centroid: { x: cx, y: cy },
  };
}

const FILLER_REGEX = /\b(um+|uh+|like|basically|actually|literally|sort of|kind of|you know)\b/gi;

export function analyzeSpeakingDelivery(transcriptText, elapsedMs) {
  const words = (transcriptText || '').trim().split(/\s+/).filter(Boolean).length;
  if (!words) return null;
  const minutes = Math.max(0.15, (elapsedMs || 5000) / 60000);
  const wpm = Math.min(240, Math.round(words / minutes));
  const fillerMatches = (transcriptText || '').match(FILLER_REGEX) || [];
  return {
    words,
    wpm,
    filler_count: fillerMatches.length,
  };
}

export function buildProctoringReport({
  samples = [],
  speechSamples = [],
  tabSwitches = 0,
  cameraEnabled = false,
  proctoredMode = false,
}) {
  const count = samples.length;
  const avg = (key, fallback) =>
    count ? Math.round(samples.reduce((sum, s) => sum + (s[key] || 0), 0) / count) : fallback;

  const posture_score = count ? avg('posture_score', 0) : null;
  const framing_score = count ? avg('framing_score', 0) : null;
  const lighting_score = count ? avg('lighting_score', 0) : null;
  const focus_score = Math.max(25, Math.min(100, 100 - tabSwitches * 15));

  const speechCount = speechSamples.length;
  const speaking_wpm = speechCount
    ? Math.round(speechSamples.reduce((sum, s) => sum + (s.wpm || 0), 0) / speechCount)
    : null;
  const filler_count = speechCount
    ? speechSamples.reduce((sum, s) => sum + (s.filler_count || 0), 0)
    : 0;

  const suggestions = [];

  if (!cameraEnabled || count === 0) {
    suggestions.push({
      category: 'Camera Posture Setup',
      severity: 'improve',
      title: 'Enable webcam on your next proctored loop',
      detail:
        'Turning on the on-device camera lets Alex score your eye-level laptop height, shoulder alignment, and lighting stability in real time.',
    });
    suggestions.push({
      category: 'Sitting Posture Checklist',
      severity: 'good',
      title: 'Eye-level lens + rule of thirds headroom',
      detail:
        'Prop your laptop so the lens aligns with eye level (avoid looking downward), keep shoulders relaxed and square, and leave ~15% headroom.',
    });
  } else {
    if (posture_score >= 80) {
      suggestions.push({
        category: 'Sitting Posture & Alignment',
        severity: 'good',
        title: `Strong upright posture (${posture_score}%)`,
        detail:
          'You maintained steady upper-body composure and balanced shoulder symmetry throughout your technical explanations.',
      });
    } else {
      suggestions.push({
        category: 'Sitting Posture & Alignment',
        severity: 'improve',
        title: `Stabilize posture & sit upright (${posture_score}%)`,
        detail:
          'Keep both feet flat, sit back so your spine stays neutral, and avoid leaning sideways or fidgeting while debugging aloud.',
      });
    }

    if (framing_score >= 80) {
      suggestions.push({
        category: 'Camera Framing & Eye Level',
        severity: 'good',
        title: `Balanced eye-level framing (${framing_score}%)`,
        detail:
          'Your face remained well-centered in the upper-third of the frame, creating natural virtual eye contact.',
      });
    } else {
      suggestions.push({
        category: 'Camera Framing & Eye Level',
        severity: 'improve',
        title: `Adjust laptop height & centering (${framing_score}%)`,
        detail:
          'Raise your laptop on a stand or books so the camera is at eye level, sit arm’s length away, and stay centered horizontally.',
      });
    }

    if (lighting_score >= 75) {
      suggestions.push({
        category: 'Lighting & Clarity',
        severity: 'good',
        title: `Clear frontal lighting (${lighting_score}%)`,
        detail: 'Consistent ambient illumination kept your facial expressions clear and readable.',
      });
    } else {
      suggestions.push({
        category: 'Lighting & Clarity',
        severity: 'improve',
        title: `Improve front lighting (${lighting_score}%)`,
        detail:
          'Avoid sitting with a bright window directly behind you; place a desk lamp or natural window light in front of your face.',
      });
    }
  }

  if (tabSwitches === 0) {
    suggestions.push({
      category: 'Proctoring Integrity & Focus',
      severity: 'good',
      title: '100% window focus maintained (0 tab switches)',
      detail: 'Zero context switches away from the interview workspace during your session.',
    });
  } else {
    suggestions.push({
      category: 'Proctoring Integrity & Focus',
      severity: 'improve',
      title: `Detected ${tabSwitches} tab/window switch${tabSwitches > 1 ? 'es' : ''}`,
      detail:
        'In live AI-proctored screens, leaving the interview tab flags potential external lookup. Keep your gaze & editor notes inside the interview room.',
    });
  }

  if (speechCount > 0) {
    if (speaking_wpm > 165) {
      suggestions.push({
        category: 'Voice Pace & Clarity',
        severity: 'improve',
        title: `Speaking pace fast (~${speaking_wpm} WPM · ${filler_count} fillers)`,
        detail:
          'Slow slightly toward 120–150 WPM and pause briefly after key trade-offs so interviewers can follow complex architecture points.',
      });
    } else {
      suggestions.push({
        category: 'Voice Pace & Clarity',
        severity: 'good',
        title: `Composed vocal pace (~${speaking_wpm} WPM · ${filler_count} fillers)`,
        detail: 'Clear verbal cadence with low filler word density during spoken answers.',
      });
    }
  }

  return {
    proctored_mode: Boolean(proctoredMode || cameraEnabled),
    camera_enabled: Boolean(cameraEnabled && count > 0),
    sample_count: count,
    posture_score,
    framing_score,
    lighting_score,
    focus_score,
    tab_switches: tabSwitches,
    speaking_wpm,
    filler_count,
    speech_samples: speechCount,
    suggestions,
  };
}
