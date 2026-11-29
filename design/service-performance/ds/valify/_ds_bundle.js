/* @ds-bundle: {"format":3,"namespace":"ValifyDesignSystem_336d4f","components":[],"sourceHashes":{"components.jsx":"454adae567f4","design-canvas.jsx":"862a6db59c7c","desktop-screens-a.jsx":"729bf4a9c5cb","desktop-screens-b.jsx":"a32615c7fbbb","desktop-shell.jsx":"30835fba2221","pill-states.jsx":"65d606f5989a","screens-liveness.jsx":"4ddc5114632a","screens-outcomes.jsx":"ddf3c38da189","screens-preflight.jsx":"31bf1c522398"},"inlinedExternals":[],"unexposedExports":[]} */

(() => {

const __ds_ns = (window.ValifyDesignSystem_336d4f = window.ValifyDesignSystem_336d4f || {});

const __ds_scope = {};

(__ds_ns.__errors = __ds_ns.__errors || []);

// components.jsx
try { (() => {
function _extends() { return _extends = Object.assign ? Object.assign.bind() : function (n) { for (var e = 1; e < arguments.length; e++) { var t = arguments[e]; for (var r in t) ({}).hasOwnProperty.call(t, r) && (n[r] = t[r]); } return n; }, _extends.apply(null, arguments); }
/* global React */
const {
  useState,
  useEffect
} = React;

// ============================================================
// Phone shell - 380×820 mobile canvas with status bar + safe area
// ============================================================
window.Phone = function Phone({
  children,
  label,
  dir = "ltr",
  bg = "white"
}) {
  const bgMap = {
    white: "var(--white)",
    surface: "var(--surface)",
    navy: "var(--navy)",
    camera: "#1a1f24"
  };
  return /*#__PURE__*/React.createElement("div", {
    "data-screen-label": label,
    dir: dir,
    style: {
      width: 380,
      height: 820,
      borderRadius: 38,
      background: bgMap[bg] || bgMap.white,
      boxShadow: "0 1px 0 var(--gray-200), 0 24px 60px rgba(17,24,39,.08), 0 4px 12px rgba(17,24,39,.04)",
      overflow: "hidden",
      position: "relative",
      fontFamily: "var(--font-display)",
      color: "var(--gray-900)",
      display: "flex",
      flexDirection: "column"
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      height: 44,
      flexShrink: 0,
      padding: "0 24px",
      display: "flex",
      alignItems: "flex-end",
      justifyContent: "space-between",
      paddingBottom: 6,
      fontSize: 13,
      fontWeight: 600,
      color: bg === "navy" || bg === "camera" ? "var(--white)" : "var(--gray-900)"
    }
  }, /*#__PURE__*/React.createElement("span", null, "9:41"), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      gap: 6,
      alignItems: "center",
      opacity: .9
    }
  }, /*#__PURE__*/React.createElement(SignalGlyph, {
    dark: bg !== "navy" && bg !== "camera"
  }), /*#__PURE__*/React.createElement(WifiGlyph, {
    dark: bg !== "navy" && bg !== "camera"
  }), /*#__PURE__*/React.createElement(BatteryGlyph, {
    dark: bg !== "navy" && bg !== "camera"
  }))), /*#__PURE__*/React.createElement("div", {
    style: {
      flex: 1,
      display: "flex",
      flexDirection: "column",
      minHeight: 0
    }
  }, children));
};
function SignalGlyph({
  dark
}) {
  const c = dark ? "#111" : "#fff";
  return /*#__PURE__*/React.createElement("svg", {
    width: "16",
    height: "10",
    viewBox: "0 0 16 10",
    fill: c
  }, /*#__PURE__*/React.createElement("rect", {
    x: "0",
    y: "7",
    width: "3",
    height: "3",
    rx: ".5"
  }), /*#__PURE__*/React.createElement("rect", {
    x: "4.5",
    y: "5",
    width: "3",
    height: "5",
    rx: ".5"
  }), /*#__PURE__*/React.createElement("rect", {
    x: "9",
    y: "3",
    width: "3",
    height: "7",
    rx: ".5"
  }), /*#__PURE__*/React.createElement("rect", {
    x: "13",
    y: "0",
    width: "3",
    height: "10",
    rx: ".5"
  }));
}
function WifiGlyph({
  dark
}) {
  const c = dark ? "#111" : "#fff";
  return /*#__PURE__*/React.createElement("svg", {
    width: "14",
    height: "10",
    viewBox: "0 0 14 10",
    fill: "none",
    stroke: c,
    strokeWidth: "1.4",
    strokeLinecap: "round"
  }, /*#__PURE__*/React.createElement("path", {
    d: "M1 3.5 Q7 -1 13 3.5"
  }), /*#__PURE__*/React.createElement("path", {
    d: "M3 5.5 Q7 2.5 11 5.5"
  }), /*#__PURE__*/React.createElement("path", {
    d: "M5 7.5 Q7 6.5 9 7.5"
  }), /*#__PURE__*/React.createElement("circle", {
    cx: "7",
    cy: "9",
    r: ".6",
    fill: c
  }));
}
function BatteryGlyph({
  dark
}) {
  const c = dark ? "#111" : "#fff";
  return /*#__PURE__*/React.createElement("svg", {
    width: "24",
    height: "11",
    viewBox: "0 0 24 11"
  }, /*#__PURE__*/React.createElement("rect", {
    x: ".5",
    y: ".5",
    width: "20",
    height: "10",
    rx: "2.5",
    fill: "none",
    stroke: c,
    strokeOpacity: ".5"
  }), /*#__PURE__*/React.createElement("rect", {
    x: "21.5",
    y: "3.5",
    width: "1.5",
    height: "4",
    rx: ".5",
    fill: c,
    fillOpacity: ".5"
  }), /*#__PURE__*/React.createElement("rect", {
    x: "2",
    y: "2",
    width: "16",
    height: "7",
    rx: "1.5",
    fill: c
  }));
}

// ============================================================
// Top app bar: language toggle + optional back
// ============================================================
window.TopBar = function TopBar({
  dark = false
}) {
  const fg = dark ? "var(--white)" : "var(--gray-900)";
  const muted = dark ? "rgba(255,255,255,.6)" : "var(--gray-500)";
  return /*#__PURE__*/React.createElement("div", {
    style: {
      padding: "12px 20px",
      display: "flex",
      alignItems: "center",
      justifyContent: "space-between",
      flexShrink: 0
    }
  }, /*#__PURE__*/React.createElement("img", {
    src: typeof window !== 'undefined' && window.__resources && window.__resources.logoOriginal || "assets/logos/logo-original.png",
    alt: "Valify",
    style: {
      height: 22,
      width: "auto",
      display: "block",
      filter: dark ? "brightness(0) invert(1)" : "none"
    }
  }), /*#__PURE__*/React.createElement("button", {
    style: {
      background: "transparent",
      border: "1px solid " + (dark ? "rgba(255,255,255,.18)" : "var(--gray-200)"),
      color: muted,
      fontFamily: "inherit",
      fontSize: 12,
      fontWeight: 500,
      padding: "6px 10px",
      borderRadius: 999,
      cursor: "pointer",
      letterSpacing: ".02em"
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      color: fg
    }
  }, "EN"), /*#__PURE__*/React.createElement("span", {
    style: {
      margin: "0 6px",
      opacity: .4
    }
  }, "|"), /*#__PURE__*/React.createElement("span", null, "\u0639\u0631\u0628\u064A")));
};
function ValifyMiniMark({
  dark
}) {
  const v = dark ? "var(--teal)" : "var(--teal)";
  const w = dark ? "var(--white)" : "var(--navy)";
  return /*#__PURE__*/React.createElement("svg", {
    width: "64",
    height: "22",
    viewBox: "0 0 1215 439"
  }, /*#__PURE__*/React.createElement("g", {
    fill: v
  }, /*#__PURE__*/React.createElement("polygon", {
    points: "97,1 388,1 535,438"
  }), /*#__PURE__*/React.createElement("polygon", {
    points: "826,1 1118,1 535,438"
  })), /*#__PURE__*/React.createElement("text", {
    x: "607.5",
    y: "299",
    textAnchor: "middle",
    fontFamily: "Montserrat, sans-serif",
    fontWeight: "800",
    fontSize: "232",
    fill: w,
    textLength: "1213",
    lengthAdjust: "spacingAndGlyphs"
  }, "VALIFY"));
}

// ============================================================
// Step indicator: shows Step N of 2 with Document scan + Photo check.
// (Liveness + Face Match are merged into one user-facing step called
// "Photo check" — the two backend services still run, but the user
// only sees one step.)
// ============================================================
window.StepIndicator = function StepIndicator({
  active,
  status = {}
}) {
  const s = {
    1: status[1] || (active > 1 ? "complete" : active === 1 ? "active" : "pending"),
    2: status[2] || (active > 2 ? "complete" : active === 2 ? "active" : "pending")
  };
  const labels = ["Document scan", "Photo check"];
  const labelMap = {
    1: "Step 1 of 2",
    2: "Step 2 of 2"
  };
  return /*#__PURE__*/React.createElement("div", {
    style: {
      padding: "8px 20px 16px",
      display: "flex",
      flexDirection: "column",
      gap: 8
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      alignItems: "center",
      justifyContent: "space-between"
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      fontSize: 11,
      fontWeight: 600,
      color: "var(--gray-500)",
      letterSpacing: ".08em",
      textTransform: "uppercase"
    }
  }, labelMap[active] || ""), /*#__PURE__*/React.createElement("span", {
    style: {
      fontSize: 13,
      fontWeight: 600,
      color: "var(--navy)"
    }
  }, labels[active - 1])), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      gap: 6
    }
  }, [1, 2].map(n => /*#__PURE__*/React.createElement(StepBar, {
    key: n,
    status: s[n]
  }))));
};
function StepBar({
  status
}) {
  const colors = {
    complete: "var(--teal)",
    active: "var(--navy)",
    pending: "var(--gray-200)",
    failed: "var(--danger)"
  };
  return /*#__PURE__*/React.createElement("div", {
    style: {
      flex: 1,
      height: 4,
      borderRadius: 4,
      background: colors[status] || colors.pending,
      position: "relative",
      overflow: "hidden"
    }
  }, status === "active" && /*#__PURE__*/React.createElement("div", {
    style: {
      position: "absolute",
      inset: 0,
      background: "linear-gradient(90deg, transparent, rgba(255,255,255,.5), transparent)",
      animation: "shimmer 1.4s linear infinite"
    }
  }));
}

// ============================================================
// Buttons
// ============================================================
window.Button = function Button({
  children,
  variant = "primary",
  size = "lg",
  icon,
  ...p
}) {
  const sizes = {
    lg: {
      padding: "16px 20px",
      fontSize: 15,
      minHeight: 52
    },
    md: {
      padding: "12px 16px",
      fontSize: 14,
      minHeight: 44
    }
  };
  const variants = {
    primary: {
      background: "var(--navy)",
      color: "var(--white)",
      border: "1px solid var(--navy)"
    },
    secondary: {
      background: "var(--white)",
      color: "var(--navy)",
      border: "1px solid var(--gray-300)"
    },
    ghost: {
      background: "transparent",
      color: "var(--navy)",
      border: "1px solid transparent"
    },
    danger: {
      background: "var(--danger)",
      color: "var(--white)",
      border: "1px solid var(--danger)"
    }
  };
  return /*#__PURE__*/React.createElement("button", _extends({}, p, {
    style: {
      ...sizes[size],
      ...variants[variant],
      width: "100%",
      borderRadius: 14,
      fontFamily: "inherit",
      fontWeight: 600,
      cursor: "pointer",
      display: "inline-flex",
      alignItems: "center",
      justifyContent: "center",
      gap: 8,
      ...p.style,
      opacity: "1"
    }
  }), icon, children);
};

// ============================================================
// Pill (used as time estimate, viewfinder hint, status badge)
// ============================================================
window.Pill = function Pill({
  children,
  tone = "neutral",
  icon,
  size = "md"
}) {
  const tones = {
    neutral: {
      bg: "var(--gray-100)",
      fg: "var(--gray-700)"
    },
    teal: {
      bg: "var(--teal-50)",
      fg: "var(--navy)"
    },
    success: {
      bg: "var(--success-50)",
      fg: "#047857"
    },
    warning: {
      bg: "var(--warning-50)",
      fg: "#92400E"
    },
    danger: {
      bg: "var(--danger-50)",
      fg: "#991B1B"
    },
    dark: {
      bg: "rgba(255,255,255,.18)",
      fg: "var(--white)"
    },
    success_solid: {
      bg: "var(--success)",
      fg: "var(--white)"
    }
  };
  const t = tones[tone] || tones.neutral;
  const sizes = {
    sm: {
      padding: "4px 10px",
      fontSize: 11
    },
    md: {
      padding: "6px 12px",
      fontSize: 12
    },
    lg: {
      padding: "8px 14px",
      fontSize: 13
    }
  };
  return /*#__PURE__*/React.createElement("span", {
    style: {
      display: "inline-flex",
      alignItems: "center",
      gap: 6,
      borderRadius: 999,
      fontWeight: 600,
      lineHeight: 1.2,
      background: t.bg,
      color: t.fg,
      ...sizes[size]
    }
  }, icon, children);
};

// ============================================================
// Help box (used in many failure / instruction screens)
// ============================================================
window.HelpBox = function HelpBox({
  title,
  items = [],
  tone = "neutral"
}) {
  const tones = {
    neutral: "var(--gray-50)",
    warning: "var(--warning-50)",
    danger: "var(--danger-50)",
    info: "var(--info-50)"
  };
  return /*#__PURE__*/React.createElement("div", {
    style: {
      background: tones[tone] || tones.neutral,
      borderRadius: 14,
      padding: "16px 16px",
      display: "flex",
      flexDirection: "column",
      gap: 10
    }
  }, title && /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 13,
      fontWeight: 600,
      color: "var(--navy)"
    }
  }, title), /*#__PURE__*/React.createElement("ul", {
    style: {
      margin: 0,
      padding: 0,
      listStyle: "none",
      display: "flex",
      flexDirection: "column",
      gap: 8
    }
  }, items.map((t, i) => /*#__PURE__*/React.createElement("li", {
    key: i,
    style: {
      display: "flex",
      gap: 10,
      fontSize: 13,
      lineHeight: 1.4,
      color: "var(--gray-700)"
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      flexShrink: 0,
      marginTop: 6,
      width: 4,
      height: 4,
      borderRadius: 4,
      background: "var(--gray-400)"
    }
  }), /*#__PURE__*/React.createElement("span", null, t)))));
};

// ============================================================
// Audit footer
// ============================================================
window.AuditFooter = function AuditFooter({
  code
}) {
  return /*#__PURE__*/React.createElement("div", {
    style: {
      padding: "12px 20px 20px",
      fontFamily: "var(--font-mono)",
      fontSize: 10,
      letterSpacing: ".02em",
      color: "var(--gray-400)",
      textAlign: "center",
      flexShrink: 0
    }
  }, "FRA-licensed eKYC OSP / Decree 141 of 2023", code && /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("br", null), "ref ", code));
};

// ============================================================
// Result icon container (used by success / fail / info screens)
// ============================================================
window.ResultIcon = function ResultIcon({
  tone = "success"
}) {
  const map = {
    success: {
      ring: "var(--success-50)",
      color: "var(--success)",
      glyph: "check"
    },
    warning: {
      ring: "var(--warning-50)",
      color: "var(--warning)",
      glyph: "exclaim"
    },
    danger: {
      ring: "var(--danger-50)",
      color: "var(--danger)",
      glyph: "x"
    },
    info: {
      ring: "var(--info-50)",
      color: "var(--info)",
      glyph: "info"
    },
    neutral: {
      ring: "var(--gray-100)",
      color: "var(--gray-500)",
      glyph: "face"
    },
    clock: {
      ring: "var(--gray-100)",
      color: "var(--gray-700)",
      glyph: "clock"
    }
  };
  const t = map[tone];
  return /*#__PURE__*/React.createElement("div", {
    style: {
      width: 88,
      height: 88,
      borderRadius: 999,
      background: t.ring,
      display: "grid",
      placeItems: "center",
      margin: "0 auto"
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      width: 56,
      height: 56,
      borderRadius: 999,
      background: tone === "success" ? "var(--success)" : tone === "danger" ? "var(--danger)" : tone === "warning" ? "var(--warning)" : tone === "info" ? "var(--info)" : "var(--white)",
      display: "grid",
      placeItems: "center",
      border: tone === "neutral" || tone === "clock" ? "1.5px solid var(--gray-300)" : "none"
    }
  }, /*#__PURE__*/React.createElement(Glyph, {
    name: t.glyph,
    color: tone === "neutral" || tone === "clock" ? t.color : "var(--white)"
  })));
};
function Glyph({
  name,
  color = "currentColor",
  size = 28
}) {
  const common = {
    width: size,
    height: size,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: color,
    strokeWidth: 2.2,
    strokeLinecap: "round",
    strokeLinejoin: "round"
  };
  switch (name) {
    case "check":
      return /*#__PURE__*/React.createElement("svg", common, /*#__PURE__*/React.createElement("path", {
        d: "M5 12.5 10 17.5 19 7.5"
      }));
    case "x":
      return /*#__PURE__*/React.createElement("svg", common, /*#__PURE__*/React.createElement("path", {
        d: "M7 7l10 10M17 7L7 17"
      }));
    case "exclaim":
      return /*#__PURE__*/React.createElement("svg", common, /*#__PURE__*/React.createElement("path", {
        d: "M12 6v8"
      }), /*#__PURE__*/React.createElement("circle", {
        cx: "12",
        cy: "18",
        r: ".5",
        fill: color
      }));
    case "info":
      return /*#__PURE__*/React.createElement("svg", common, /*#__PURE__*/React.createElement("circle", {
        cx: "12",
        cy: "8",
        r: ".6",
        fill: color
      }), /*#__PURE__*/React.createElement("path", {
        d: "M12 12v6"
      }));
    case "face":
      return /*#__PURE__*/React.createElement("svg", common, /*#__PURE__*/React.createElement("ellipse", {
        cx: "12",
        cy: "12",
        rx: "6",
        ry: "8"
      }), /*#__PURE__*/React.createElement("circle", {
        cx: "9.5",
        cy: "11",
        r: ".6",
        fill: color
      }), /*#__PURE__*/React.createElement("circle", {
        cx: "14.5",
        cy: "11",
        r: ".6",
        fill: color
      }));
    case "clock":
      return /*#__PURE__*/React.createElement("svg", common, /*#__PURE__*/React.createElement("circle", {
        cx: "12",
        cy: "12",
        r: "8"
      }), /*#__PURE__*/React.createElement("path", {
        d: "M12 8v4l3 2"
      }));
    default:
      return null;
  }
}
window.Glyph = Glyph;

// ============================================================
// Photo tile (for face match loader / preview)
// ============================================================
window.PhotoTile = function PhotoTile({
  kind = "selfie",
  label,
  size = 96,
  pulse = false
}) {
  const inner = kind === "selfie" ? /*#__PURE__*/React.createElement(SelfiePlaceholder, null) : /*#__PURE__*/React.createElement(IDPlaceholder, null);
  return /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      flexDirection: "column",
      gap: 8,
      alignItems: "center"
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      width: size,
      height: size * 1.25,
      borderRadius: 14,
      overflow: "hidden",
      background: "var(--gray-100)",
      boxShadow: pulse ? "0 0 0 3px var(--teal)" : "0 0 0 1px var(--gray-200)",
      transition: "box-shadow .3s"
    }
  }, inner), label && /*#__PURE__*/React.createElement("span", {
    style: {
      fontSize: 11,
      color: "var(--gray-500)",
      fontWeight: 500,
      letterSpacing: ".04em",
      textTransform: "uppercase"
    }
  }, label));
};
function SelfiePlaceholder() {
  return /*#__PURE__*/React.createElement("svg", {
    width: "100%",
    height: "100%",
    viewBox: "0 0 80 100",
    preserveAspectRatio: "xMidYMid slice"
  }, /*#__PURE__*/React.createElement("rect", {
    width: "80",
    height: "100",
    fill: "#dbe6ea"
  }), /*#__PURE__*/React.createElement("circle", {
    cx: "40",
    cy: "38",
    r: "14",
    fill: "#a9bfc9"
  }), /*#__PURE__*/React.createElement("path", {
    d: "M14 100 Q14 64 40 64 Q66 64 66 100 Z",
    fill: "#a9bfc9"
  }));
}
function IDPlaceholder() {
  return /*#__PURE__*/React.createElement("svg", {
    width: "100%",
    height: "100%",
    viewBox: "0 0 80 100",
    preserveAspectRatio: "xMidYMid slice"
  }, /*#__PURE__*/React.createElement("rect", {
    width: "80",
    height: "100",
    fill: "#eef1f4"
  }), /*#__PURE__*/React.createElement("rect", {
    x: "6",
    y: "6",
    width: "68",
    height: "88",
    rx: "5",
    fill: "#fff",
    stroke: "#cbd5dc",
    strokeWidth: ".8"
  }), /*#__PURE__*/React.createElement("circle", {
    cx: "22",
    cy: "34",
    r: "9",
    fill: "#a9bfc9"
  }), /*#__PURE__*/React.createElement("path", {
    d: "M10 60 Q10 47 22 47 Q34 47 34 60 Z",
    fill: "#a9bfc9"
  }), /*#__PURE__*/React.createElement("rect", {
    x: "40",
    y: "22",
    width: "28",
    height: "3",
    rx: "1",
    fill: "#c7d0d9"
  }), /*#__PURE__*/React.createElement("rect", {
    x: "40",
    y: "29",
    width: "22",
    height: "2.5",
    rx: "1",
    fill: "#dde3eb"
  }), /*#__PURE__*/React.createElement("rect", {
    x: "40",
    y: "36",
    width: "24",
    height: "2.5",
    rx: "1",
    fill: "#dde3eb"
  }), /*#__PURE__*/React.createElement("rect", {
    x: "10",
    y: "74",
    width: "58",
    height: "2.5",
    rx: "1",
    fill: "#dde3eb"
  }), /*#__PURE__*/React.createElement("rect", {
    x: "10",
    y: "80",
    width: "40",
    height: "2.5",
    rx: "1",
    fill: "#dde3eb"
  }));
}

// ============================================================
// Vertical service checklist (used in loader 2 and outcomes)
// ============================================================
window.ServiceList = function ServiceList({
  items
}) {
  // items: [{label, status: "done"|"active"|"pending"|"failed"}]
  return /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      flexDirection: "column",
      gap: 10
    }
  }, items.map((it, i) => /*#__PURE__*/React.createElement("div", {
    key: i,
    style: {
      display: "flex",
      alignItems: "center",
      gap: 12,
      padding: "12px 14px",
      background: it.status === "active" ? "var(--teal-50)" : "var(--gray-50)",
      borderRadius: 12,
      border: it.status === "active" ? "1px solid var(--teal)" : "1px solid transparent"
    }
  }, /*#__PURE__*/React.createElement(ServiceDot, {
    status: it.status
  }), /*#__PURE__*/React.createElement("span", {
    style: {
      flex: 1,
      fontSize: 14,
      fontWeight: 500,
      color: "var(--navy)"
    }
  }, it.label), it.status === "active" && /*#__PURE__*/React.createElement("span", {
    style: {
      fontSize: 11,
      color: "var(--teal-600)",
      fontWeight: 600
    }
  }, "RUNNING"))));
};
function ServiceDot({
  status
}) {
  if (status === "done") return /*#__PURE__*/React.createElement("div", {
    style: {
      width: 24,
      height: 24,
      borderRadius: 999,
      background: "var(--success)",
      display: "grid",
      placeItems: "center"
    }
  }, /*#__PURE__*/React.createElement(Glyph, {
    name: "check",
    color: "#fff",
    size: 14
  }));
  if (status === "failed") return /*#__PURE__*/React.createElement("div", {
    style: {
      width: 24,
      height: 24,
      borderRadius: 999,
      background: "var(--danger)",
      display: "grid",
      placeItems: "center"
    }
  }, /*#__PURE__*/React.createElement(Glyph, {
    name: "x",
    color: "#fff",
    size: 14
  }));
  if (status === "active") return /*#__PURE__*/React.createElement("div", {
    style: {
      width: 24,
      height: 24,
      borderRadius: 999,
      background: "var(--teal)",
      display: "grid",
      placeItems: "center",
      position: "relative"
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      position: "absolute",
      inset: -4,
      borderRadius: 999,
      border: "2px solid var(--teal)",
      opacity: .5,
      animation: "pulse 1.6s ease-out infinite"
    }
  }), /*#__PURE__*/React.createElement("div", {
    style: {
      width: 8,
      height: 8,
      borderRadius: 999,
      background: "#fff"
    }
  }));
  return /*#__PURE__*/React.createElement("div", {
    style: {
      width: 24,
      height: 24,
      borderRadius: 999,
      border: "1.5px solid var(--gray-300)",
      background: "#fff"
    }
  });
}

// ============================================================
// Lucide-style outline icons used on pre-check & failure screens
// ============================================================
window.Icon = function Icon({
  name,
  size = 22,
  color = "var(--navy)"
}) {
  const p = {
    width: size,
    height: size,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: color,
    strokeWidth: 1.7,
    strokeLinecap: "round",
    strokeLinejoin: "round"
  };
  switch (name) {
    case "sound":
      return /*#__PURE__*/React.createElement("svg", p, /*#__PURE__*/React.createElement("path", {
        d: "M11 5 6 9H3v6h3l5 4z"
      }), /*#__PURE__*/React.createElement("path", {
        d: "M16 9a4 4 0 0 1 0 6"
      }), /*#__PURE__*/React.createElement("path", {
        d: "M19 6a8 8 0 0 1 0 12"
      }));
    case "glasses":
      return /*#__PURE__*/React.createElement("svg", p, /*#__PURE__*/React.createElement("circle", {
        cx: "6.5",
        cy: "14",
        r: "3.5"
      }), /*#__PURE__*/React.createElement("circle", {
        cx: "17.5",
        cy: "14",
        r: "3.5"
      }), /*#__PURE__*/React.createElement("path", {
        d: "M10 14h4"
      }), /*#__PURE__*/React.createElement("path", {
        d: "M3 11l2-5h3"
      }), /*#__PURE__*/React.createElement("path", {
        d: "M21 11l-2-5h-3"
      }));
    case "headgear":
      return /*#__PURE__*/React.createElement("svg", p, /*#__PURE__*/React.createElement("path", {
        d: "M4 18c0-5 3.5-9 8-9s8 4 8 9"
      }), /*#__PURE__*/React.createElement("path", {
        d: "M3 18h18"
      }), /*#__PURE__*/React.createElement("path", {
        d: "M9 9c0-2 1.5-4 3-4s3 2 3 4"
      }));
    case "headphones":
      return /*#__PURE__*/React.createElement("svg", p, /*#__PURE__*/React.createElement("path", {
        d: "M4 14v-2a8 8 0 0 1 16 0v2"
      }), /*#__PURE__*/React.createElement("rect", {
        x: "3",
        y: "14",
        width: "4",
        height: "6",
        rx: "1.5"
      }), /*#__PURE__*/React.createElement("rect", {
        x: "17",
        y: "14",
        width: "4",
        height: "6",
        rx: "1.5"
      }));
    case "motion":
      return /*#__PURE__*/React.createElement("svg", p, /*#__PURE__*/React.createElement("path", {
        d: "M5 12h4M15 12h4"
      }), /*#__PURE__*/React.createElement("circle", {
        cx: "12",
        cy: "12",
        r: "2"
      }), /*#__PURE__*/React.createElement("path", {
        d: "M12 5v2M12 17v2"
      }));
    case "eye":
      return /*#__PURE__*/React.createElement("svg", p, /*#__PURE__*/React.createElement("path", {
        d: "M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"
      }), /*#__PURE__*/React.createElement("circle", {
        cx: "12",
        cy: "12",
        r: "3"
      }));
    case "mask":
      return /*#__PURE__*/React.createElement("svg", p, /*#__PURE__*/React.createElement("path", {
        d: "M5 9c0-1 1-2 2-2 2 0 3 1 5 1s3-1 5-1c1 0 2 1 2 2v4c0 3-3 5-7 5s-7-2-7-5z"
      }), /*#__PURE__*/React.createElement("path", {
        d: "M8 12h8M9 14.5c.8 1 4.2 1 6 0"
      }));
    case "sun":
      return /*#__PURE__*/React.createElement("svg", p, /*#__PURE__*/React.createElement("circle", {
        cx: "12",
        cy: "12",
        r: "4"
      }), /*#__PURE__*/React.createElement("path", {
        d: "M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M5.6 18.4 7 17M17 7l1.4-1.4"
      }));
    case "face-frame":
      return /*#__PURE__*/React.createElement("svg", p, /*#__PURE__*/React.createElement("path", {
        d: "M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3"
      }), /*#__PURE__*/React.createElement("circle", {
        cx: "12",
        cy: "11",
        r: "3"
      }), /*#__PURE__*/React.createElement("path", {
        d: "M7 17c1-2 3-3 5-3s4 1 5 3"
      }));
    case "camera":
      return /*#__PURE__*/React.createElement("svg", p, /*#__PURE__*/React.createElement("path", {
        d: "M3 7h4l2-2h6l2 2h4v12H3z"
      }), /*#__PURE__*/React.createElement("circle", {
        cx: "12",
        cy: "13",
        r: "4"
      }));
    case "shield":
      return /*#__PURE__*/React.createElement("svg", p, /*#__PURE__*/React.createElement("path", {
        d: "M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6z"
      }), /*#__PURE__*/React.createElement("path", {
        d: "m9 12 2 2 4-4"
      }));
    case "lock":
      return /*#__PURE__*/React.createElement("svg", p, /*#__PURE__*/React.createElement("rect", {
        x: "5",
        y: "11",
        width: "14",
        height: "9",
        rx: "2"
      }), /*#__PURE__*/React.createElement("path", {
        d: "M8 11V8a4 4 0 0 1 8 0v3"
      }));
    case "clock":
      return /*#__PURE__*/React.createElement("svg", p, /*#__PURE__*/React.createElement("circle", {
        cx: "12",
        cy: "12",
        r: "9"
      }), /*#__PURE__*/React.createElement("path", {
        d: "M12 7v5l3 2"
      }));
    case "alert":
      return /*#__PURE__*/React.createElement("svg", p, /*#__PURE__*/React.createElement("path", {
        d: "M12 3 2 21h20Z"
      }), /*#__PURE__*/React.createElement("path", {
        d: "M12 10v4"
      }), /*#__PURE__*/React.createElement("circle", {
        cx: "12",
        cy: "17.5",
        r: ".6",
        fill: color
      }));
    case "help":
      return /*#__PURE__*/React.createElement("svg", p, /*#__PURE__*/React.createElement("circle", {
        cx: "12",
        cy: "12",
        r: "9"
      }), /*#__PURE__*/React.createElement("path", {
        d: "M9.5 9.5a2.5 2.5 0 0 1 5 .5c0 2-2.5 2-2.5 4"
      }), /*#__PURE__*/React.createElement("circle", {
        cx: "12",
        cy: "17",
        r: ".6",
        fill: color
      }));
    case "chevron-right":
      return /*#__PURE__*/React.createElement("svg", p, /*#__PURE__*/React.createElement("path", {
        d: "m9 6 6 6-6 6"
      }));
    case "arrow-right":
      return /*#__PURE__*/React.createElement("svg", p, /*#__PURE__*/React.createElement("path", {
        d: "M5 12h14M13 6l6 6-6 6"
      }));
    case "refresh":
      return /*#__PURE__*/React.createElement("svg", p, /*#__PURE__*/React.createElement("path", {
        d: "M21 12a9 9 0 1 1-3-6.7"
      }), /*#__PURE__*/React.createElement("path", {
        d: "M21 4v5h-5"
      }));
    case "device":
      return /*#__PURE__*/React.createElement("svg", p, /*#__PURE__*/React.createElement("rect", {
        x: "7",
        y: "3",
        width: "10",
        height: "18",
        rx: "2"
      }), /*#__PURE__*/React.createElement("circle", {
        cx: "12",
        cy: "18",
        r: ".6",
        fill: color
      }));
    case "mail":
      return /*#__PURE__*/React.createElement("svg", p, /*#__PURE__*/React.createElement("rect", {
        x: "3",
        y: "5",
        width: "18",
        height: "14",
        rx: "2"
      }), /*#__PURE__*/React.createElement("path", {
        d: "m3 7 9 7 9-7"
      }));
    default:
      return null;
  }
};
})(); } catch (e) { __ds_ns.__errors.push({ path: "components.jsx", error: String((e && e.message) || e) }); }

// design-canvas.jsx
try { (() => {
// DesignCanvas.jsx — Figma-ish design canvas wrapper
// Warm gray grid bg + Sections + Artboards + PostIt notes.
// Artboards are reorderable (grip-drag), deletable, labels/titles are
// inline-editable, and any artboard can be opened in a fullscreen focus
// overlay (←/→/Esc). State persists to a .design-canvas.state.json sidecar
// via the host bridge. No assets, no deps.
//
// Usage:
//   <DesignCanvas>
//     <DCSection id="onboarding" title="Onboarding" subtitle="First-run variants">
//       <DCArtboard id="a" label="A · Dusk" width={260} height={480}>…</DCArtboard>
//       <DCArtboard id="b" label="B · Minimal" width={260} height={480}>…</DCArtboard>
//     </DCSection>
//   </DesignCanvas>

const DC = {
  bg: '#f0eee9',
  grid: 'rgba(0,0,0,0.06)',
  label: 'rgba(60,50,40,0.7)',
  title: 'rgba(40,30,20,0.85)',
  subtitle: 'rgba(60,50,40,0.6)',
  postitBg: '#fef4a8',
  postitText: '#5a4a2a',
  font: '-apple-system, BlinkMacSystemFont, "Segoe UI", system-ui, sans-serif'
};

// One-time CSS injection (classes are dc-prefixed so they don't collide with
// the hosted design's own styles).
if (typeof document !== 'undefined' && !document.getElementById('dc-styles')) {
  const s = document.createElement('style');
  s.id = 'dc-styles';
  s.textContent = ['.dc-editable{cursor:text;outline:none;white-space:nowrap;border-radius:3px;padding:0 2px;margin:0 -2px}', '.dc-editable:focus{background:#fff;box-shadow:0 0 0 1.5px #c96442}', '[data-dc-slot]{transition:transform .18s cubic-bezier(.2,.7,.3,1)}', '[data-dc-slot].dc-dragging{transition:none;z-index:10;pointer-events:none}', '[data-dc-slot].dc-dragging .dc-card{box-shadow:0 12px 40px rgba(0,0,0,.25),0 0 0 2px #c96442;transform:scale(1.02)}',
  // isolation:isolate contains artboard content's z-indexes so a
  // z-indexed child (sticky navbar etc.) can't paint over .dc-header or
  // the .dc-menu popover that drops into the top of the card.
  '.dc-card{isolation:isolate;transition:box-shadow .15s,transform .15s}', '.dc-card *{scrollbar-width:none}', '.dc-card *::-webkit-scrollbar{display:none}',
  // Per-artboard header: grip + label on the left, delete/expand on the
  // right. Single flex row; when the artboard's on-screen width is too
  // narrow for both the label yields (ellipsis, then hidden entirely below
  // ~4ch via the container query) and the buttons stay on the row.
  '.dc-header{position:absolute;bottom:100%;left:-4px;margin-bottom:calc(4px * var(--dc-inv-zoom,1));z-index:2;', '  display:flex;align-items:center;container-type:inline-size}', '.dc-labelrow{display:flex;align-items:center;gap:4px;height:24px;flex:1 1 auto;min-width:0}', '.dc-grip{flex:0 0 auto;cursor:grab;display:flex;align-items:center;padding:5px 4px;border-radius:4px;transition:background .12s,opacity .12s}', '.dc-grip:hover{background:rgba(0,0,0,.08)}', '.dc-grip:active{cursor:grabbing}', '.dc-labeltext{flex:1 1 auto;min-width:0;cursor:pointer;border-radius:4px;padding:3px 6px;', '  display:flex;align-items:center;transition:background .12s;overflow:hidden}',
  // Below ~4ch of label room: hide the label entirely, and drop the grip to
  // hover-only (same reveal rule as .dc-btns) so a narrow header is clean
  // until the card is moused.
  '@container (max-width: 110px){', '  .dc-labeltext{display:none}', '  .dc-grip{opacity:0}', '  [data-dc-slot]:hover .dc-grip{opacity:1}', '}', '.dc-labeltext:hover{background:rgba(0,0,0,.05)}', '.dc-labeltext .dc-editable{overflow:hidden;text-overflow:ellipsis;max-width:100%}', '.dc-labeltext .dc-editable:focus{overflow:visible;text-overflow:clip}', '.dc-btns{flex:0 0 auto;margin-left:auto;display:flex;gap:2px;opacity:0;transition:opacity .12s}', '[data-dc-slot]:hover .dc-btns,.dc-btns:has(.dc-menu){opacity:1}', '.dc-expand,.dc-kebab{width:22px;height:22px;border-radius:5px;border:none;cursor:pointer;padding:0;', '  background:transparent;color:rgba(60,50,40,.7);display:flex;align-items:center;justify-content:center;', '  font:inherit;transition:background .12s,color .12s}', '.dc-expand:hover,.dc-kebab:hover{background:rgba(0,0,0,.06);color:#2a251f}',
  // Slot hosting an open menu floats above later siblings (which otherwise
  // paint on top — same z-index:auto, later DOM order) so the popup isn't
  // clipped by the next card.
  '[data-dc-slot]:has(.dc-menu){z-index:10}', '.dc-menu{position:absolute;top:100%;right:0;margin-top:4px;background:#fff;border-radius:8px;', '  box-shadow:0 8px 28px rgba(0,0,0,.18),0 0 0 1px rgba(0,0,0,.05);padding:4px;min-width:160px;z-index:10}', '.dc-menu button{display:block;width:100%;padding:7px 10px;border:0;background:transparent;', '  border-radius:5px;font-family:inherit;font-size:13px;font-weight:500;line-height:1.2;', '  color:#29261b;cursor:pointer;text-align:left;transition:background .12s;white-space:nowrap}', '.dc-menu button:hover{background:rgba(0,0,0,.05)}', '.dc-menu hr{border:0;border-top:1px solid rgba(0,0,0,.08);margin:4px 2px}', '.dc-menu .dc-danger{color:#c96442}', '.dc-menu .dc-danger:hover{background:rgba(201,100,66,.1)}',
  // Chrome (titles / labels / buttons) counter-scales against the viewport
  // zoom so it stays a constant on-screen size. --dc-inv-zoom is set by
  // DCViewport on every transform update and inherits to all descendants —
  // any overlay inside the world (e.g. a TweaksPanel on an artboard) can use
  // it the same way.
  //
  // The header uses transform:scale (out-of-flow, so layout impact doesn't
  // matter) with its world-space width set to card-width / inv-zoom so that
  // after counter-scaling its on-screen width exactly matches the card's —
  // that's what lets the container query + text-overflow behave against the
  // card's visible edge at every zoom level.
  //
  // The section head uses CSS zoom instead of transform so its layout box
  // grows with the counter-scale, pushing the card row down — otherwise the
  // constant-screen-size title would overflow into the (shrinking) world-
  // space gap and overlap the artboard headers at low zoom.
  '.dc-header{width:calc((100% + 4px) / var(--dc-inv-zoom,1));', '  transform:scale(var(--dc-inv-zoom,1));transform-origin:bottom left}', '.dc-sectionhead{zoom:var(--dc-inv-zoom,1)}'].join('\n');
  document.head.appendChild(s);
}
const DCCtx = React.createContext(null);

// ─────────────────────────────────────────────────────────────
// DesignCanvas — stateful wrapper around the pan/zoom viewport.
// Owns runtime state (per-section order, renamed titles/labels, hidden
// artboards, focused artboard). Order/titles/labels/hidden persist to a
// .design-canvas.state.json
// sidecar next to the HTML. Reads go via plain fetch() so the saved
// arrangement is visible anywhere the HTML + sidecar are served together
// (omelette preview, direct link, downloaded zip). Writes go through the
// host's window.omelette bridge — editing requires the omelette runtime.
// Focus is ephemeral.
// ─────────────────────────────────────────────────────────────
const DC_STATE_FILE = '.design-canvas.state.json';
function DesignCanvas({
  children,
  minScale,
  maxScale,
  style
}) {
  const [state, setState] = React.useState({
    sections: {},
    focus: null
  });
  // Hold rendering until the sidecar read settles so the saved order/titles
  // appear on first paint (no source-order flash). didRead gates writes until
  // the read settles so the empty initial state can't clobber a slow read;
  // skipNextWrite suppresses the one echo-write that would otherwise follow
  // hydration.
  const [ready, setReady] = React.useState(false);
  const didRead = React.useRef(false);
  const skipNextWrite = React.useRef(false);
  React.useEffect(() => {
    let off = false;
    fetch('./' + DC_STATE_FILE).then(r => r.ok ? r.json() : null).then(saved => {
      if (off || !saved || !saved.sections) return;
      skipNextWrite.current = true;
      setState(s => ({
        ...s,
        sections: saved.sections
      }));
    }).catch(() => {}).finally(() => {
      didRead.current = true;
      if (!off) setReady(true);
    });
    const t = setTimeout(() => {
      if (!off) setReady(true);
    }, 150);
    return () => {
      off = true;
      clearTimeout(t);
    };
  }, []);
  React.useEffect(() => {
    if (!didRead.current) return;
    if (skipNextWrite.current) {
      skipNextWrite.current = false;
      return;
    }
    const t = setTimeout(() => {
      window.omelette?.writeFile(DC_STATE_FILE, JSON.stringify({
        sections: state.sections
      })).catch(() => {});
    }, 250);
    return () => clearTimeout(t);
  }, [state.sections]);

  // Build registries synchronously from children so FocusOverlay can read
  // them in the same render. Only direct DCSection > DCArtboard children are
  // walked — wrapping them in other elements opts out of focus/reorder.
  const registry = {}; // slotId -> { sectionId, artboard }
  const sectionMeta = {}; // sectionId -> { title, subtitle, slotIds[] }
  const sectionOrder = [];
  React.Children.forEach(children, sec => {
    if (!sec || sec.type !== DCSection) return;
    const sid = sec.props.id ?? sec.props.title;
    if (!sid) return;
    sectionOrder.push(sid);
    const persisted = state.sections[sid] || {};
    const abs = [];
    React.Children.forEach(sec.props.children, ab => {
      if (!ab || ab.type !== DCArtboard) return;
      const aid = ab.props.id ?? ab.props.label;
      if (aid) abs.push([aid, ab]);
    });
    // hidden is scoped to one source revision — when the agent regenerates
    // (artboard-ID set changes), prior deletes don't apply to new content.
    const srcKey = abs.map(([k]) => k).join('\x1f');
    const hidden = persisted.srcKey === srcKey ? persisted.hidden || [] : [];
    const srcIds = [];
    abs.forEach(([aid, ab]) => {
      if (hidden.includes(aid)) return;
      registry[`${sid}/${aid}`] = {
        sectionId: sid,
        artboard: ab
      };
      srcIds.push(aid);
    });
    const kept = (persisted.order || []).filter(k => srcIds.includes(k));
    sectionMeta[sid] = {
      title: persisted.title ?? sec.props.title,
      subtitle: sec.props.subtitle,
      slotIds: [...kept, ...srcIds.filter(k => !kept.includes(k))]
    };
  });
  const api = React.useMemo(() => ({
    state,
    section: id => state.sections[id] || {},
    patchSection: (id, p) => setState(s => ({
      ...s,
      sections: {
        ...s.sections,
        [id]: {
          ...s.sections[id],
          ...(typeof p === 'function' ? p(s.sections[id] || {}) : p)
        }
      }
    })),
    setFocus: slotId => setState(s => ({
      ...s,
      focus: slotId
    }))
  }), [state]);

  // Esc exits focus; any outside pointerdown commits an in-progress rename.
  React.useEffect(() => {
    const onKey = e => {
      if (e.key === 'Escape') api.setFocus(null);
    };
    const onPd = e => {
      const ae = document.activeElement;
      if (ae && ae.isContentEditable && !ae.contains(e.target)) ae.blur();
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', onPd, true);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('pointerdown', onPd, true);
    };
  }, [api]);
  return /*#__PURE__*/React.createElement(DCCtx.Provider, {
    value: api
  }, /*#__PURE__*/React.createElement(DCViewport, {
    minScale: minScale,
    maxScale: maxScale,
    style: style
  }, ready && children), state.focus && registry[state.focus] && /*#__PURE__*/React.createElement(DCFocusOverlay, {
    entry: registry[state.focus],
    sectionMeta: sectionMeta,
    sectionOrder: sectionOrder
  }));
}

// ─────────────────────────────────────────────────────────────
// DCViewport — transform-based pan/zoom (internal)
//
// Input mapping (Figma-style):
//   • trackpad pinch  → zoom   (ctrlKey wheel; Safari gesture* events)
//   • trackpad scroll → pan    (two-finger)
//   • mouse wheel     → zoom   (notched; distinguished from trackpad scroll)
//   • middle-drag / primary-drag-on-bg → pan
//
// Transform state lives in a ref and is written straight to the DOM
// (translate3d + will-change) so wheel ticks don't go through React —
// keeps pans at 60fps on dense canvases.
// ─────────────────────────────────────────────────────────────
function DCViewport({
  children,
  minScale = 0.1,
  maxScale = 8,
  style = {}
}) {
  const vpRef = React.useRef(null);
  const worldRef = React.useRef(null);
  const tf = React.useRef({
    x: 0,
    y: 0,
    scale: 1
  });
  // Persist viewport across reloads so the user lands back where they were
  // after an agent edit or browser refresh. The sandbox origin is already
  // per-project; pathname keeps multiple canvas files in one project apart.
  const tfKey = 'dc-viewport:' + location.pathname;
  const saveT = React.useRef(0);
  const lastPostedScale = React.useRef();
  const apply = React.useCallback(() => {
    const {
      x,
      y,
      scale
    } = tf.current;
    const el = worldRef.current;
    if (!el) return;
    el.style.transform = `translate3d(${x}px, ${y}px, 0) scale(${scale})`;
    // Exposed for zoom-invariant chrome (labels, buttons, TweaksPanel).
    el.style.setProperty('--dc-inv-zoom', String(1 / scale));
    // Keep the host toolbar's % readout in sync with the canvas scale. Pan
    // ticks leave scale unchanged — skip the cross-frame post for those.
    if (lastPostedScale.current !== scale) {
      lastPostedScale.current = scale;
      window.parent.postMessage({
        type: '__dc_zoom',
        scale
      }, '*');
    }
    clearTimeout(saveT.current);
    saveT.current = setTimeout(() => {
      try {
        localStorage.setItem(tfKey, JSON.stringify(tf.current));
      } catch {}
    }, 200);
  }, [tfKey]);
  React.useLayoutEffect(() => {
    const flush = () => {
      clearTimeout(saveT.current);
      try {
        localStorage.setItem(tfKey, JSON.stringify(tf.current));
      } catch {}
    };
    try {
      const s = JSON.parse(localStorage.getItem(tfKey) || 'null');
      if (s && Number.isFinite(s.x) && Number.isFinite(s.y) && Number.isFinite(s.scale)) {
        tf.current = {
          x: s.x,
          y: s.y,
          scale: Math.min(maxScale, Math.max(minScale, s.scale))
        };
        apply();
      }
    } catch {}
    // Flush on pagehide and unmount so a reload within the 200ms debounce
    // window doesn't drop the last pan/zoom.
    window.addEventListener('pagehide', flush);
    return () => {
      window.removeEventListener('pagehide', flush);
      flush();
    };
  }, []);
  React.useEffect(() => {
    const vp = vpRef.current;
    if (!vp) return;
    const zoomAt = (cx, cy, factor) => {
      const r = vp.getBoundingClientRect();
      const px = cx - r.left,
        py = cy - r.top;
      const t = tf.current;
      const next = Math.min(maxScale, Math.max(minScale, t.scale * factor));
      const k = next / t.scale;
      // keep the world point under the cursor fixed
      t.x = px - (px - t.x) * k;
      t.y = py - (py - t.y) * k;
      t.scale = next;
      apply();
    };

    // Mouse-wheel vs trackpad-scroll heuristic. A physical wheel sends
    // line-mode deltas (Firefox) or large integer pixel deltas with no X
    // component (Chrome/Safari, typically multiples of 100/120). Trackpad
    // two-finger scroll sends small/fractional pixel deltas, often with
    // non-zero deltaX. ctrlKey is set by the browser for trackpad pinch.
    const isMouseWheel = e => e.deltaMode !== 0 || e.deltaX === 0 && Number.isInteger(e.deltaY) && Math.abs(e.deltaY) >= 40;
    const onWheel = e => {
      e.preventDefault();
      if (isGesturing) return; // Safari: gesture* owns the pinch — discard concurrent wheels
      if ((e.ctrlKey || e.metaKey) && !isMouseWheel(e)) {
        // trackpad pinch, or ctrl/cmd + smooth-scroll mouse. Notched
        // wheels fall through to the fixed-step branch below.
        zoomAt(e.clientX, e.clientY, Math.exp(-e.deltaY * 0.01));
      } else if (isMouseWheel(e)) {
        // notched mouse wheel — fixed-ratio step per click
        zoomAt(e.clientX, e.clientY, Math.exp(-Math.sign(e.deltaY) * 0.18));
      } else {
        // trackpad two-finger scroll — pan
        tf.current.x -= e.deltaX;
        tf.current.y -= e.deltaY;
        apply();
      }
    };

    // Safari sends native gesture* events for trackpad pinch with a smooth
    // e.scale; preferring these over the ctrl+wheel fallback gives a much
    // better feel there. No-ops on other browsers. Safari also fires
    // ctrlKey wheel events during the same pinch — isGesturing makes
    // onWheel drop those entirely so they neither zoom nor pan.
    let gsBase = 1;
    let isGesturing = false;
    const onGestureStart = e => {
      e.preventDefault();
      isGesturing = true;
      gsBase = tf.current.scale;
    };
    const onGestureChange = e => {
      e.preventDefault();
      zoomAt(e.clientX, e.clientY, gsBase * e.scale / tf.current.scale);
    };
    const onGestureEnd = e => {
      e.preventDefault();
      isGesturing = false;
    };

    // Drag-pan: middle button anywhere, or primary button on canvas
    // background (anything that isn't an artboard or an inline editor).
    let drag = null;
    const onPointerDown = e => {
      const onBg = !e.target.closest('[data-dc-slot], .dc-editable');
      if (!(e.button === 1 || e.button === 0 && onBg)) return;
      e.preventDefault();
      vp.setPointerCapture(e.pointerId);
      drag = {
        id: e.pointerId,
        lx: e.clientX,
        ly: e.clientY
      };
      vp.style.cursor = 'grabbing';
    };
    const onPointerMove = e => {
      if (!drag || e.pointerId !== drag.id) return;
      tf.current.x += e.clientX - drag.lx;
      tf.current.y += e.clientY - drag.ly;
      drag.lx = e.clientX;
      drag.ly = e.clientY;
      apply();
    };
    const onPointerUp = e => {
      if (!drag || e.pointerId !== drag.id) return;
      vp.releasePointerCapture(e.pointerId);
      drag = null;
      vp.style.cursor = '';
    };

    // Host-driven zoom (toolbar % menu). Zooms around viewport centre so the
    // visible midpoint stays fixed — matching the host's iframe-zoom feel.
    const onHostMsg = e => {
      const d = e.data;
      if (d && d.type === '__dc_set_zoom' && typeof d.scale === 'number') {
        const r = vp.getBoundingClientRect();
        zoomAt(r.left + r.width / 2, r.top + r.height / 2, d.scale / tf.current.scale);
      } else if (d && d.type === '__dc_probe') {
        // Host's [readyGen] reset asks whether a canvas is present; it
        // fires on the iframe's native 'load', which for canvases with
        // images/fonts is after our mount-time announce, so re-announce.
        // Clear the pan-tick guard so apply() re-posts the current scale
        // even if it's unchanged — the host just reset dcScale to 1.
        window.parent.postMessage({
          type: '__dc_present'
        }, '*');
        lastPostedScale.current = undefined;
        apply();
      }
    };
    window.addEventListener('message', onHostMsg);
    // Announce canvas mode so the host toolbar proxies its % control here
    // instead of scaling the iframe element (which would just shrink the
    // viewport window of an infinite canvas). The apply() that follows emits
    // the initial __dc_zoom so the toolbar % is correct before first pinch.
    // lastPostedScale reset mirrors the __dc_probe handler: the layout
    // effect's restore-path apply() may already have posted the restored
    // scale (before __dc_present), so clear the guard to re-post it in order.
    window.parent.postMessage({
      type: '__dc_present'
    }, '*');
    lastPostedScale.current = undefined;
    apply();
    vp.addEventListener('wheel', onWheel, {
      passive: false
    });
    vp.addEventListener('gesturestart', onGestureStart, {
      passive: false
    });
    vp.addEventListener('gesturechange', onGestureChange, {
      passive: false
    });
    vp.addEventListener('gestureend', onGestureEnd, {
      passive: false
    });
    vp.addEventListener('pointerdown', onPointerDown);
    vp.addEventListener('pointermove', onPointerMove);
    vp.addEventListener('pointerup', onPointerUp);
    vp.addEventListener('pointercancel', onPointerUp);
    return () => {
      window.removeEventListener('message', onHostMsg);
      vp.removeEventListener('wheel', onWheel);
      vp.removeEventListener('gesturestart', onGestureStart);
      vp.removeEventListener('gesturechange', onGestureChange);
      vp.removeEventListener('gestureend', onGestureEnd);
      vp.removeEventListener('pointerdown', onPointerDown);
      vp.removeEventListener('pointermove', onPointerMove);
      vp.removeEventListener('pointerup', onPointerUp);
      vp.removeEventListener('pointercancel', onPointerUp);
    };
  }, [apply, minScale, maxScale]);
  const gridSvg = `url("data:image/svg+xml,%3Csvg width='120' height='120' xmlns='http://www.w3.org/2000/svg'%3E%3Cpath d='M120 0H0v120' fill='none' stroke='${encodeURIComponent(DC.grid)}' stroke-width='1'/%3E%3C/svg%3E")`;
  return /*#__PURE__*/React.createElement("div", {
    ref: vpRef,
    className: "design-canvas",
    style: {
      height: '100vh',
      width: '100vw',
      background: DC.bg,
      overflow: 'hidden',
      overscrollBehavior: 'none',
      touchAction: 'none',
      position: 'relative',
      fontFamily: DC.font,
      boxSizing: 'border-box',
      ...style
    }
  }, /*#__PURE__*/React.createElement("div", {
    ref: worldRef,
    style: {
      position: 'absolute',
      top: 0,
      left: 0,
      transformOrigin: '0 0',
      willChange: 'transform',
      width: 'max-content',
      minWidth: '100%',
      minHeight: '100%',
      padding: '60px 0 80px'
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      position: 'absolute',
      inset: -6000,
      backgroundImage: gridSvg,
      backgroundSize: '120px 120px',
      pointerEvents: 'none',
      zIndex: -1
    }
  }), children));
}

// ─────────────────────────────────────────────────────────────
// DCSection — editable title + h-row of artboards in persisted order
// ─────────────────────────────────────────────────────────────
function DCSection({
  id,
  title,
  subtitle,
  children,
  gap = 48
}) {
  const ctx = React.useContext(DCCtx);
  const sid = id ?? title;
  const all = React.Children.toArray(children);
  const artboards = all.filter(c => c && c.type === DCArtboard);
  const rest = all.filter(c => !(c && c.type === DCArtboard));
  const sec = ctx && sid && ctx.section(sid) || {};
  // Must match DesignCanvas's srcKey computation exactly (it filters falsy
  // IDs), or onDelete persists a srcKey that DesignCanvas never recognizes.
  const allIds = artboards.map(a => a.props.id ?? a.props.label).filter(Boolean);
  const srcKey = allIds.join('\x1f');
  const hidden = sec.srcKey === srcKey ? sec.hidden || [] : [];
  const srcOrder = allIds.filter(k => !hidden.includes(k));
  const order = React.useMemo(() => {
    const kept = (sec.order || []).filter(k => srcOrder.includes(k));
    return [...kept, ...srcOrder.filter(k => !kept.includes(k))];
  }, [sec.order, srcOrder.join('|')]);
  const byId = Object.fromEntries(artboards.map(a => [a.props.id ?? a.props.label, a]));

  // marginBottom counter-scales so the on-screen gap between sections stays
  // constant — otherwise at low zoom the (world-space) gap collapses while
  // the screen-constant sectionhead below it doesn't, and the title reads as
  // belonging to the section above. paddingBottom below is just enough for
  // the 24px artboard-header (abs-positioned above each card) plus ~8px, so
  // the title sits tight against its own row at every zoom.
  return /*#__PURE__*/React.createElement("div", {
    "data-dc-section": sid,
    style: {
      marginBottom: 'calc(80px * var(--dc-inv-zoom, 1))',
      position: 'relative'
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      padding: '0 60px'
    }
  }, /*#__PURE__*/React.createElement("div", {
    className: "dc-sectionhead",
    style: {
      paddingBottom: 36
    }
  }, /*#__PURE__*/React.createElement(DCEditable, {
    tag: "div",
    value: sec.title ?? title,
    onChange: v => ctx && sid && ctx.patchSection(sid, {
      title: v
    }),
    style: {
      fontSize: 28,
      fontWeight: 600,
      color: DC.title,
      letterSpacing: -0.4,
      marginBottom: 6,
      display: 'inline-block'
    }
  }), subtitle && /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 16,
      color: DC.subtitle
    }
  }, subtitle))), /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      gap,
      padding: '0 60px',
      alignItems: 'flex-start',
      width: 'max-content'
    }
  }, order.map(k => /*#__PURE__*/React.createElement(DCArtboardFrame, {
    key: k,
    sectionId: sid,
    artboard: byId[k],
    order: order,
    label: (sec.labels || {})[k] ?? byId[k].props.label,
    onRename: v => ctx && ctx.patchSection(sid, x => ({
      labels: {
        ...x.labels,
        [k]: v
      }
    })),
    onReorder: next => ctx && ctx.patchSection(sid, {
      order: next
    }),
    onDelete: () => ctx && ctx.patchSection(sid, x => ({
      hidden: [...(x.srcKey === srcKey ? x.hidden || [] : []), k],
      srcKey
    })),
    onFocus: () => ctx && ctx.setFocus(`${sid}/${k}`)
  }))), rest);
}

// DCArtboard — marker; rendered by DCArtboardFrame via DCSection.
function DCArtboard() {
  return null;
}

// Per-artboard export (kind: 'png' | 'html'). Both paths share the same
// self-contained clone: computed styles baked in, @font-face / <img> /
// inline-style background-image urls inlined as data URIs. PNG wraps the
// clone in foreignObject→canvas at 3× the artboard's natural width×height
// (same pipeline the host uses for page captures); HTML wraps it in a
// minimal standalone document. Both are independent of viewport zoom.
async function dcExport(node, w, h, name, kind) {
  try {
    await document.fonts.ready;
  } catch {}
  const toDataURL = url => fetch(url).then(r => r.blob()).then(b => new Promise(res => {
    const fr = new FileReader();
    fr.onload = () => res(fr.result);
    fr.onerror = () => res(url);
    fr.readAsDataURL(b);
  })).catch(() => url);

  // Collect @font-face rules. ss.cssRules throws SecurityError on
  // cross-origin sheets (e.g. fonts.googleapis.com) — in that case fetch
  // the CSS text directly (those endpoints send ACAO:*) and regex-extract
  // the blocks. @import and @media/@supports are walked so nested
  // @font-face rules aren't missed.
  const fontRules = [],
    pending = [],
    seen = new Set();
  const scrapeCss = href => {
    if (seen.has(href)) return;
    seen.add(href);
    pending.push(fetch(href).then(r => r.text()).then(css => {
      for (const m of css.match(/@font-face\s*{[^}]*}/g) || []) fontRules.push({
        css: m,
        base: href
      });
      for (const m of css.matchAll(/@import\s+(?:url\()?['"]?([^'")\s;]+)/g)) scrapeCss(new URL(m[1], href).href);
    }).catch(() => {}));
  };
  const walk = (rules, base) => {
    for (const r of rules) {
      if (r.type === CSSRule.FONT_FACE_RULE) fontRules.push({
        css: r.cssText,
        base
      });else if (r.type === CSSRule.IMPORT_RULE && r.styleSheet) {
        const ibase = r.styleSheet.href || base;
        try {
          walk(r.styleSheet.cssRules, ibase);
        } catch {
          scrapeCss(ibase);
        }
      } else if (r.cssRules) walk(r.cssRules, base);
    }
  };
  for (const ss of document.styleSheets) {
    const base = ss.href || location.href;
    try {
      walk(ss.cssRules, base);
    } catch {
      if (ss.href) scrapeCss(ss.href);
    }
  }
  while (pending.length) await pending.shift();
  const fontCss = (await Promise.all(fontRules.map(async rule => {
    let out = rule.css,
      m;
    const re = /url\((['"]?)([^'")]+)\1\)/g;
    while (m = re.exec(rule.css)) {
      if (m[2].indexOf('data:') === 0) continue;
      let abs;
      try {
        abs = new URL(m[2], rule.base).href;
      } catch {
        continue;
      }
      out = out.split(m[0]).join('url("' + (await toDataURL(abs)) + '")');
    }
    return out;
  }))).join('\n');
  const cloneStyled = src => {
    if (src.nodeType === 8 || src.nodeType === 1 && src.tagName === 'SCRIPT') return document.createTextNode('');
    const dst = src.cloneNode(false);
    if (src.nodeType === 1) {
      const cs = getComputedStyle(src);
      let txt = '';
      for (let i = 0; i < cs.length; i++) txt += cs[i] + ':' + cs.getPropertyValue(cs[i]) + ';';
      dst.setAttribute('style', txt + 'animation:none;transition:none;');
      if (src.tagName === 'CANVAS') try {
        const im = document.createElement('img');
        im.src = src.toDataURL();
        im.setAttribute('style', txt);
        return im;
      } catch {}
    }
    for (let c = src.firstChild; c; c = c.nextSibling) dst.appendChild(cloneStyled(c));
    return dst;
  };
  const clone = cloneStyled(node);
  clone.setAttribute('xmlns', 'http://www.w3.org/1999/xhtml');
  // Drop the card's own shadow/radius so the export is a flush w×h rect;
  // the artboard's own background (if any) is already in the computed style.
  clone.style.boxShadow = 'none';
  clone.style.borderRadius = '0';
  const jobs = [];
  clone.querySelectorAll('img').forEach(el => {
    const s = el.getAttribute('src');
    if (s && s.indexOf('data:') !== 0) jobs.push(toDataURL(el.src).then(d => el.setAttribute('src', d)));
  });
  [clone, ...clone.querySelectorAll('*')].forEach(el => {
    const bg = el.style.backgroundImage;
    if (!bg) return;
    let m;
    const re = /url\(["']?([^"')]+)["']?\)/g;
    while (m = re.exec(bg)) {
      const tok = m[0],
        url = m[1];
      if (url.indexOf('data:') === 0) continue;
      jobs.push(toDataURL(url).then(d => {
        el.style.backgroundImage = el.style.backgroundImage.split(tok).join('url("' + d + '")');
      }));
    }
  });
  await Promise.all(jobs);
  const xml = new XMLSerializer().serializeToString(clone);
  const save = (blob, ext) => {
    if (!blob) return;
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = name + '.' + ext;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };
  if (kind === 'html') {
    const html = '<!doctype html><html><head><meta charset="utf-8"><title>' + name + '</title>' + (fontCss ? '<style>' + fontCss + '</style>' : '') + '</head><body style="margin:0">' + xml + '</body></html>';
    return save(new Blob([html], {
      type: 'text/html'
    }), 'html');
  }

  // PNG: the SVG's own width/height must be the output resolution — an
  // <img>-loaded SVG rasterizes at its intrinsic size, so sizing it at 1×
  // and ctx.scale()-ing up would just upscale a 1× bitmap. viewBox maps the
  // w×h foreignObject onto the px·w × px·h SVG canvas so the browser renders
  // the HTML at full resolution.
  const px = 3;
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="' + w * px + '" height="' + h * px + '" viewBox="0 0 ' + w + ' ' + h + '"><foreignObject width="' + w + '" height="' + h + '">' + (fontCss ? '<style><![CDATA[' + fontCss + ']]></style>' : '') + xml + '</foreignObject></svg>';
  const img = new Image();
  await new Promise((res, rej) => {
    img.onload = res;
    img.onerror = () => rej(new Error('svg load failed'));
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  });
  const cv = document.createElement('canvas');
  cv.width = w * px;
  cv.height = h * px;
  cv.getContext('2d').drawImage(img, 0, 0);
  cv.toBlob(blob => save(blob, 'png'), 'image/png');
}
function DCArtboardFrame({
  sectionId,
  artboard,
  label,
  order,
  onRename,
  onReorder,
  onFocus,
  onDelete
}) {
  const {
    id: rawId,
    label: rawLabel,
    width = 260,
    height = 480,
    children,
    style = {}
  } = artboard.props;
  const id = rawId ?? rawLabel;
  const ref = React.useRef(null);
  const cardRef = React.useRef(null);
  const menuRef = React.useRef(null);
  const [menuOpen, setMenuOpen] = React.useState(false);
  const [confirming, setConfirming] = React.useState(false);

  // ⋯ menu: close on any outside pointerdown. Two-click delete lives inside
  // the menu — first click arms the row, second commits; closing disarms.
  React.useEffect(() => {
    if (!menuOpen) {
      setConfirming(false);
      return;
    }
    const off = e => {
      if (!menuRef.current || !menuRef.current.contains(e.target)) setMenuOpen(false);
    };
    document.addEventListener('pointerdown', off, true);
    return () => document.removeEventListener('pointerdown', off, true);
  }, [menuOpen]);
  const doExport = kind => {
    setMenuOpen(false);
    if (!cardRef.current) return;
    const name = String(label || id || 'artboard').replace(/[^\w\s.-]+/g, '_');
    dcExport(cardRef.current, width, height, name, kind).catch(e => console.error('[design-canvas] export failed:', e));
  };

  // Live drag-reorder: dragged card sticks to cursor; siblings slide into
  // their would-be slots in real time via transforms. DOM order only
  // changes on drop.
  const onGripDown = e => {
    e.preventDefault();
    e.stopPropagation();
    const me = ref.current;
    // translateX is applied in local (pre-scale) space but pointer deltas and
    // getBoundingClientRect().left are screen-space — divide by the viewport's
    // current scale so the dragged card tracks the cursor at any zoom level.
    const scale = me.getBoundingClientRect().width / me.offsetWidth || 1;
    const peers = Array.from(document.querySelectorAll(`[data-dc-section="${sectionId}"] [data-dc-slot]`));
    const homes = peers.map(el => ({
      el,
      id: el.dataset.dcSlot,
      x: el.getBoundingClientRect().left
    }));
    const slotXs = homes.map(h => h.x);
    const startIdx = order.indexOf(id);
    const startX = e.clientX;
    let liveOrder = order.slice();
    me.classList.add('dc-dragging');
    const layout = () => {
      for (const h of homes) {
        if (h.id === id) continue;
        const slot = liveOrder.indexOf(h.id);
        h.el.style.transform = `translateX(${(slotXs[slot] - h.x) / scale}px)`;
      }
    };
    const move = ev => {
      const dx = ev.clientX - startX;
      me.style.transform = `translateX(${dx / scale}px)`;
      const cur = homes[startIdx].x + dx;
      let nearest = 0,
        best = Infinity;
      for (let i = 0; i < slotXs.length; i++) {
        const d = Math.abs(slotXs[i] - cur);
        if (d < best) {
          best = d;
          nearest = i;
        }
      }
      if (liveOrder.indexOf(id) !== nearest) {
        liveOrder = order.filter(k => k !== id);
        liveOrder.splice(nearest, 0, id);
        layout();
      }
    };
    const up = () => {
      document.removeEventListener('pointermove', move);
      document.removeEventListener('pointerup', up);
      const finalSlot = liveOrder.indexOf(id);
      me.classList.remove('dc-dragging');
      me.style.transform = `translateX(${(slotXs[finalSlot] - homes[startIdx].x) / scale}px)`;
      // After the settle transition, kill transitions + clear transforms +
      // commit the reorder in the same frame so there's no visual snap-back.
      setTimeout(() => {
        for (const h of homes) {
          h.el.style.transition = 'none';
          h.el.style.transform = '';
        }
        if (liveOrder.join('|') !== order.join('|')) onReorder(liveOrder);
        requestAnimationFrame(() => requestAnimationFrame(() => {
          for (const h of homes) h.el.style.transition = '';
        }));
      }, 180);
    };
    document.addEventListener('pointermove', move);
    document.addEventListener('pointerup', up);
  };
  return /*#__PURE__*/React.createElement("div", {
    ref: ref,
    "data-dc-slot": id,
    style: {
      position: 'relative',
      flexShrink: 0
    }
  }, /*#__PURE__*/React.createElement("div", {
    className: "dc-header",
    style: {
      color: DC.label
    },
    onPointerDown: e => e.stopPropagation()
  }, /*#__PURE__*/React.createElement("div", {
    className: "dc-labelrow"
  }, /*#__PURE__*/React.createElement("div", {
    className: "dc-grip",
    onPointerDown: onGripDown,
    title: "Drag to reorder"
  }, /*#__PURE__*/React.createElement("svg", {
    width: "9",
    height: "13",
    viewBox: "0 0 9 13",
    fill: "currentColor"
  }, /*#__PURE__*/React.createElement("circle", {
    cx: "2",
    cy: "2",
    r: "1.1"
  }), /*#__PURE__*/React.createElement("circle", {
    cx: "7",
    cy: "2",
    r: "1.1"
  }), /*#__PURE__*/React.createElement("circle", {
    cx: "2",
    cy: "6.5",
    r: "1.1"
  }), /*#__PURE__*/React.createElement("circle", {
    cx: "7",
    cy: "6.5",
    r: "1.1"
  }), /*#__PURE__*/React.createElement("circle", {
    cx: "2",
    cy: "11",
    r: "1.1"
  }), /*#__PURE__*/React.createElement("circle", {
    cx: "7",
    cy: "11",
    r: "1.1"
  }))), /*#__PURE__*/React.createElement("div", {
    className: "dc-labeltext",
    onClick: onFocus,
    title: "Click to focus"
  }, /*#__PURE__*/React.createElement(DCEditable, {
    value: label,
    onChange: onRename,
    onClick: e => e.stopPropagation(),
    style: {
      fontSize: 15,
      fontWeight: 500,
      color: DC.label,
      lineHeight: 1
    }
  }))), /*#__PURE__*/React.createElement("div", {
    className: "dc-btns"
  }, /*#__PURE__*/React.createElement("div", {
    ref: menuRef,
    style: {
      position: 'relative'
    }
  }, /*#__PURE__*/React.createElement("button", {
    className: "dc-kebab",
    title: "More",
    onClick: () => setMenuOpen(o => !o)
  }, /*#__PURE__*/React.createElement("svg", {
    width: "12",
    height: "12",
    viewBox: "0 0 12 12",
    fill: "currentColor"
  }, /*#__PURE__*/React.createElement("circle", {
    cx: "2.5",
    cy: "6",
    r: "1.1"
  }), /*#__PURE__*/React.createElement("circle", {
    cx: "6",
    cy: "6",
    r: "1.1"
  }), /*#__PURE__*/React.createElement("circle", {
    cx: "9.5",
    cy: "6",
    r: "1.1"
  }))), menuOpen && /*#__PURE__*/React.createElement("div", {
    className: "dc-menu",
    onPointerDown: e => e.stopPropagation()
  }, /*#__PURE__*/React.createElement("button", {
    onClick: () => doExport('png')
  }, "Download PNG"), /*#__PURE__*/React.createElement("button", {
    onClick: () => doExport('html')
  }, "Download HTML"), /*#__PURE__*/React.createElement("hr", null), /*#__PURE__*/React.createElement("button", {
    className: "dc-danger",
    onClick: () => {
      if (confirming) {
        setMenuOpen(false);
        onDelete();
      } else setConfirming(true);
    }
  }, confirming ? 'Click again to delete' : 'Delete'))), /*#__PURE__*/React.createElement("button", {
    className: "dc-expand",
    onClick: onFocus,
    title: "Focus"
  }, /*#__PURE__*/React.createElement("svg", {
    width: "12",
    height: "12",
    viewBox: "0 0 12 12",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: "1.6",
    strokeLinecap: "round"
  }, /*#__PURE__*/React.createElement("path", {
    d: "M7 1h4v4M5 11H1V7M11 1L7.5 4.5M1 11l3.5-3.5"
  }))))), /*#__PURE__*/React.createElement("div", {
    ref: cardRef,
    className: "dc-card",
    style: {
      borderRadius: 2,
      boxShadow: '0 1px 3px rgba(0,0,0,.08),0 4px 16px rgba(0,0,0,.06)',
      overflow: 'hidden',
      width,
      height,
      background: '#fff',
      ...style
    }
  }, children || /*#__PURE__*/React.createElement("div", {
    style: {
      height: '100%',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      color: '#bbb',
      fontSize: 13,
      fontFamily: DC.font
    }
  }, id)));
}

// Inline rename — commits on blur or Enter.
function DCEditable({
  value,
  onChange,
  style,
  tag = 'span',
  onClick
}) {
  const T = tag;
  return /*#__PURE__*/React.createElement(T, {
    className: "dc-editable",
    contentEditable: true,
    suppressContentEditableWarning: true,
    onClick: onClick,
    onPointerDown: e => e.stopPropagation(),
    onBlur: e => onChange && onChange(e.currentTarget.textContent),
    onKeyDown: e => {
      if (e.key === 'Enter') {
        e.preventDefault();
        e.currentTarget.blur();
      }
    },
    style: style
  }, value);
}

// ─────────────────────────────────────────────────────────────
// Focus mode — overlay one artboard; ←/→ within section, ↑/↓ across
// sections, Esc or backdrop click to exit.
// ─────────────────────────────────────────────────────────────
function DCFocusOverlay({
  entry,
  sectionMeta,
  sectionOrder
}) {
  const ctx = React.useContext(DCCtx);
  const {
    sectionId,
    artboard
  } = entry;
  const sec = ctx.section(sectionId);
  const meta = sectionMeta[sectionId];
  const peers = meta.slotIds;
  const aid = artboard.props.id ?? artboard.props.label;
  const idx = peers.indexOf(aid);
  const secIdx = sectionOrder.indexOf(sectionId);
  const go = d => {
    const n = peers[(idx + d + peers.length) % peers.length];
    if (n) ctx.setFocus(`${sectionId}/${n}`);
  };
  const goSection = d => {
    // Sections whose artboards are all deleted have slotIds:[] — step past
    // them to the next non-empty section so ↑/↓ doesn't dead-end.
    const n = sectionOrder.length;
    for (let i = 1; i < n; i++) {
      const ns = sectionOrder[((secIdx + d * i) % n + n) % n];
      const first = sectionMeta[ns] && sectionMeta[ns].slotIds[0];
      if (first) {
        ctx.setFocus(`${ns}/${first}`);
        return;
      }
    }
  };
  React.useEffect(() => {
    const k = e => {
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        go(-1);
      }
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        go(1);
      }
      if (e.key === 'ArrowUp') {
        e.preventDefault();
        goSection(-1);
      }
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        goSection(1);
      }
    };
    document.addEventListener('keydown', k);
    return () => document.removeEventListener('keydown', k);
  });
  const {
    width = 260,
    height = 480,
    children
  } = artboard.props;
  const [vp, setVp] = React.useState({
    w: window.innerWidth,
    h: window.innerHeight
  });
  React.useEffect(() => {
    const r = () => setVp({
      w: window.innerWidth,
      h: window.innerHeight
    });
    window.addEventListener('resize', r);
    return () => window.removeEventListener('resize', r);
  }, []);
  const scale = Math.max(0.1, Math.min((vp.w - 200) / width, (vp.h - 260) / height, 2));
  const [ddOpen, setDd] = React.useState(false);
  const Arrow = ({
    dir,
    onClick
  }) => /*#__PURE__*/React.createElement("button", {
    onClick: e => {
      e.stopPropagation();
      onClick();
    },
    style: {
      position: 'absolute',
      top: '50%',
      [dir]: 28,
      transform: 'translateY(-50%)',
      border: 'none',
      background: 'rgba(255,255,255,.08)',
      color: 'rgba(255,255,255,.9)',
      width: 44,
      height: 44,
      borderRadius: 22,
      fontSize: 18,
      cursor: 'pointer',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      transition: 'background .15s'
    },
    onMouseEnter: e => e.currentTarget.style.background = 'rgba(255,255,255,.18)',
    onMouseLeave: e => e.currentTarget.style.background = 'rgba(255,255,255,.08)'
  }, /*#__PURE__*/React.createElement("svg", {
    width: "18",
    height: "18",
    viewBox: "0 0 18 18",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: "2",
    strokeLinecap: "round"
  }, /*#__PURE__*/React.createElement("path", {
    d: dir === 'left' ? 'M11 3L5 9l6 6' : 'M7 3l6 6-6 6'
  })));

  // Portal to body so position:fixed is the real viewport regardless of any
  // transform on DesignCanvas's ancestors (including the canvas zoom itself).
  return ReactDOM.createPortal(/*#__PURE__*/React.createElement("div", {
    onClick: () => ctx.setFocus(null),
    onWheel: e => e.preventDefault(),
    style: {
      position: 'fixed',
      inset: 0,
      zIndex: 100,
      background: 'rgba(24,20,16,.6)',
      backdropFilter: 'blur(14px)',
      fontFamily: DC.font,
      color: '#fff'
    }
  }, /*#__PURE__*/React.createElement("div", {
    onClick: e => e.stopPropagation(),
    style: {
      position: 'absolute',
      top: 0,
      left: 0,
      right: 0,
      height: 72,
      display: 'flex',
      alignItems: 'flex-start',
      padding: '16px 20px 0',
      gap: 16
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      position: 'relative'
    }
  }, /*#__PURE__*/React.createElement("button", {
    onClick: () => setDd(o => !o),
    style: {
      border: 'none',
      background: 'transparent',
      color: '#fff',
      cursor: 'pointer',
      padding: '6px 8px',
      borderRadius: 6,
      textAlign: 'left',
      fontFamily: 'inherit'
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      display: 'flex',
      alignItems: 'center',
      gap: 8
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      fontSize: 18,
      fontWeight: 600,
      letterSpacing: -0.3
    }
  }, meta.title), /*#__PURE__*/React.createElement("svg", {
    width: "11",
    height: "11",
    viewBox: "0 0 11 11",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: "1.8",
    strokeLinecap: "round",
    style: {
      opacity: .7
    }
  }, /*#__PURE__*/React.createElement("path", {
    d: "M2 4l3.5 3.5L9 4"
  }))), meta.subtitle && /*#__PURE__*/React.createElement("span", {
    style: {
      display: 'block',
      fontSize: 13,
      opacity: .6,
      fontWeight: 400,
      marginTop: 2
    }
  }, meta.subtitle)), ddOpen && /*#__PURE__*/React.createElement("div", {
    style: {
      position: 'absolute',
      top: '100%',
      left: 0,
      marginTop: 4,
      background: '#2a251f',
      borderRadius: 8,
      boxShadow: '0 8px 32px rgba(0,0,0,.4)',
      padding: 4,
      minWidth: 200,
      zIndex: 10
    }
  }, sectionOrder.filter(sid => sectionMeta[sid].slotIds.length).map(sid => /*#__PURE__*/React.createElement("button", {
    key: sid,
    onClick: () => {
      setDd(false);
      const f = sectionMeta[sid].slotIds[0];
      if (f) ctx.setFocus(`${sid}/${f}`);
    },
    style: {
      display: 'block',
      width: '100%',
      textAlign: 'left',
      border: 'none',
      cursor: 'pointer',
      background: sid === sectionId ? 'rgba(255,255,255,.1)' : 'transparent',
      color: '#fff',
      padding: '8px 12px',
      borderRadius: 5,
      fontSize: 14,
      fontWeight: sid === sectionId ? 600 : 400,
      fontFamily: 'inherit'
    }
  }, sectionMeta[sid].title)))), /*#__PURE__*/React.createElement("div", {
    style: {
      flex: 1
    }
  }), /*#__PURE__*/React.createElement("button", {
    onClick: () => ctx.setFocus(null),
    onMouseEnter: e => e.currentTarget.style.background = 'rgba(255,255,255,.12)',
    onMouseLeave: e => e.currentTarget.style.background = 'transparent',
    style: {
      border: 'none',
      background: 'transparent',
      color: 'rgba(255,255,255,.7)',
      width: 32,
      height: 32,
      borderRadius: 16,
      fontSize: 20,
      cursor: 'pointer',
      lineHeight: 1,
      transition: 'background .12s'
    }
  }, "\xD7")), /*#__PURE__*/React.createElement("div", {
    style: {
      position: 'absolute',
      top: 64,
      bottom: 56,
      left: 100,
      right: 100,
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 16
    }
  }, /*#__PURE__*/React.createElement("div", {
    onClick: e => e.stopPropagation(),
    style: {
      width: width * scale,
      height: height * scale,
      position: 'relative'
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      width,
      height,
      transform: `scale(${scale})`,
      transformOrigin: 'top left',
      background: '#fff',
      borderRadius: 2,
      overflow: 'hidden',
      boxShadow: '0 20px 80px rgba(0,0,0,.4)'
    }
  }, children || /*#__PURE__*/React.createElement("div", {
    style: {
      height: '100%',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      color: '#bbb'
    }
  }, aid))), /*#__PURE__*/React.createElement("div", {
    onClick: e => e.stopPropagation(),
    style: {
      fontSize: 14,
      fontWeight: 500,
      opacity: .85,
      textAlign: 'center'
    }
  }, (sec.labels || {})[aid] ?? artboard.props.label, /*#__PURE__*/React.createElement("span", {
    style: {
      opacity: .5,
      marginLeft: 10,
      fontVariantNumeric: 'tabular-nums'
    }
  }, idx + 1, " / ", peers.length))), /*#__PURE__*/React.createElement(Arrow, {
    dir: "left",
    onClick: () => go(-1)
  }), /*#__PURE__*/React.createElement(Arrow, {
    dir: "right",
    onClick: () => go(1)
  }), /*#__PURE__*/React.createElement("div", {
    onClick: e => e.stopPropagation(),
    style: {
      position: 'absolute',
      bottom: 20,
      left: '50%',
      transform: 'translateX(-50%)',
      display: 'flex',
      gap: 8
    }
  }, peers.map((p, i) => /*#__PURE__*/React.createElement("button", {
    key: p,
    onClick: () => ctx.setFocus(`${sectionId}/${p}`),
    style: {
      border: 'none',
      padding: 0,
      cursor: 'pointer',
      width: 6,
      height: 6,
      borderRadius: 3,
      background: i === idx ? '#fff' : 'rgba(255,255,255,.3)'
    }
  })))), document.body);
}

// ─────────────────────────────────────────────────────────────
// Post-it — absolute-positioned sticky note
// ─────────────────────────────────────────────────────────────
function DCPostIt({
  children,
  top,
  left,
  right,
  bottom,
  rotate = -2,
  width = 180
}) {
  return /*#__PURE__*/React.createElement("div", {
    style: {
      position: 'absolute',
      top,
      left,
      right,
      bottom,
      width,
      background: DC.postitBg,
      padding: '14px 16px',
      fontFamily: '"Comic Sans MS", "Marker Felt", "Segoe Print", cursive',
      fontSize: 14,
      lineHeight: 1.4,
      color: DC.postitText,
      boxShadow: '0 2px 8px rgba(0,0,0,0.12), 0 1px 2px rgba(0,0,0,0.08)',
      transform: `rotate(${rotate}deg)`,
      zIndex: 5
    }
  }, children);
}
Object.assign(window, {
  DesignCanvas,
  DCSection,
  DCArtboard,
  DCPostIt
});
})(); } catch (e) { __ds_ns.__errors.push({ path: "design-canvas.jsx", error: String((e && e.message) || e) }); }

// desktop-screens-a.jsx
try { (() => {
/* global React, Desktop, DesktopTitleBar, DesktopSurface, DesktopCard, DButton, DPill, DHelpBox, DResultIcon, DGlyph, Icon */

// Shared sidebar status presets
const SIDEBAR_PHOTOCHECK_ACTIVE = {
  documentScan: "complete",
  photoCheck: "active"
};
const SIDEBAR_PHOTOCHECK_FAILED = {
  documentScan: "complete",
  photoCheck: "failed"
};
const SIDEBAR_ALL_COMPLETE = {
  documentScan: "complete",
  photoCheck: "complete"
};

// ============================================================
// Reusable Desktop viewfinder
// Bottom is a WHITE instruction band with title + subtext + 64px
// circular charcoal capture button. Floating "Auto in N seconds"
// pill sits above the band when autoCapture is true.
// ============================================================
function DViewfinder({
  aligned,
  topPill,
  bottomTitle,
  bottomSub,
  autoCapture
}) {
  return /*#__PURE__*/React.createElement("div", {
    style: {
      width: 720,
      aspectRatio: "4 / 3",
      borderRadius: 16,
      overflow: "hidden",
      background: "#1a1f24",
      position: "relative",
      boxShadow: "0 24px 60px -16px rgba(15, 23, 42, .25)"
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      position: "absolute",
      inset: 0,
      background: "radial-gradient(circle at 35% 30%, #6c7984 0%, #2a3138 55%, #15191f 100%)"
    }
  }), /*#__PURE__*/React.createElement(DSilhouette, {
    aligned: aligned
  }), /*#__PURE__*/React.createElement("svg", {
    width: "100%",
    height: "100%",
    viewBox: "0 0 800 600",
    preserveAspectRatio: "xMidYMid slice",
    style: {
      position: "absolute",
      inset: 0
    }
  }, /*#__PURE__*/React.createElement("ellipse", {
    cx: "400",
    cy: "240",
    rx: "200",
    ry: "240",
    fill: "none",
    stroke: aligned ? "#10B981" : "rgba(255,255,255,.95)",
    strokeWidth: aligned ? 4 : 3
  })), topPill && /*#__PURE__*/React.createElement("div", {
    style: {
      position: "absolute",
      top: 24,
      left: 0,
      right: 0,
      display: "grid",
      placeItems: "center"
    }
  }, topPill), autoCapture && /*#__PURE__*/React.createElement("div", {
    style: {
      position: "absolute",
      left: 0,
      right: 0,
      bottom: 168,
      display: "grid",
      placeItems: "center"
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      fontSize: 13,
      fontWeight: 500,
      color: "#fff",
      background: "rgba(26, 32, 38, .55)",
      backdropFilter: "blur(8px)",
      WebkitBackdropFilter: "blur(8px)",
      borderRadius: 999,
      padding: "6px 14px",
      fontFamily: "inherit"
    }
  }, "Auto in 2 seconds")), /*#__PURE__*/React.createElement("div", {
    style: {
      position: "absolute",
      left: 0,
      right: 0,
      bottom: 0,
      background: "#fff",
      padding: "18px 24px 22px",
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      borderTop: "1px solid var(--gray-200)"
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 20,
      fontWeight: 700,
      color: "#1a2026",
      marginBottom: 2
    }
  }, bottomTitle), /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 14,
      color: "var(--gray-500)",
      marginBottom: 14
    }
  }, bottomSub), /*#__PURE__*/React.createElement(DCaptureButton, {
    size: 64
  })));
}

// Charcoal circular capture button, white outline camera icon.
function DCaptureButton({
  size = 64
}) {
  return /*#__PURE__*/React.createElement("button", {
    "aria-label": "Take photo",
    style: {
      width: size,
      height: size,
      borderRadius: 999,
      background: "#1a2026",
      border: "none",
      display: "grid",
      placeItems: "center",
      color: "#fff",
      cursor: "pointer",
      boxShadow: "0 4px 12px rgba(15,23,42,.22)",
      transition: "transform .12s ease, background .15s ease"
    },
    onMouseEnter: e => {
      e.currentTarget.style.background = "#2a3038";
    },
    onMouseLeave: e => {
      e.currentTarget.style.background = "#1a2026";
      e.currentTarget.style.transform = "";
    },
    onMouseDown: e => {
      e.currentTarget.style.transform = "scale(.96)";
    },
    onMouseUp: e => {
      e.currentTarget.style.transform = "";
    }
  }, /*#__PURE__*/React.createElement("svg", {
    width: Math.round(size * 0.4),
    height: Math.round(size * 0.4),
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "#fff",
    strokeWidth: "1.8",
    strokeLinecap: "round",
    strokeLinejoin: "round"
  }, /*#__PURE__*/React.createElement("path", {
    d: "M3 7h4l2-2h6l2 2h4v12H3z"
  }), /*#__PURE__*/React.createElement("circle", {
    cx: "12",
    cy: "13",
    r: "4"
  })));
}
function DSilhouette({
  aligned
}) {
  const offX = aligned ? 0 : -60;
  const scale = aligned ? 1 : 0.7;
  return /*#__PURE__*/React.createElement("svg", {
    width: "100%",
    height: "100%",
    viewBox: "0 0 800 600",
    preserveAspectRatio: "xMidYMid slice",
    style: {
      position: "absolute",
      inset: 0
    }
  }, /*#__PURE__*/React.createElement("g", {
    transform: `translate(${400 + offX} 280) scale(${scale}) translate(-400 -280)`
  }, /*#__PURE__*/React.createElement("ellipse", {
    cx: "400",
    cy: "240",
    rx: "90",
    ry: "110",
    fill: "#475158"
  }), /*#__PURE__*/React.createElement("path", {
    d: "M250 540 Q250 400 400 400 Q550 400 550 540 L550 600 L250 600 Z",
    fill: "#475158"
  })));
}

// ============================================================
// SCREEN 01 - Intro + pre-check (MODAL over blurred liveness frame)
// ============================================================
window.D_Screen01 = function D_Screen01() {
  const checks = [{
    icon: "sun",
    label: "Find a well-lit spot"
  }, {
    icon: "glasses",
    label: "Take off your glasses"
  }, {
    icon: "mask",
    label: "Remove any face mask"
  }, {
    icon: "headphones",
    label: "Take off headphones, caps, and anything covering your face"
  }, {
    icon: "face-frame",
    label: "Keep your full face in the frame"
  }];
  return /*#__PURE__*/React.createElement(Desktop, {
    label: "01 Desktop intro + pre-check",
    modal: {
      sidebarStatus: SIDEBAR_PHOTOCHECK_ACTIVE,
      children: /*#__PURE__*/React.createElement("div", {
        style: {
          width: 640,
          background: "#fff",
          borderRadius: 20,
          boxShadow: "0 30px 80px -16px rgba(15,23,42,.25)",
          padding: "36px 40px 32px",
          position: "relative"
        }
      }, /*#__PURE__*/React.createElement("button", {
        style: {
          position: "absolute",
          top: 16,
          right: 16,
          width: 36,
          height: 36,
          borderRadius: 999,
          background: "transparent",
          border: "none",
          cursor: "pointer",
          display: "grid",
          placeItems: "center",
          color: "var(--gray-500)"
        },
        "aria-label": "Close"
      }, /*#__PURE__*/React.createElement("svg", {
        width: "18",
        height: "18",
        viewBox: "0 0 24 24",
        fill: "none",
        stroke: "currentColor",
        strokeWidth: "2.2",
        strokeLinecap: "round"
      }, /*#__PURE__*/React.createElement("path", {
        d: "M6 6l12 12M18 6L6 18"
      }))), /*#__PURE__*/React.createElement("h1", {
        style: {
          margin: "0 0 6px",
          fontSize: 24,
          fontWeight: 700,
          color: "var(--navy)",
          letterSpacing: "-.01em"
        }
      }, "Let us take a photo of you."), /*#__PURE__*/React.createElement("p", {
        style: {
          margin: "0 0 16px",
          fontSize: 14,
          lineHeight: 1.5,
          color: "var(--gray-600)"
        }
      }, "A quick identity check to keep your account safe."), /*#__PURE__*/React.createElement("div", {
        style: {
          display: "flex",
          gap: 8,
          marginBottom: 20
        }
      }, /*#__PURE__*/React.createElement(DPill, {
        tone: "neutral",
        icon: /*#__PURE__*/React.createElement(Icon, {
          name: "clock",
          size: 14,
          color: "var(--gray-700)"
        })
      }, "About 10 seconds"), /*#__PURE__*/React.createElement(DPill, {
        tone: "teal",
        icon: /*#__PURE__*/React.createElement(Icon, {
          name: "lock",
          size: 14,
          color: "var(--navy)"
        })
      }, "Not shared with anyone else")), /*#__PURE__*/React.createElement("div", {
        style: {
          fontSize: 11,
          fontWeight: 700,
          color: "var(--gray-500)",
          letterSpacing: ".08em",
          textTransform: "uppercase",
          marginBottom: 10
        }
      }, "Before we start"), /*#__PURE__*/React.createElement("ul", {
        style: {
          listStyle: "none",
          margin: 0,
          padding: 0,
          display: "flex",
          flexDirection: "column",
          gap: 8
        }
      }, checks.map((c, i) => /*#__PURE__*/React.createElement("li", {
        key: i,
        style: {
          display: "flex",
          alignItems: "center",
          gap: 14,
          padding: "12px 16px",
          background: "#fff",
          border: "1px solid var(--gray-200)",
          borderRadius: 12
        }
      }, /*#__PURE__*/React.createElement("div", {
        style: {
          width: 40,
          height: 40,
          borderRadius: 10,
          background: "var(--teal-50)",
          display: "grid",
          placeItems: "center",
          border: "1px solid #C8EEEF",
          flexShrink: 0
        }
      }, /*#__PURE__*/React.createElement(Icon, {
        name: c.icon,
        size: 20,
        color: "var(--teal-600)"
      })), /*#__PURE__*/React.createElement("span", {
        style: {
          fontSize: 14,
          fontWeight: 500,
          color: "var(--navy)"
        }
      }, c.label)))), /*#__PURE__*/React.createElement("div", {
        style: {
          display: "flex",
          gap: 12,
          marginTop: 24,
          justifyContent: "flex-end"
        }
      }, /*#__PURE__*/React.createElement(DButton, {
        variant: "secondary"
      }, "Back"), /*#__PURE__*/React.createElement(DButton, null, "I am ready")))
    }
  }, /*#__PURE__*/React.createElement(DesktopTitleBar, {
    title: "Photo check"
  }), /*#__PURE__*/React.createElement(DesktopSurface, null, /*#__PURE__*/React.createElement("div", {
    style: {
      filter: "blur(2px)",
      opacity: .65
    }
  }, /*#__PURE__*/React.createElement(DViewfinder, {
    aligned: false,
    bottomTitle: "Look straight",
    bottomSub: "Look directly at the camera"
  }))));
};

// ============================================================
// SCREEN 02 - Camera permission ask
// ============================================================
window.D_Screen02 = function D_Screen02() {
  return /*#__PURE__*/React.createElement(Desktop, {
    label: "02 Desktop camera permission ask",
    modal: {
      sidebarStatus: SIDEBAR_PHOTOCHECK_ACTIVE
    }
  }, /*#__PURE__*/React.createElement(DesktopTitleBar, {
    title: "Photo check"
  }), /*#__PURE__*/React.createElement(DesktopSurface, null, /*#__PURE__*/React.createElement(DesktopCard, {
    width: 520
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      justifyContent: "center",
      marginBottom: 24
    }
  }, /*#__PURE__*/React.createElement(BrowserPermissionDialog, null)), /*#__PURE__*/React.createElement("h1", {
    style: {
      margin: "0 0 8px",
      fontSize: 22,
      fontWeight: 700,
      color: "var(--navy)",
      textAlign: "center",
      letterSpacing: "-.01em"
    }
  }, "Allow the camera to take your photo"), /*#__PURE__*/React.createElement("p", {
    style: {
      margin: "0 0 24px",
      fontSize: 14,
      lineHeight: 1.55,
      color: "var(--gray-600)",
      textAlign: "center"
    }
  }, "Your browser will ask next. Click Allow when it does."), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      gap: 12,
      justifyContent: "center"
    }
  }, /*#__PURE__*/React.createElement(DButton, {
    variant: "secondary"
  }, "Back"), /*#__PURE__*/React.createElement(DButton, null, "Continue")))));
};
function BrowserPermissionDialog() {
  return /*#__PURE__*/React.createElement("div", {
    style: {
      width: 380,
      position: "relative",
      background: "var(--gray-50)",
      borderRadius: 14,
      padding: 16,
      border: "1px solid var(--gray-200)"
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      gap: 10,
      alignItems: "center",
      marginBottom: 12
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      width: 32,
      height: 32,
      borderRadius: 8,
      background: "#fff",
      display: "grid",
      placeItems: "center",
      border: "1px solid var(--gray-200)"
    }
  }, /*#__PURE__*/React.createElement(Icon, {
    name: "camera",
    size: 18,
    color: "var(--gray-700)"
  })), /*#__PURE__*/React.createElement("div", {
    style: {
      flex: 1,
      fontSize: 13,
      color: "var(--gray-700)"
    }
  }, /*#__PURE__*/React.createElement("strong", {
    style: {
      color: "var(--navy)"
    }
  }, "verify.valify.com"), " wants to use your camera")), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      gap: 8
    }
  }, /*#__PURE__*/React.createElement("button", {
    style: {
      flex: 1,
      padding: "9px 0",
      fontSize: 13,
      borderRadius: 8,
      background: "#fff",
      border: "1px solid var(--gray-300)",
      color: "var(--gray-700)",
      fontFamily: "inherit",
      fontWeight: 500,
      cursor: "pointer"
    }
  }, "Block"), /*#__PURE__*/React.createElement("button", {
    style: {
      flex: 1,
      padding: "9px 0",
      fontSize: 13,
      borderRadius: 8,
      background: "var(--navy)",
      border: "1px solid var(--navy)",
      color: "#fff",
      fontFamily: "inherit",
      fontWeight: 600,
      cursor: "pointer",
      boxShadow: "0 0 0 3px var(--teal-50), 0 0 0 4px var(--teal)"
    }
  }, "Allow")));
}

// ============================================================
// SCREEN 03 - Camera permission denied
// ============================================================
window.D_Screen03 = function D_Screen03() {
  return /*#__PURE__*/React.createElement(Desktop, {
    label: "03 Desktop camera permission denied",
    modal: {
      sidebarStatus: SIDEBAR_PHOTOCHECK_ACTIVE
    }
  }, /*#__PURE__*/React.createElement(DesktopTitleBar, {
    title: "Photo check"
  }), /*#__PURE__*/React.createElement(DesktopSurface, null, /*#__PURE__*/React.createElement(DesktopCard, {
    width: 560
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      justifyContent: "center",
      marginBottom: 18
    }
  }, /*#__PURE__*/React.createElement(DResultIcon, {
    tone: "warning"
  })), /*#__PURE__*/React.createElement("h1", {
    style: {
      margin: "0 0 8px",
      fontSize: 24,
      fontWeight: 700,
      color: "var(--navy)",
      textAlign: "center"
    }
  }, "Camera access is off"), /*#__PURE__*/React.createElement("p", {
    style: {
      margin: "0 0 20px",
      fontSize: 14,
      lineHeight: 1.55,
      color: "var(--gray-600)",
      textAlign: "center"
    }
  }, "We need your camera to take the photo. You can turn it on in your browser."), /*#__PURE__*/React.createElement(DHelpBox, {
    title: "How to turn it on",
    items: ["Click the lock icon in your browser address bar", "Find Camera in the list and click it", "Choose Allow, then come back to this page"]
  }), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      gap: 12,
      marginTop: 24,
      justifyContent: "center"
    }
  }, /*#__PURE__*/React.createElement(DButton, {
    variant: "ghost"
  }, "Close"), /*#__PURE__*/React.createElement(DButton, {
    icon: /*#__PURE__*/React.createElement(Icon, {
      name: "refresh",
      size: 16,
      color: "#fff"
    })
  }, "Try again")))));
};

// ============================================================
// SCREEN 04 - Framing, not aligned
// ============================================================
window.D_Screen04 = function D_Screen04() {
  return /*#__PURE__*/React.createElement(Desktop, {
    label: "04 Desktop framing not aligned",
    modal: {
      sidebarStatus: SIDEBAR_PHOTOCHECK_ACTIVE
    }
  }, /*#__PURE__*/React.createElement(DesktopTitleBar, {
    title: "Photo check"
  }), /*#__PURE__*/React.createElement(DesktopSurface, null, /*#__PURE__*/React.createElement(DViewfinder, {
    aligned: false,
    topPill: /*#__PURE__*/React.createElement(DPill, {
      tone: "dark"
    }, "Keep your face in the frame"),
    bottomTitle: "Look straight",
    bottomSub: "Look directly at the camera"
  })));
};

// ============================================================
// SCREEN 05 - Framing, aligned
// ============================================================
window.D_Screen05 = function D_Screen05() {
  return /*#__PURE__*/React.createElement(Desktop, {
    label: "05 Desktop framing aligned",
    modal: {
      sidebarStatus: SIDEBAR_PHOTOCHECK_ACTIVE
    }
  }, /*#__PURE__*/React.createElement(DesktopTitleBar, {
    title: "Photo check"
  }), /*#__PURE__*/React.createElement(DesktopSurface, null, /*#__PURE__*/React.createElement(DViewfinder, {
    aligned: true,
    topPill: /*#__PURE__*/React.createElement(DPill, {
      tone: "success_solid",
      icon: /*#__PURE__*/React.createElement(DGlyph, {
        name: "check",
        color: "#fff",
        size: 14
      })
    }, "Looking good"),
    bottomTitle: "Hold still",
    bottomSub: "Capturing now",
    autoCapture: true
  })));
};

// ============================================================
// SCREEN 06 - Confirm or retake (2-col card)
// ============================================================
window.D_Screen06 = function D_Screen06() {
  return /*#__PURE__*/React.createElement(Desktop, {
    label: "06 Desktop confirm or retake",
    modal: {
      sidebarStatus: SIDEBAR_PHOTOCHECK_ACTIVE
    }
  }, /*#__PURE__*/React.createElement(DesktopTitleBar, {
    title: "Photo check"
  }), /*#__PURE__*/React.createElement(DesktopSurface, null, /*#__PURE__*/React.createElement(DesktopCard, {
    width: 720
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: "grid",
      gridTemplateColumns: "280px 1fr",
      gap: 32,
      alignItems: "center"
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      width: 280,
      aspectRatio: "3 / 4",
      borderRadius: 16,
      overflow: "hidden",
      boxShadow: "0 0 0 1px var(--gray-200), 0 12px 32px rgba(17,24,39,.10)"
    }
  }, /*#__PURE__*/React.createElement(DSelfie, null)), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("h1", {
    style: {
      margin: "0 0 10px",
      fontSize: 24,
      fontWeight: 700,
      color: "var(--navy)"
    }
  }, "Looks good?"), /*#__PURE__*/React.createElement("p", {
    style: {
      margin: "0 0 24px",
      fontSize: 14,
      lineHeight: 1.55,
      color: "var(--gray-600)"
    }
  }, "Make sure your full face is visible, eyes open."), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      flexDirection: "column",
      gap: 10
    }
  }, /*#__PURE__*/React.createElement(DButton, {
    fullWidth: true
  }, "Use this photo"), /*#__PURE__*/React.createElement(DButton, {
    variant: "secondary",
    fullWidth: true,
    icon: /*#__PURE__*/React.createElement(Icon, {
      name: "refresh",
      size: 16,
      color: "var(--navy)"
    })
  }, "Retake")))))));
};
function DSelfie({
  blur = false
}) {
  return /*#__PURE__*/React.createElement("svg", {
    width: "100%",
    height: "100%",
    viewBox: "0 0 80 100",
    preserveAspectRatio: "xMidYMid slice",
    style: blur ? {
      filter: "blur(4px)"
    } : null
  }, /*#__PURE__*/React.createElement("defs", null, /*#__PURE__*/React.createElement("linearGradient", {
    id: "d-bg",
    x1: "0",
    y1: "0",
    x2: "1",
    y2: "1"
  }, /*#__PURE__*/React.createElement("stop", {
    offset: "0",
    stopColor: "#dbe6ea"
  }), /*#__PURE__*/React.createElement("stop", {
    offset: "1",
    stopColor: "#b8c8d0"
  }))), /*#__PURE__*/React.createElement("rect", {
    width: "80",
    height: "100",
    fill: "url(#d-bg)"
  }), /*#__PURE__*/React.createElement("ellipse", {
    cx: "40",
    cy: "40",
    rx: "16",
    ry: "20",
    fill: "#8e9da6"
  }), /*#__PURE__*/React.createElement("path", {
    d: "M12 100 Q12 62 40 62 Q68 62 68 100 Z",
    fill: "#8e9da6"
  }), /*#__PURE__*/React.createElement("circle", {
    cx: "34",
    cy: "38",
    r: "1.5",
    fill: "#39444a"
  }), /*#__PURE__*/React.createElement("circle", {
    cx: "46",
    cy: "38",
    r: "1.5",
    fill: "#39444a"
  }));
}
window.DSelfie = DSelfie;

// ============================================================
// SCREEN 07 - Liveness in progress
// ============================================================
window.D_Screen07 = function D_Screen07() {
  return /*#__PURE__*/React.createElement(D_ProcessingScreen, {
    label: "07 Desktop liveness in progress",
    sidebar: SIDEBAR_PHOTOCHECK_ACTIVE,
    title: "Photo check",
    heading: "Checking your photo",
    sub: "Just a moment"
  });
};

// ============================================================
// SCREEN 07b - Liveness extended wait
// ============================================================
window.D_Screen07b = function D_Screen07b() {
  return /*#__PURE__*/React.createElement(D_ProcessingScreen, {
    label: "07b Desktop liveness extended wait",
    sidebar: SIDEBAR_PHOTOCHECK_ACTIVE,
    title: "Photo check",
    heading: "Checking your photo",
    sub: "Almost done"
  });
};
function D_ProcessingScreen({
  label,
  sidebar,
  title,
  heading,
  sub
}) {
  return /*#__PURE__*/React.createElement(Desktop, {
    label: label,
    modal: {
      sidebarStatus: sidebar
    }
  }, /*#__PURE__*/React.createElement(DesktopTitleBar, {
    title: title
  }), /*#__PURE__*/React.createElement(DesktopSurface, null, /*#__PURE__*/React.createElement("div", {
    style: {
      textAlign: "center",
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      gap: 28
    }
  }, /*#__PURE__*/React.createElement(ScanningSelfie, null), /*#__PURE__*/React.createElement("h2", {
    style: {
      margin: 0,
      fontSize: 24,
      fontWeight: 600,
      color: "var(--navy)",
      letterSpacing: "-.005em",
      maxWidth: 720,
      lineHeight: 1.3
    }
  }, heading), sub && /*#__PURE__*/React.createElement("p", {
    style: {
      margin: "-16px 0 0",
      fontSize: 15,
      color: "var(--gray-600)"
    }
  }, sub), /*#__PURE__*/React.createElement(DottedLoader, null))));
}

// Captured selfie with a vertical CRT-style scan animation passing over it.
// Mirrors the mobile liveness loader treatment, sized for desktop.
function ScanningSelfie() {
  return /*#__PURE__*/React.createElement("div", {
    style: {
      width: 220,
      aspectRatio: "3 / 4",
      borderRadius: 18,
      overflow: "hidden",
      position: "relative",
      boxShadow: "0 0 0 1px var(--gray-200), 0 16px 40px rgba(17,24,39,.10)"
    }
  }, /*#__PURE__*/React.createElement(DSelfie, null), /*#__PURE__*/React.createElement("div", {
    style: {
      position: "absolute",
      left: 0,
      right: 0,
      top: 0,
      height: "100%",
      background: "linear-gradient(180deg, transparent 0%, rgba(93,188,195,.35) 50%, transparent 100%)",
      animation: "scan 1.8s ease-in-out infinite",
      pointerEvents: "none"
    }
  }), /*#__PURE__*/React.createElement("div", {
    style: {
      position: "absolute",
      left: 0,
      right: 0,
      top: "50%",
      height: 2,
      background: "var(--teal)",
      boxShadow: "0 0 14px var(--teal)",
      animation: "scanline 1.8s ease-in-out infinite",
      pointerEvents: "none"
    }
  }));
}

// Animated dotted-ring loader matching the production look
function DottedLoader() {
  const dots = [];
  const r = 36;
  for (let i = 0; i < 24; i++) {
    const angle = i / 24 * Math.PI * 2 - Math.PI / 2;
    const x = 40 + r * Math.cos(angle);
    const y = 40 + r * Math.sin(angle);
    dots.push(/*#__PURE__*/React.createElement("circle", {
      key: i,
      cx: x,
      cy: y,
      r: "2.2",
      fill: "var(--teal)",
      style: {
        opacity: 0.15 + i / 24 * 0.85
      }
    }));
  }
  return /*#__PURE__*/React.createElement("div", {
    style: {
      width: 80,
      height: 80,
      animation: "spin 1.4s linear infinite"
    }
  }, /*#__PURE__*/React.createElement("svg", {
    width: "80",
    height: "80",
    viewBox: "0 0 80 80"
  }, dots));
}

// ============================================================
// SCREEN 09 - Photo check (Confirming it's you)
// Same selfie thumbnail as 07, but with a soft teal ring drawing
// around it. Headline stays constant; subhead changes on backend event.
// ============================================================
window.D_Screen09 = function D_Screen09() {
  return /*#__PURE__*/React.createElement(D_PhotoCheckRingScreen, {
    label: "09 Desktop photo check confirming",
    heading: "Checking your photo",
    sub: "Confirming it's you"
  });
};
window.D_Screen09b = function D_Screen09b() {
  return /*#__PURE__*/React.createElement(D_PhotoCheckRingScreen, {
    label: "09b Desktop photo check extended wait",
    heading: "Checking your photo",
    sub: "Almost done"
  });
};
function D_PhotoCheckRingScreen({
  label,
  heading,
  sub
}) {
  return /*#__PURE__*/React.createElement(Desktop, {
    label: label,
    modal: {
      sidebarStatus: SIDEBAR_PHOTOCHECK_ACTIVE
    }
  }, /*#__PURE__*/React.createElement(DesktopTitleBar, {
    title: "Photo check"
  }), /*#__PURE__*/React.createElement(DesktopSurface, null, /*#__PURE__*/React.createElement("div", {
    style: {
      textAlign: "center",
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      gap: 28
    }
  }, /*#__PURE__*/React.createElement(SelfieWithRingD, null), /*#__PURE__*/React.createElement("h2", {
    style: {
      margin: 0,
      fontSize: 24,
      fontWeight: 600,
      color: "var(--navy)",
      letterSpacing: "-.005em",
      maxWidth: 720,
      lineHeight: 1.3
    }
  }, heading), sub && /*#__PURE__*/React.createElement("p", {
    style: {
      margin: "-16px 0 0",
      fontSize: 15,
      color: "var(--gray-600)"
    }
  }, sub))));
}

// Desktop selfie + drawn teal ring (mirrors mobile SelfieWithRing).
function SelfieWithRingD() {
  return /*#__PURE__*/React.createElement("div", {
    style: {
      width: 220,
      aspectRatio: "3 / 4",
      position: "relative",
      display: "flex",
      alignItems: "center",
      justifyContent: "center"
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      width: 220,
      aspectRatio: "3 / 4",
      borderRadius: 18,
      overflow: "hidden",
      boxShadow: "0 0 0 1px var(--gray-200), 0 16px 40px rgba(17,24,39,.10)",
      position: "relative"
    }
  }, /*#__PURE__*/React.createElement(DSelfie, null)), /*#__PURE__*/React.createElement("svg", {
    width: "calc(100% + 32px)",
    height: "calc(100% + 32px)",
    viewBox: "0 0 240 304",
    style: {
      position: "absolute",
      inset: -16,
      pointerEvents: "none"
    }
  }, /*#__PURE__*/React.createElement("rect", {
    x: "6",
    y: "6",
    width: "228",
    height: "292",
    rx: "26",
    ry: "26",
    fill: "none",
    stroke: "var(--teal-50)",
    strokeWidth: "4"
  }), /*#__PURE__*/React.createElement("rect", {
    x: "6",
    y: "6",
    width: "228",
    height: "292",
    rx: "26",
    ry: "26",
    fill: "none",
    stroke: "var(--teal)",
    strokeWidth: "4",
    strokeDasharray: "200 900",
    strokeDashoffset: "0",
    strokeLinecap: "round",
    style: {
      animation: "ring-sweep 2.4s linear infinite",
      filter: "drop-shadow(0 0 8px rgba(93,188,195,.45))"
    }
  })));
}
function ConnectorPulse() {
  return /*#__PURE__*/React.createElement("div", {
    style: {
      width: 80,
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      position: "relative"
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      position: "absolute",
      left: 0,
      right: 0,
      top: "50%",
      height: 2,
      background: "linear-gradient(90deg, var(--teal) 0%, var(--navy) 100%)",
      transform: "translateY(-50%)"
    }
  }), /*#__PURE__*/React.createElement("div", {
    style: {
      width: 28,
      height: 28,
      borderRadius: 999,
      background: "#fff",
      border: "2px solid var(--teal)",
      display: "grid",
      placeItems: "center",
      position: "relative",
      zIndex: 1
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      position: "absolute",
      inset: -6,
      borderRadius: 999,
      border: "2px solid var(--teal)",
      opacity: .4,
      animation: "pulse 1.6s ease-out infinite"
    }
  }), /*#__PURE__*/React.createElement("div", {
    style: {
      width: 8,
      height: 8,
      borderRadius: 999,
      background: "var(--teal)"
    }
  })));
}
})(); } catch (e) { __ds_ns.__errors.push({ path: "desktop-screens-a.jsx", error: String((e && e.message) || e) }); }

// desktop-screens-b.jsx
try { (() => {
/* global React, Desktop, DesktopTitleBar, DesktopSurface, DesktopCard, DButton, DPill, DHelpBox, DResultIcon, DGlyph, DSelfie, Icon */

const SIDEBAR_PHOTOCHECK_ACTIVE = {
  documentScan: "complete",
  photoCheck: "active"
};
const SIDEBAR_PHOTOCHECK_FAILED = {
  documentScan: "complete",
  photoCheck: "failed"
};
const SIDEBAR_ALL_COMPLETE = {
  documentScan: "complete",
  photoCheck: "complete"
};

// ============================================================
// SCREEN 10 - Both passed (success)
// ============================================================
window.D_Screen10 = function D_Screen10() {
  return /*#__PURE__*/React.createElement(Desktop, {
    label: "10 Desktop both passed success",
    modal: {
      sidebarStatus: SIDEBAR_ALL_COMPLETE
    }
  }, /*#__PURE__*/React.createElement(DesktopTitleBar, {
    title: "Identity verified"
  }), /*#__PURE__*/React.createElement(DesktopSurface, null, /*#__PURE__*/React.createElement(DesktopCard, {
    width: 520
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      justifyContent: "center",
      marginBottom: 20
    }
  }, /*#__PURE__*/React.createElement(DResultIcon, {
    tone: "success"
  })), /*#__PURE__*/React.createElement("h1", {
    style: {
      margin: "0 0 10px",
      fontSize: 28,
      fontWeight: 700,
      color: "var(--navy)",
      textAlign: "center",
      letterSpacing: "-.01em"
    }
  }, "You are verified"), /*#__PURE__*/React.createElement("p", {
    style: {
      margin: "0 0 28px",
      fontSize: 15,
      lineHeight: 1.55,
      color: "var(--gray-600)",
      textAlign: "center"
    }
  }, "Thanks. Taking you back now."), /*#__PURE__*/React.createElement(SuccessChecklist, null), /*#__PURE__*/React.createElement("div", {
    style: {
      marginTop: 28,
      display: "flex",
      flexDirection: "column",
      gap: 8,
      alignItems: "center"
    }
  }, /*#__PURE__*/React.createElement(DButton, {
    fullWidth: true,
    icon: /*#__PURE__*/React.createElement(Icon, {
      name: "arrow-right",
      size: 16,
      color: "#fff"
    })
  }, "Continue"), /*#__PURE__*/React.createElement("p", {
    style: {
      fontSize: 11,
      color: "var(--gray-400)",
      textAlign: "center",
      margin: 0
    }
  }, "Returning automatically in 4 seconds")))));
};
function SuccessChecklist() {
  const items = [{
    label: "ID document"
  }, {
    label: "Photo check"
  }];
  return /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      flexDirection: "column",
      gap: 8
    }
  }, items.map((it, i) => /*#__PURE__*/React.createElement("div", {
    key: i,
    style: {
      display: "flex",
      alignItems: "center",
      gap: 12,
      padding: "12px 14px",
      background: "var(--success-50)",
      borderRadius: 10,
      border: "1px solid #BBE6D2"
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      width: 22,
      height: 22,
      borderRadius: 999,
      background: "var(--success)",
      display: "grid",
      placeItems: "center"
    }
  }, /*#__PURE__*/React.createElement(DGlyph, {
    name: "check",
    color: "#fff",
    size: 13
  })), /*#__PURE__*/React.createElement("span", {
    style: {
      fontSize: 14,
      fontWeight: 500,
      color: "var(--navy)",
      flex: 1
    }
  }, it.label))));
}

// ============================================================
// Recoverable failure shell
// ============================================================
function RecoverableFailure({
  label,
  sidebar,
  title,
  headline,
  sub,
  tipsTitle,
  tips
}) {
  return /*#__PURE__*/React.createElement(Desktop, {
    label: label,
    modal: {
      sidebarStatus: sidebar
    }
  }, /*#__PURE__*/React.createElement(DesktopTitleBar, {
    title: title
  }), /*#__PURE__*/React.createElement(DesktopSurface, null, /*#__PURE__*/React.createElement(DesktopCard, {
    width: 560
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      justifyContent: "center",
      marginBottom: 18
    }
  }, /*#__PURE__*/React.createElement(DResultIcon, {
    tone: "warning"
  })), /*#__PURE__*/React.createElement("h1", {
    style: {
      margin: "0 0 8px",
      fontSize: 24,
      fontWeight: 700,
      color: "var(--navy)",
      textAlign: "center",
      letterSpacing: "-.01em"
    }
  }, headline), /*#__PURE__*/React.createElement("p", {
    style: {
      margin: "0 0 20px",
      fontSize: 14,
      lineHeight: 1.55,
      color: "var(--gray-600)",
      textAlign: "center"
    }
  }, sub), /*#__PURE__*/React.createElement(DHelpBox, {
    tone: "warning",
    title: tipsTitle,
    items: tips
  }), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      gap: 12,
      marginTop: 24,
      justifyContent: "center"
    }
  }, /*#__PURE__*/React.createElement(DButton, {
    variant: "secondary"
  }, "Try later"), /*#__PURE__*/React.createElement(DButton, {
    icon: /*#__PURE__*/React.createElement(Icon, {
      name: "refresh",
      size: 16,
      color: "#fff"
    })
  }, "Try again")))));
}

// ============================================================
// SCREEN 11 - Liveness failed, recoverable (multiple faces)
// ============================================================
window.D_Screen11 = function D_Screen11() {
  return /*#__PURE__*/React.createElement(RecoverableFailure, {
    label: "11 Desktop liveness failed multiple faces",
    sidebar: SIDEBAR_PHOTOCHECK_FAILED,
    title: "Photo check",
    headline: "Multiple faces were detected in the frame",
    sub: "Only your face should be visible.",
    tipsTitle: "For your next photo",
    tips: ["Make sure no one else is in the frame", "Move to a quieter spot or turn away from screens showing faces", "Remove printed photos or posters with faces from view"]
  });
};

// ============================================================
// SCREEN 11b - Liveness failed, recoverable (no face detected)
// ============================================================
window.D_Screen11b = function D_Screen11b() {
  return /*#__PURE__*/React.createElement(RecoverableFailure, {
    label: "11b Desktop liveness failed no face detected",
    sidebar: SIDEBAR_PHOTOCHECK_FAILED,
    title: "Photo check",
    headline: "We could not see your face",
    sub: "Hold the camera in front of your face and try again.",
    tipsTitle: "For your next photo",
    tips: ["Hold the camera in front of your face", "Make sure your full face is inside the frame", "Find a well-lit spot"]
  });
};

// ============================================================
// Terminal failure shell
// ============================================================
function TerminalFailure({
  label,
  sidebar,
  title,
  headline
}) {
  return /*#__PURE__*/React.createElement(Desktop, {
    label: label,
    modal: {
      sidebarStatus: sidebar
    }
  }, /*#__PURE__*/React.createElement(DesktopTitleBar, {
    title: title
  }), /*#__PURE__*/React.createElement(DesktopSurface, null, /*#__PURE__*/React.createElement(DesktopCard, {
    width: 520
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      justifyContent: "center",
      marginBottom: 18
    }
  }, /*#__PURE__*/React.createElement(DResultIcon, {
    tone: "danger"
  })), /*#__PURE__*/React.createElement("h1", {
    style: {
      margin: "0 0 10px",
      fontSize: 24,
      fontWeight: 700,
      color: "var(--navy)",
      textAlign: "center",
      letterSpacing: "-.01em",
      lineHeight: 1.25
    }
  }, headline), /*#__PURE__*/React.createElement("p", {
    style: {
      margin: "0 0 28px",
      fontSize: 14,
      lineHeight: 1.55,
      color: "var(--gray-600)",
      textAlign: "center"
    }
  }, "This step is now closed. You can safely return to your previous app or page whenever you are ready."), /*#__PURE__*/React.createElement(DButton, {
    fullWidth: true
  }, "Close"))));
}

// ============================================================
// SCREEN 12 - Liveness failed, terminal
// ============================================================
window.D_Screen12 = function D_Screen12() {
  return /*#__PURE__*/React.createElement(TerminalFailure, {
    label: "12 Desktop liveness failed terminal",
    sidebar: SIDEBAR_PHOTOCHECK_FAILED,
    title: "Photo check",
    headline: "We could not confirm a live photo"
  });
};

// ============================================================
// SCREEN 13 - Face Match failed, recoverable
// ============================================================
window.D_Screen13 = function D_Screen13() {
  return /*#__PURE__*/React.createElement(RecoverableFailure, {
    label: "13 Desktop face match failed recoverable",
    sidebar: SIDEBAR_PHOTOCHECK_FAILED,
    title: "Photo check",
    headline: "This photo did not match your ID photo",
    sub: "A clearer photo usually fixes this.",
    tipsTitle: "For your next photo",
    tips: ["Find a well-lit room, no backlight behind you", "Remove glasses or anything covering your face", "Hold the camera at eye level, an arm's length away"]
  });
};

// ============================================================
// SCREEN 14 - Face Match failed, terminal
// ============================================================
window.D_Screen14 = function D_Screen14() {
  return /*#__PURE__*/React.createElement(TerminalFailure, {
    label: "14 Desktop face match failed terminal",
    sidebar: SIDEBAR_PHOTOCHECK_FAILED,
    title: "Photo check",
    headline: "We could not match the photo with your ID"
  });
};

// ============================================================
// SCREEN 16 - Photo blurry (pre-validation)
// ============================================================
window.D_Screen16 = function D_Screen16() {
  return /*#__PURE__*/React.createElement(Desktop, {
    label: "16 Desktop photo blurry",
    modal: {
      sidebarStatus: SIDEBAR_PHOTOCHECK_ACTIVE
    }
  }, /*#__PURE__*/React.createElement(DesktopTitleBar, {
    title: "Photo check"
  }), /*#__PURE__*/React.createElement(DesktopSurface, null, /*#__PURE__*/React.createElement(DesktopCard, {
    width: 520
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      justifyContent: "center",
      marginBottom: 16
    }
  }, /*#__PURE__*/React.createElement(DResultIcon, {
    tone: "warning"
  })), /*#__PURE__*/React.createElement("h1", {
    style: {
      margin: "0 0 8px",
      fontSize: 24,
      fontWeight: 700,
      color: "var(--navy)",
      textAlign: "center"
    }
  }, "The photo is a bit blurry"), /*#__PURE__*/React.createElement("p", {
    style: {
      margin: "0 0 20px",
      fontSize: 14,
      lineHeight: 1.55,
      color: "var(--gray-600)",
      textAlign: "center"
    }
  }, "Hold steady and try once more."), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      justifyContent: "center",
      marginBottom: 24
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      width: 140,
      aspectRatio: "3/4",
      borderRadius: 14,
      overflow: "hidden",
      boxShadow: "0 0 0 1px var(--gray-200)"
    }
  }, /*#__PURE__*/React.createElement(DSelfie, {
    blur: true
  }))), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      gap: 12,
      justifyContent: "center"
    }
  }, /*#__PURE__*/React.createElement(DButton, {
    variant: "secondary"
  }, "Try later"), /*#__PURE__*/React.createElement(DButton, {
    icon: /*#__PURE__*/React.createElement(Icon, {
      name: "camera",
      size: 16,
      color: "#fff"
    })
  }, "Take a new photo")))));
};

// ============================================================
// SCREEN 17 - Network or service issue
// ============================================================
window.D_Screen17 = function D_Screen17() {
  return /*#__PURE__*/React.createElement(Desktop, {
    label: "17 Desktop network issue",
    modal: {
      sidebarStatus: SIDEBAR_PHOTOCHECK_ACTIVE
    }
  }, /*#__PURE__*/React.createElement(DesktopTitleBar, {
    title: "Photo check"
  }), /*#__PURE__*/React.createElement(DesktopSurface, null, /*#__PURE__*/React.createElement(DesktopCard, {
    width: 520
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      justifyContent: "center",
      marginBottom: 18
    }
  }, /*#__PURE__*/React.createElement(DResultIcon, {
    tone: "info"
  })), /*#__PURE__*/React.createElement("h1", {
    style: {
      margin: "0 0 8px",
      fontSize: 24,
      fontWeight: 700,
      color: "var(--navy)",
      textAlign: "center"
    }
  }, "Connection issue on our side"), /*#__PURE__*/React.createElement("p", {
    style: {
      margin: "0 0 16px",
      fontSize: 14,
      lineHeight: 1.55,
      color: "var(--gray-600)",
      textAlign: "center"
    }
  }, "We could not finish checking your photo. Your photo is saved, no need to retake it."), /*#__PURE__*/React.createElement("div", {
    style: {
      background: "var(--gray-50)",
      borderRadius: 10,
      padding: "10px 14px",
      fontFamily: "var(--font-mono)",
      fontSize: 12,
      color: "var(--gray-600)",
      textAlign: "center",
      marginBottom: 24
    }
  }, "ref VLF-LV-2026-0511-A47C29"), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      gap: 12,
      justifyContent: "center"
    }
  }, /*#__PURE__*/React.createElement(DButton, {
    variant: "secondary"
  }, "Close"), /*#__PURE__*/React.createElement(DButton, {
    icon: /*#__PURE__*/React.createElement(Icon, {
      name: "refresh",
      size: 16,
      color: "#fff"
    })
  }, "Try again")))));
};

// ============================================================
// SCREEN 18 - Session expired
// ============================================================
window.D_Screen18 = function D_Screen18() {
  return /*#__PURE__*/React.createElement(Desktop, {
    label: "18 Desktop session expired",
    modal: {
      sidebarStatus: SIDEBAR_PHOTOCHECK_ACTIVE
    }
  }, /*#__PURE__*/React.createElement(DesktopTitleBar, {
    title: "Photo check"
  }), /*#__PURE__*/React.createElement(DesktopSurface, null, /*#__PURE__*/React.createElement(DesktopCard, {
    width: 520
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      justifyContent: "center",
      marginBottom: 18
    }
  }, /*#__PURE__*/React.createElement(DResultIcon, {
    tone: "clock"
  })), /*#__PURE__*/React.createElement("h1", {
    style: {
      margin: "0 0 8px",
      fontSize: 24,
      fontWeight: 700,
      color: "var(--navy)",
      textAlign: "center"
    }
  }, "This page timed out"), /*#__PURE__*/React.createElement("p", {
    style: {
      margin: "0 0 28px",
      fontSize: 14,
      lineHeight: 1.55,
      color: "var(--gray-600)",
      textAlign: "center"
    }
  }, "Tap below to start the photo step again."), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      gap: 12,
      justifyContent: "center"
    }
  }, /*#__PURE__*/React.createElement(DButton, {
    variant: "secondary"
  }, "Close"), /*#__PURE__*/React.createElement(DButton, null, "Restart photo check")))));
};

// ============================================================
// SCREEN 19 - Timer expired (capture window)
// ============================================================
window.D_Screen19 = function D_Screen19() {
  return /*#__PURE__*/React.createElement(Desktop, {
    label: "19 Desktop timer expired",
    modal: {
      sidebarStatus: SIDEBAR_PHOTOCHECK_FAILED
    }
  }, /*#__PURE__*/React.createElement(DesktopTitleBar, {
    title: "Photo check"
  }), /*#__PURE__*/React.createElement(DesktopSurface, null, /*#__PURE__*/React.createElement(DesktopCard, {
    width: 560
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      justifyContent: "center",
      marginBottom: 18
    }
  }, /*#__PURE__*/React.createElement(DResultIcon, {
    tone: "clock"
  })), /*#__PURE__*/React.createElement("h1", {
    style: {
      margin: "0 0 8px",
      fontSize: 24,
      fontWeight: 700,
      color: "var(--navy)",
      textAlign: "center"
    }
  }, "Time is up for this photo"), /*#__PURE__*/React.createElement("p", {
    style: {
      margin: "0 0 20px",
      fontSize: 14,
      lineHeight: 1.55,
      color: "var(--gray-600)",
      textAlign: "center"
    }
  }, "The capture window closed before we got a clear photo. You can start again whenever you are ready."), /*#__PURE__*/React.createElement(DHelpBox, {
    tone: "warning",
    title: "Before you try again",
    items: ["Find a well-lit spot, no backlight behind you", "Hold the camera at eye level, an arm's length away", "Keep your face in the frame and stay still"]
  }), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      gap: 12,
      marginTop: 24,
      justifyContent: "center"
    }
  }, /*#__PURE__*/React.createElement(DButton, {
    variant: "secondary"
  }, "Try later"), /*#__PURE__*/React.createElement(DButton, {
    icon: /*#__PURE__*/React.createElement(Icon, {
      name: "refresh",
      size: 16,
      color: "#fff"
    })
  }, "Try again")))));
};

// ============================================================
// Pill system showcase (matches mobile version) - desktop scale
// ============================================================
window.D_PillStates = function D_PillStates() {
  const states = [{
    tone: "neutral",
    label: "Keep your face in the frame",
    meaning: "Framing hint"
  }, {
    tone: "warning",
    label: "Look straight at the camera",
    meaning: "Quality issue"
  }, {
    tone: "success",
    label: "Looking good",
    meaning: "Ready to capture"
  }];
  return /*#__PURE__*/React.createElement("div", {
    style: {
      width: 880,
      padding: 40,
      background: "#fff",
      borderRadius: 16,
      boxShadow: "var(--shadow-card)",
      fontFamily: "var(--font-display)"
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 11,
      fontWeight: 700,
      color: "var(--teal-600)",
      letterSpacing: ".12em",
      textTransform: "uppercase",
      marginBottom: 10
    }
  }, "Camera feedback pill - system"), /*#__PURE__*/React.createElement("h2", {
    style: {
      margin: "0 0 10px",
      fontSize: 26,
      fontWeight: 700,
      color: "var(--navy)",
      letterSpacing: "-.01em"
    }
  }, "One pill, three messages, three tones"), /*#__PURE__*/React.createElement("p", {
    style: {
      margin: "0 0 28px",
      fontSize: 14,
      lineHeight: 1.5,
      color: "var(--gray-600)",
      maxWidth: 680
    }
  }, "Mutually exclusive. Only one shows at a time. Shutter stays locked until ", /*#__PURE__*/React.createElement("b", null, "Looking good"), ". Tone carries meaning: neutral = framing hint, warning = quality issue, success = ready."), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "grid",
      gridTemplateColumns: "1fr 1fr",
      gap: "16px 32px",
      alignItems: "center"
    }
  }, states.map((s, i) => /*#__PURE__*/React.createElement(React.Fragment, {
    key: i
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      justifyContent: "flex-start"
    }
  }, /*#__PURE__*/React.createElement(DPill, {
    tone: s.tone
  }, s.label)), /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 13,
      color: "var(--gray-500)",
      letterSpacing: ".02em"
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      display: "inline-block",
      width: 8,
      height: 8,
      borderRadius: 999,
      background: s.tone === "warning" ? "var(--warning)" : s.tone === "success" ? "var(--success)" : "var(--gray-400)",
      marginRight: 8,
      verticalAlign: "middle"
    }
  }), s.meaning)))));
};
})(); } catch (e) { __ds_ns.__errors.push({ path: "desktop-screens-b.jsx", error: String((e && e.message) || e) }); }

// desktop-shell.jsx
try { (() => {
function _extends() { return _extends = Object.assign ? Object.assign.bind() : function (n) { for (var e = 1; e < arguments.length; e++) { var t = arguments[e]; for (var r in t) ({}).hasOwnProperty.call(t, r) && (n[r] = t[r]); } return n; }, _extends.apply(null, arguments); }
/* global React */
/* ============================================================
   Desktop shell for Valify KYX. Replicates the production shell:
   - Top bar: logo left, language pill right, hairline divider
   - Left sidebar: "Identity Verification" + Step pill + stacked step cards
   - Main content: lavender surface with centered title bar + content
   ============================================================ */

// Frame: 1440 x 900 desktop viewport.
window.Desktop = function Desktop({
  children,
  label,
  modal
}) {
  return /*#__PURE__*/React.createElement("div", {
    "data-screen-label": label,
    style: {
      width: 1440,
      height: 900,
      background: "#fff",
      fontFamily: "var(--font-display)",
      color: "var(--gray-900)",
      display: "flex",
      flexDirection: "column",
      position: "relative",
      overflow: "hidden"
    }
  }, /*#__PURE__*/React.createElement(DesktopTopBar, null), /*#__PURE__*/React.createElement("div", {
    style: {
      flex: 1,
      display: "flex",
      minHeight: 0
    }
  }, /*#__PURE__*/React.createElement(DesktopSidebar, {
    status: modal?.sidebarStatus
  }), /*#__PURE__*/React.createElement("main", {
    style: {
      flex: 1,
      position: "relative",
      padding: "24px 32px 32px 0",
      display: "flex",
      flexDirection: "column"
    }
  }, children)), modal?.children && /*#__PURE__*/React.createElement(DesktopModalOverlay, null, modal.children));
};

// ---------- Top bar ----------
window.DesktopTopBar = function DesktopTopBar() {
  return /*#__PURE__*/React.createElement("header", {
    style: {
      height: 72,
      flexShrink: 0,
      borderBottom: "1px solid var(--gray-200)",
      background: "#fff",
      padding: "0 40px",
      display: "flex",
      alignItems: "center",
      justifyContent: "space-between"
    }
  }, /*#__PURE__*/React.createElement("img", {
    src: typeof window !== 'undefined' && window.__resources && window.__resources.logoOriginal || "assets/logos/logo-original.png",
    alt: "Valify",
    style: {
      height: 28,
      display: "block"
    }
  }), /*#__PURE__*/React.createElement(LangPill, null));
};
function LangPill() {
  return /*#__PURE__*/React.createElement("button", {
    style: {
      border: "1px solid var(--gray-200)",
      borderRadius: 10,
      background: "#fff",
      padding: "8px 14px",
      fontFamily: "inherit",
      fontSize: 13,
      fontWeight: 500,
      color: "var(--gray-900)",
      display: "inline-flex",
      alignItems: "center",
      gap: 8,
      cursor: "pointer"
    }
  }, /*#__PURE__*/React.createElement(USFlag, null), "English", /*#__PURE__*/React.createElement("svg", {
    width: "12",
    height: "12",
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: "2",
    strokeLinecap: "round",
    strokeLinejoin: "round",
    style: {
      opacity: .6
    }
  }, /*#__PURE__*/React.createElement("path", {
    d: "M6 9l6 6 6-6"
  })));
}
function USFlag() {
  return /*#__PURE__*/React.createElement("span", {
    style: {
      width: 18,
      height: 13,
      borderRadius: 2,
      overflow: "hidden",
      display: "inline-block",
      flexShrink: 0,
      background: "linear-gradient(180deg, #b22234 0 33%, #fff 33% 66%, #b22234 66%)",
      position: "relative"
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      position: "absolute",
      left: 0,
      top: 0,
      width: 8,
      height: 7,
      background: "#3c3b6e"
    }
  }));
}

// ---------- Sidebar ----------
// status: { documentScan: "complete"|"active"|"pending"|"failed",
//           photoCheck:   "complete"|"active"|"pending"|"failed" }
window.DesktopSidebar = function DesktopSidebar({
  status
}) {
  const s = status || {
    documentScan: "complete",
    photoCheck: "active"
  };
  return /*#__PURE__*/React.createElement("aside", {
    style: {
      width: 264,
      flexShrink: 0,
      padding: "32px 28px 32px 32px",
      borderRight: "1px solid var(--gray-100)"
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      textAlign: "center",
      marginBottom: 28
    }
  }, /*#__PURE__*/React.createElement("h2", {
    style: {
      margin: "0 0 12px",
      fontSize: 20,
      fontWeight: 600,
      color: "var(--gray-900)",
      letterSpacing: "-.01em"
    }
  }, "Identity Verification"), /*#__PURE__*/React.createElement(StepPill, {
    text: "Step 2 of 2"
  })), /*#__PURE__*/React.createElement("div", {
    style: {
      position: "relative"
    }
  }, /*#__PURE__*/React.createElement(StepCard, {
    index: 1,
    state: s.documentScan,
    title: "Document scan",
    subtitle: "Upload ID document"
  }), /*#__PURE__*/React.createElement(ConnectorLine, null), /*#__PURE__*/React.createElement(StepCard, {
    index: 2,
    state: s.photoCheck,
    title: "Photo check",
    subtitle: "Photo check"
  })));
};
function StepPill({
  text
}) {
  return /*#__PURE__*/React.createElement("span", {
    style: {
      display: "inline-block",
      padding: "4px 14px",
      borderRadius: 999,
      background: "linear-gradient(135deg, #2C3E50 0%, #5DBCC3 100%)",
      color: "#fff",
      fontSize: 12,
      fontWeight: 600,
      letterSpacing: ".02em"
    }
  }, text);
}
function ConnectorLine() {
  return /*#__PURE__*/React.createElement("div", {
    style: {
      width: 2,
      height: 12,
      background: "var(--gray-900)",
      margin: "0 auto"
    }
  });
}
function StepCard({
  index,
  state,
  title,
  subtitle
}) {
  // active: navy→teal gradient bg, white text, check icon
  // complete: same as active but check icon (instead of number)
  // pending: white bg with dark border, number bubble
  // failed: white bg with red border, X icon
  const isActiveLook = state === "active" || state === "complete";
  const isFailed = state === "failed";
  return /*#__PURE__*/React.createElement("div", {
    style: {
      borderRadius: 14,
      padding: "16px 14px",
      display: "flex",
      alignItems: "center",
      gap: 12,
      ...(isActiveLook ? {
        background: "linear-gradient(135deg, #2C3E50 0%, #4A6B7A 60%, #5DBCC3 130%)",
        color: "#fff",
        border: "1px solid transparent"
      } : isFailed ? {
        background: "#fff",
        color: "var(--gray-900)",
        border: "1.5px solid var(--danger)"
      } : {
        background: "#fff",
        color: "var(--gray-900)",
        border: "1.5px solid var(--gray-900)"
      })
    }
  }, /*#__PURE__*/React.createElement(StepBadge, {
    state: state,
    index: index
  }), /*#__PURE__*/React.createElement("div", {
    style: {
      lineHeight: 1.2
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 15,
      fontWeight: 700
    }
  }, title), /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 12,
      fontWeight: 400,
      marginTop: 4,
      opacity: isActiveLook ? .8 : .6
    }
  }, subtitle)));
}
function StepBadge({
  state,
  index
}) {
  const baseStyle = {
    width: 28,
    height: 28,
    borderRadius: 999,
    display: "grid",
    placeItems: "center",
    fontSize: 13,
    fontWeight: 700,
    flexShrink: 0
  };
  if (state === "complete" || state === "active") {
    return /*#__PURE__*/React.createElement("div", {
      style: {
        ...baseStyle,
        background: "rgba(255,255,255,.18)",
        color: "#fff",
        border: "1.5px solid rgba(255,255,255,.4)"
      }
    }, /*#__PURE__*/React.createElement("svg", {
      width: "14",
      height: "14",
      viewBox: "0 0 24 24",
      fill: "none",
      stroke: "currentColor",
      strokeWidth: "2.5",
      strokeLinecap: "round",
      strokeLinejoin: "round"
    }, /*#__PURE__*/React.createElement("path", {
      d: "M5 12.5 10 17.5 19 7.5"
    })));
  }
  if (state === "failed") {
    return /*#__PURE__*/React.createElement("div", {
      style: {
        ...baseStyle,
        background: "var(--danger)",
        color: "#fff"
      }
    }, /*#__PURE__*/React.createElement("svg", {
      width: "14",
      height: "14",
      viewBox: "0 0 24 24",
      fill: "none",
      stroke: "currentColor",
      strokeWidth: "2.6",
      strokeLinecap: "round",
      strokeLinejoin: "round"
    }, /*#__PURE__*/React.createElement("path", {
      d: "M7 7l10 10M17 7L7 17"
    })));
  }
  return /*#__PURE__*/React.createElement("div", {
    style: {
      ...baseStyle,
      background: "var(--gray-900)",
      color: "#fff"
    }
  }, index);
}

// ---------- Title bar inside the main content ----------
window.DesktopTitleBar = function DesktopTitleBar({
  title
}) {
  return /*#__PURE__*/React.createElement("div", {
    style: {
      textAlign: "center",
      padding: "0 0 20px",
      fontSize: 18,
      fontWeight: 600,
      color: "var(--gray-900)",
      letterSpacing: "-.005em"
    }
  }, title);
};

// ---------- The lavender content surface (rounded card) ----------
window.DesktopSurface = function DesktopSurface({
  children
}) {
  return /*#__PURE__*/React.createElement("div", {
    style: {
      flex: 1,
      background: "#EEF2FA",
      borderRadius: 18,
      position: "relative",
      overflow: "hidden",
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      justifyContent: "center",
      padding: "32px"
    }
  }, children);
};

// ---------- Centered card used by most non-camera screens ----------
window.DesktopCard = function DesktopCard({
  children,
  width = 560
}) {
  return /*#__PURE__*/React.createElement("div", {
    style: {
      width,
      background: "#fff",
      borderRadius: 20,
      boxShadow: "0 1px 2px rgba(17,24,39,.04), 0 12px 32px -8px rgba(17,24,39,.10)",
      padding: "40px",
      display: "flex",
      flexDirection: "column",
      maxHeight: "100%",
      overflow: "auto"
    }
  }, children);
};

// ---------- Modal overlay ----------
function DesktopModalOverlay({
  children
}) {
  return /*#__PURE__*/React.createElement("div", {
    style: {
      position: "absolute",
      inset: 0,
      background: "rgba(15,23,42,.32)",
      backdropFilter: "blur(2px)",
      display: "grid",
      placeItems: "center",
      zIndex: 10
    }
  }, children);
}

// ---------- Desktop buttons ----------
window.DButton = function DButton({
  children,
  variant = "primary",
  icon,
  fullWidth = false,
  ...p
}) {
  const variants = {
    primary: {
      background: "var(--navy)",
      color: "#fff",
      border: "1px solid var(--navy)"
    },
    secondary: {
      background: "#fff",
      color: "var(--navy)",
      border: "1px solid var(--gray-300)"
    },
    ghost: {
      background: "transparent",
      color: "var(--navy)",
      border: "1px solid transparent"
    },
    "teal-outline": {
      background: "transparent",
      color: "var(--teal-600)",
      border: "1.5px solid var(--teal)"
    }
  };
  return /*#__PURE__*/React.createElement("button", _extends({}, p, {
    style: {
      ...variants[variant],
      minHeight: 48,
      padding: "12px 24px",
      borderRadius: 12,
      fontSize: 14,
      fontWeight: 600,
      fontFamily: "inherit",
      cursor: "pointer",
      display: "inline-flex",
      alignItems: "center",
      justifyContent: "center",
      gap: 8,
      width: fullWidth ? "100%" : "auto",
      ...p.style
    }
  }), icon, children);
};

// ---------- Desktop pill (for content surface) ----------
window.DPill = function DPill({
  children,
  tone = "neutral",
  icon
}) {
  const tones = {
    neutral: {
      bg: "var(--gray-100)",
      fg: "var(--gray-700)"
    },
    teal: {
      bg: "var(--teal-50)",
      fg: "var(--navy)"
    },
    success: {
      bg: "var(--success-50)",
      fg: "#047857"
    },
    warning: {
      bg: "var(--warning-50)",
      fg: "#92400E"
    },
    danger: {
      bg: "var(--danger-50)",
      fg: "#991B1B"
    },
    dark: {
      bg: "rgba(0,0,0,.55)",
      fg: "#fff"
    },
    success_solid: {
      bg: "var(--success)",
      fg: "#fff"
    }
  };
  const t = tones[tone] || tones.neutral;
  return /*#__PURE__*/React.createElement("span", {
    style: {
      display: "inline-flex",
      alignItems: "center",
      gap: 6,
      padding: "6px 12px",
      borderRadius: 999,
      background: t.bg,
      color: t.fg,
      fontSize: 13,
      fontWeight: 600
    }
  }, icon, children);
};

// ---------- HelpBox + ResultIcon (desktop variants reuse the mobile look) ----------
window.DHelpBox = function DHelpBox({
  title,
  items = [],
  tone = "neutral"
}) {
  const tones = {
    neutral: "var(--gray-50)",
    warning: "var(--warning-50)",
    danger: "var(--danger-50)",
    info: "var(--info-50)"
  };
  return /*#__PURE__*/React.createElement("div", {
    style: {
      background: tones[tone] || tones.neutral,
      borderRadius: 14,
      padding: "18px 20px",
      display: "flex",
      flexDirection: "column",
      gap: 10
    }
  }, title && /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 14,
      fontWeight: 600,
      color: "var(--navy)"
    }
  }, title), /*#__PURE__*/React.createElement("ul", {
    style: {
      margin: 0,
      padding: 0,
      listStyle: "none",
      display: "flex",
      flexDirection: "column",
      gap: 8
    }
  }, items.map((t, i) => /*#__PURE__*/React.createElement("li", {
    key: i,
    style: {
      display: "flex",
      gap: 10,
      fontSize: 13.5,
      lineHeight: 1.5,
      color: "var(--gray-700)"
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      flexShrink: 0,
      marginTop: 7,
      width: 4,
      height: 4,
      borderRadius: 4,
      background: "var(--gray-400)"
    }
  }), /*#__PURE__*/React.createElement("span", null, t)))));
};
window.DResultIcon = function DResultIcon({
  tone = "success",
  size = 96
}) {
  const map = {
    success: {
      ring: "var(--success-50)",
      color: "var(--success)",
      glyph: "check"
    },
    warning: {
      ring: "var(--warning-50)",
      color: "var(--warning)",
      glyph: "exclaim"
    },
    danger: {
      ring: "var(--danger-50)",
      color: "var(--danger)",
      glyph: "x"
    },
    info: {
      ring: "var(--info-50)",
      color: "var(--info)",
      glyph: "info"
    },
    neutral: {
      ring: "var(--gray-100)",
      color: "var(--gray-500)",
      glyph: "face"
    },
    clock: {
      ring: "var(--gray-100)",
      color: "var(--gray-700)",
      glyph: "clock"
    }
  };
  const t = map[tone];
  const inner = Math.round(size * 0.64);
  const iconSize = Math.round(size * 0.32);
  return /*#__PURE__*/React.createElement("div", {
    style: {
      width: size,
      height: size,
      borderRadius: 999,
      background: t.ring,
      display: "grid",
      placeItems: "center"
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      width: inner,
      height: inner,
      borderRadius: 999,
      background: tone === "success" ? "var(--success)" : tone === "danger" ? "var(--danger)" : tone === "warning" ? "var(--warning)" : tone === "info" ? "var(--info)" : "#fff",
      display: "grid",
      placeItems: "center",
      border: tone === "neutral" || tone === "clock" ? "1.5px solid var(--gray-300)" : "none"
    }
  }, /*#__PURE__*/React.createElement(DGlyph, {
    name: t.glyph,
    color: tone === "neutral" || tone === "clock" ? t.color : "#fff",
    size: iconSize
  })));
};
window.DGlyph = function DGlyph({
  name,
  color = "currentColor",
  size = 28
}) {
  const c = {
    width: size,
    height: size,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: color,
    strokeWidth: 2.2,
    strokeLinecap: "round",
    strokeLinejoin: "round"
  };
  switch (name) {
    case "check":
      return /*#__PURE__*/React.createElement("svg", c, /*#__PURE__*/React.createElement("path", {
        d: "M5 12.5 10 17.5 19 7.5"
      }));
    case "x":
      return /*#__PURE__*/React.createElement("svg", c, /*#__PURE__*/React.createElement("path", {
        d: "M7 7l10 10M17 7L7 17"
      }));
    case "exclaim":
      return /*#__PURE__*/React.createElement("svg", c, /*#__PURE__*/React.createElement("path", {
        d: "M12 6v8"
      }), /*#__PURE__*/React.createElement("circle", {
        cx: "12",
        cy: "18",
        r: ".5",
        fill: color
      }));
    case "info":
      return /*#__PURE__*/React.createElement("svg", c, /*#__PURE__*/React.createElement("circle", {
        cx: "12",
        cy: "8",
        r: ".6",
        fill: color
      }), /*#__PURE__*/React.createElement("path", {
        d: "M12 12v6"
      }));
    case "face":
      return /*#__PURE__*/React.createElement("svg", c, /*#__PURE__*/React.createElement("ellipse", {
        cx: "12",
        cy: "12",
        rx: "6",
        ry: "8"
      }), /*#__PURE__*/React.createElement("circle", {
        cx: "9.5",
        cy: "11",
        r: ".6",
        fill: color
      }), /*#__PURE__*/React.createElement("circle", {
        cx: "14.5",
        cy: "11",
        r: ".6",
        fill: color
      }));
    case "clock":
      return /*#__PURE__*/React.createElement("svg", c, /*#__PURE__*/React.createElement("circle", {
        cx: "12",
        cy: "12",
        r: "8"
      }), /*#__PURE__*/React.createElement("path", {
        d: "M12 8v4l3 2"
      }));
    default:
      return null;
  }
};
})(); } catch (e) { __ds_ns.__errors.push({ path: "desktop-shell.jsx", error: String((e && e.message) || e) }); }

// pill-states.jsx
try { (() => {
/* global React, Pill, Icon */
// In-camera live feedback pill — system of 3 quality-feedback states.
// Per latest brief: only 3 messages, same pill component, tone carries meaning.
//   neutral = framing hint, warning = quality issue, success = ready to capture
window.PillStates = function PillStates() {
  const states = [{
    tone: "neutral",
    label: "Keep your face in the frame",
    meaning: "Framing hint"
  }, {
    tone: "warning",
    label: "Look straight at the camera",
    meaning: "Quality issue"
  }, {
    tone: "success",
    label: "Looking good",
    meaning: "Ready to capture"
  }];
  return /*#__PURE__*/React.createElement("div", {
    style: {
      width: 760,
      padding: 32,
      background: "var(--white)",
      borderRadius: 16,
      boxShadow: "var(--shadow-card)",
      fontFamily: "var(--font-display)"
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 11,
      fontWeight: 700,
      color: "var(--teal-600)",
      letterSpacing: ".1em",
      textTransform: "uppercase",
      marginBottom: 8
    }
  }, "Camera feedback pill \u2014 system"), /*#__PURE__*/React.createElement("h2", {
    style: {
      margin: "0 0 8px",
      fontSize: 22,
      fontWeight: 700,
      color: "var(--navy)"
    }
  }, "One pill, three messages, three tones"), /*#__PURE__*/React.createElement("p", {
    style: {
      margin: "0 0 24px",
      fontSize: 13,
      lineHeight: 1.5,
      color: "var(--gray-600)",
      maxWidth: 600
    }
  }, "Mutually exclusive. Only one shows at a time. Shutter stays locked until ", /*#__PURE__*/React.createElement("b", null, "Looking good"), ". Tone carries meaning: neutral = framing hint, warning = quality issue, success = ready."), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "grid",
      gridTemplateColumns: "1fr 1fr",
      gap: "14px 24px",
      alignItems: "center"
    }
  }, states.map((s, i) => /*#__PURE__*/React.createElement(React.Fragment, {
    key: i
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      justifyContent: "flex-start"
    }
  }, /*#__PURE__*/React.createElement(Pill, {
    tone: s.tone
  }, s.label)), /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 12,
      color: "var(--gray-500)",
      letterSpacing: ".02em"
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      display: "inline-block",
      width: 8,
      height: 8,
      borderRadius: 999,
      background: s.tone === "warning" ? "var(--warning)" : s.tone === "success" ? "var(--success)" : "var(--gray-400)",
      marginRight: 8,
      verticalAlign: "middle"
    }
  }), s.meaning)))));
};
})(); } catch (e) { __ds_ns.__errors.push({ path: "pill-states.jsx", error: String((e && e.message) || e) }); }

// screens-liveness.jsx
try { (() => {
/* global React, Phone, TopBar, StepIndicator, Button, Pill, HelpBox, AuditFooter, ResultIcon, PhotoTile, ServiceList, Icon, Glyph */

// ============================================================
// SCREEN 04 - Liveness framing, NOT aligned
// ============================================================
window.Screen04 = function Screen04() {
  return /*#__PURE__*/React.createElement(Phone, {
    label: "04 Liveness framing not aligned",
    bg: "white"
  }, /*#__PURE__*/React.createElement(TopBar, null), /*#__PURE__*/React.createElement(StepIndicator, {
    active: 2
  }), /*#__PURE__*/React.createElement(Viewfinder, {
    aligned: false,
    hint: "Keep your face in the frame",
    bottomTitle: "Look straight",
    bottomSub: "Look directly at the camera",
    auto: false
  }));
};

// ============================================================
// SCREEN 05 - Liveness framing, ALIGNED
// ============================================================
window.Screen05 = function Screen05() {
  return /*#__PURE__*/React.createElement(Phone, {
    label: "05 Liveness framing aligned",
    bg: "white"
  }, /*#__PURE__*/React.createElement(TopBar, null), /*#__PURE__*/React.createElement(StepIndicator, {
    active: 2
  }), /*#__PURE__*/React.createElement(Viewfinder, {
    aligned: true,
    hint: "Looking good",
    bottomTitle: "Hold still",
    bottomSub: "Capturing now",
    auto: true
  }));
};

// ------------------------------------------------------------
// Viewfinder
// Top: hint pill. Center: dark camera view with oval cutout.
// Bottom: white instruction band with title + subtext + capture
// button. When auto=true, a floating "Auto in 2 seconds" pill
// hovers just above the white band.
// ------------------------------------------------------------
function Viewfinder({
  aligned,
  hint,
  bottomTitle,
  bottomSub,
  auto
}) {
  const ovalColor = aligned ? "var(--success)" : "rgba(255,255,255,.85)";
  return /*#__PURE__*/React.createElement("div", {
    style: {
      flex: 1,
      display: "flex",
      flexDirection: "column",
      padding: "0 16px 16px"
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      flex: 1,
      borderRadius: 20,
      overflow: "hidden",
      position: "relative",
      background: "#222a30",
      backgroundImage: "radial-gradient(circle at 30% 30%, #4a5359 0%, #1a2026 60%, #0e1418 100%)"
    }
  }, /*#__PURE__*/React.createElement(SilhouettePersona, {
    aligned: aligned
  }), /*#__PURE__*/React.createElement("svg", {
    width: "100%",
    height: "100%",
    viewBox: "0 0 320 480",
    preserveAspectRatio: "xMidYMid slice",
    style: {
      position: "absolute",
      inset: 0
    }
  }, /*#__PURE__*/React.createElement("defs", null, /*#__PURE__*/React.createElement("mask", {
    id: "oval-mask"
  }, /*#__PURE__*/React.createElement("rect", {
    width: "320",
    height: "480",
    fill: "white"
  }), /*#__PURE__*/React.createElement("ellipse", {
    cx: "160",
    cy: "200",
    rx: "115",
    ry: "145",
    fill: "black"
  }))), /*#__PURE__*/React.createElement("rect", {
    width: "320",
    height: "480",
    fill: "rgba(0,0,0,.32)",
    mask: "url(#oval-mask)"
  }), /*#__PURE__*/React.createElement("ellipse", {
    cx: "160",
    cy: "200",
    rx: "115",
    ry: "145",
    fill: "none",
    stroke: ovalColor,
    strokeWidth: aligned ? 3.5 : 2.5,
    strokeDasharray: aligned ? "none" : "6 8"
  })), /*#__PURE__*/React.createElement("div", {
    style: {
      position: "absolute",
      top: 20,
      left: 0,
      right: 0,
      display: "grid",
      placeItems: "center"
    }
  }, /*#__PURE__*/React.createElement(Pill, {
    tone: aligned ? "success_solid" : "dark",
    size: "md"
  }, aligned && /*#__PURE__*/React.createElement(Glyph, {
    name: "check",
    color: "#fff",
    size: 12
  }), hint)), auto && /*#__PURE__*/React.createElement("div", {
    style: {
      position: "absolute",
      left: 0,
      right: 0,
      bottom: 160,
      display: "grid",
      placeItems: "center"
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      fontSize: 13,
      fontWeight: 500,
      color: "#fff",
      background: "rgba(26, 32, 38, .55)",
      backdropFilter: "blur(8px)",
      WebkitBackdropFilter: "blur(8px)",
      borderRadius: 999,
      padding: "6px 12px",
      fontFamily: "inherit"
    }
  }, "Auto in 2 seconds")), /*#__PURE__*/React.createElement("div", {
    style: {
      position: "absolute",
      left: 0,
      right: 0,
      bottom: 0,
      background: "#fff",
      padding: "16px 24px 18px",
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      borderTop: "1px solid var(--gray-200)"
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 17,
      fontWeight: 700,
      color: "#1a2026",
      marginBottom: 2
    }
  }, bottomTitle), /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 13,
      color: "var(--gray-500)",
      marginBottom: 12
    }
  }, bottomSub), /*#__PURE__*/React.createElement(CaptureButton, {
    size: 56
  }))));
}

// Charcoal circular capture button with white outline camera icon.
// Size is configurable so the same component can serve mobile (56) and
// desktop (64).
function CaptureButton({
  size = 56
}) {
  return /*#__PURE__*/React.createElement("button", {
    "aria-label": "Take photo",
    style: {
      width: size,
      height: size,
      borderRadius: 999,
      background: "#1a2026",
      border: "none",
      display: "grid",
      placeItems: "center",
      color: "#fff",
      cursor: "pointer",
      boxShadow: "0 2px 8px rgba(15,23,42,.18)",
      transition: "transform .12s ease, background .15s ease"
    },
    onMouseDown: e => {
      e.currentTarget.style.transform = "scale(.96)";
    },
    onMouseUp: e => {
      e.currentTarget.style.transform = "";
    },
    onMouseLeave: e => {
      e.currentTarget.style.transform = "";
    }
  }, /*#__PURE__*/React.createElement("svg", {
    width: Math.round(size * 0.45),
    height: Math.round(size * 0.45),
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "#fff",
    strokeWidth: "1.8",
    strokeLinecap: "round",
    strokeLinejoin: "round"
  }, /*#__PURE__*/React.createElement("path", {
    d: "M3 7h4l2-2h6l2 2h4v12H3z"
  }), /*#__PURE__*/React.createElement("circle", {
    cx: "12",
    cy: "13",
    r: "4"
  })));
}
window.CaptureButton = CaptureButton;
function SilhouettePersona({
  aligned
}) {
  const scale = aligned ? 1 : 0.65;
  const offset = aligned ? 0 : -40;
  return /*#__PURE__*/React.createElement("svg", {
    width: "100%",
    height: "100%",
    viewBox: "0 0 320 480",
    preserveAspectRatio: "xMidYMid slice",
    style: {
      position: "absolute",
      inset: 0
    }
  }, /*#__PURE__*/React.createElement("g", {
    transform: `translate(${160 + offset} 200) scale(${scale}) translate(-160 -200)`
  }, /*#__PURE__*/React.createElement("ellipse", {
    cx: "160",
    cy: "180",
    rx: "62",
    ry: "78",
    fill: "#3a4248"
  }), /*#__PURE__*/React.createElement("path", {
    d: "M70 360 Q70 270 160 270 Q250 270 250 360 L250 440 L70 440 Z",
    fill: "#3a4248"
  })));
}

// ============================================================
// SCREEN 06 - Photo captured, confirm or retake
// ============================================================
window.Screen06 = function Screen06() {
  return /*#__PURE__*/React.createElement(Phone, {
    label: "06 Confirm or retake",
    bg: "white"
  }, /*#__PURE__*/React.createElement(TopBar, null), /*#__PURE__*/React.createElement(StepIndicator, {
    active: 2
  }), /*#__PURE__*/React.createElement("div", {
    style: {
      padding: "8px 24px 0",
      flex: 1,
      display: "flex",
      flexDirection: "column"
    }
  }, /*#__PURE__*/React.createElement("h1", {
    style: {
      fontSize: 22,
      fontWeight: 700,
      lineHeight: 1.2,
      margin: "8px 0 6px",
      color: "var(--navy)"
    }
  }, "Looks good?"), /*#__PURE__*/React.createElement("p", {
    style: {
      fontSize: 14,
      color: "var(--gray-600)",
      margin: "0 0 18px",
      lineHeight: 1.5
    }
  }, "Make sure your full face is visible, eyes open."), /*#__PURE__*/React.createElement("div", {
    style: {
      margin: "0 auto",
      width: 220,
      aspectRatio: "3/4",
      borderRadius: 18,
      overflow: "hidden",
      boxShadow: "0 0 0 1px var(--gray-200), 0 12px 32px rgba(17,24,39,.1)"
    }
  }, /*#__PURE__*/React.createElement(SelfieIllustration, null)), /*#__PURE__*/React.createElement("div", {
    style: {
      flex: 1
    }
  }), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      flexDirection: "column",
      gap: 10,
      padding: "20px 0"
    }
  }, /*#__PURE__*/React.createElement(Button, null, "Use this photo"), /*#__PURE__*/React.createElement(Button, {
    variant: "secondary",
    icon: /*#__PURE__*/React.createElement(Icon, {
      name: "refresh",
      size: 18,
      color: "var(--navy)"
    })
  }, "Retake"))));
};
function SelfieIllustration({
  blur = false
}) {
  return /*#__PURE__*/React.createElement("svg", {
    width: "100%",
    height: "100%",
    viewBox: "0 0 80 100",
    preserveAspectRatio: "xMidYMid slice",
    style: blur ? {
      filter: "blur(6px)"
    } : null
  }, /*#__PURE__*/React.createElement("defs", null, /*#__PURE__*/React.createElement("linearGradient", {
    id: "bg-grad",
    x1: "0",
    y1: "0",
    x2: "1",
    y2: "1"
  }, /*#__PURE__*/React.createElement("stop", {
    offset: "0",
    stopColor: "#dbe6ea"
  }), /*#__PURE__*/React.createElement("stop", {
    offset: "1",
    stopColor: "#b8c8d0"
  }))), /*#__PURE__*/React.createElement("rect", {
    width: "80",
    height: "100",
    fill: "url(#bg-grad)"
  }), /*#__PURE__*/React.createElement("ellipse", {
    cx: "40",
    cy: "40",
    rx: "16",
    ry: "20",
    fill: "#8e9da6"
  }), /*#__PURE__*/React.createElement("path", {
    d: "M12 100 Q12 62 40 62 Q68 62 68 100 Z",
    fill: "#8e9da6"
  }), /*#__PURE__*/React.createElement("circle", {
    cx: "34",
    cy: "38",
    r: "1.5",
    fill: "#39444a"
  }), /*#__PURE__*/React.createElement("circle", {
    cx: "46",
    cy: "38",
    r: "1.5",
    fill: "#39444a"
  }));
}
window.SelfieIllustration = SelfieIllustration;

// ============================================================
// SCREEN 07 - Liveness in progress (Loader 1)
// ============================================================
window.Screen07 = function Screen07() {
  return /*#__PURE__*/React.createElement(Phone, {
    label: "07 Liveness in progress",
    bg: "white"
  }, /*#__PURE__*/React.createElement(TopBar, null), /*#__PURE__*/React.createElement(StepIndicator, {
    active: 2,
    status: {
      2: "active"
    }
  }), /*#__PURE__*/React.createElement("div", {
    style: {
      padding: "8px 24px 0",
      flex: 1,
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      textAlign: "center"
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      width: 200,
      aspectRatio: "3/4",
      borderRadius: 18,
      overflow: "hidden",
      position: "relative",
      marginTop: 24,
      boxShadow: "0 0 0 1px var(--gray-200), 0 12px 32px rgba(17,24,39,.06)"
    }
  }, /*#__PURE__*/React.createElement(SelfieIllustration, null), /*#__PURE__*/React.createElement("div", {
    style: {
      position: "absolute",
      left: 0,
      right: 0,
      top: 0,
      height: "100%",
      background: "linear-gradient(180deg, transparent 0%, rgba(93,188,195,.35) 50%, transparent 100%)",
      animation: "scan 1.8s ease-in-out infinite"
    }
  }), /*#__PURE__*/React.createElement("div", {
    style: {
      position: "absolute",
      left: 0,
      right: 0,
      top: "50%",
      height: 2,
      background: "var(--teal)",
      boxShadow: "0 0 12px var(--teal)",
      animation: "scanline 1.8s ease-in-out infinite"
    }
  })), /*#__PURE__*/React.createElement("h2", {
    style: {
      fontSize: 18,
      fontWeight: 600,
      margin: "24px 0 6px",
      color: "var(--navy)"
    }
  }, "Checking your photo"), /*#__PURE__*/React.createElement("p", {
    style: {
      fontSize: 13,
      color: "var(--gray-500)",
      margin: 0
    }
  }, "Just a moment")), /*#__PURE__*/React.createElement("div", {
    style: {
      textAlign: "center",
      padding: "0 0 24px",
      color: "var(--gray-300)",
      fontSize: 11
    }
  }));
};

// SCREEN 07b - Liveness in progress (extended wait variant)
window.Screen07Extended = function Screen07Extended() {
  return /*#__PURE__*/React.createElement(Phone, {
    label: "07b Liveness extended wait",
    bg: "white"
  }, /*#__PURE__*/React.createElement(TopBar, null), /*#__PURE__*/React.createElement(StepIndicator, {
    active: 2,
    status: {
      2: "active"
    }
  }), /*#__PURE__*/React.createElement("div", {
    style: {
      padding: "8px 24px 0",
      flex: 1,
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      textAlign: "center"
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      width: 200,
      aspectRatio: "3/4",
      borderRadius: 18,
      overflow: "hidden",
      position: "relative",
      marginTop: 24,
      boxShadow: "0 0 0 1px var(--gray-200), 0 12px 32px rgba(17,24,39,.06)"
    }
  }, /*#__PURE__*/React.createElement(SelfieIllustration, null), /*#__PURE__*/React.createElement("div", {
    style: {
      position: "absolute",
      left: 0,
      right: 0,
      top: 0,
      height: "100%",
      background: "linear-gradient(180deg, transparent 0%, rgba(93,188,195,.35) 50%, transparent 100%)",
      animation: "scan 1.8s ease-in-out infinite"
    }
  }), /*#__PURE__*/React.createElement("div", {
    style: {
      position: "absolute",
      left: 0,
      right: 0,
      top: "50%",
      height: 2,
      background: "var(--teal)",
      boxShadow: "0 0 12px var(--teal)",
      animation: "scanline 1.8s ease-in-out infinite"
    }
  })), /*#__PURE__*/React.createElement("h2", {
    style: {
      fontSize: 18,
      fontWeight: 600,
      margin: "24px 0 6px",
      color: "var(--navy)"
    }
  }, "Checking your photo"), /*#__PURE__*/React.createElement("p", {
    style: {
      fontSize: 13,
      color: "var(--gray-500)",
      margin: 0,
      lineHeight: 1.5,
      maxWidth: 280
    }
  }, "Almost done"), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      gap: 6,
      marginTop: 24
    }
  }, [0, 1, 2].map(i => /*#__PURE__*/React.createElement("div", {
    key: i,
    style: {
      width: 8,
      height: 8,
      borderRadius: 999,
      background: "var(--teal)",
      animation: `dot 1.4s ease-in-out ${i * 0.16}s infinite`
    }
  })))), /*#__PURE__*/React.createElement("div", {
    style: {
      textAlign: "center",
      padding: "0 0 24px",
      color: "var(--gray-300)",
      fontSize: 11
    }
  }));
};

// ============================================================
// SCREEN 08 - Liveness passed (TRANSITION MOMENT) - retained for legacy
// ============================================================
window.Screen08 = function Screen08() {
  return /*#__PURE__*/React.createElement(Phone, {
    label: "08 Liveness passed transition",
    bg: "white"
  }, /*#__PURE__*/React.createElement(TopBar, null), /*#__PURE__*/React.createElement(StepIndicator, {
    active: 2,
    status: {
      1: "complete",
      2: "complete"
    }
  }), /*#__PURE__*/React.createElement("div", {
    style: {
      padding: "8px 24px 0",
      flex: 1,
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      textAlign: "center",
      justifyContent: "center"
    }
  }, /*#__PURE__*/React.createElement(ResultIcon, {
    tone: "success"
  }), /*#__PURE__*/React.createElement("h1", {
    style: {
      fontSize: 24,
      fontWeight: 700,
      margin: "20px 0 10px",
      color: "var(--navy)"
    }
  }, "Live photo confirmed"), /*#__PURE__*/React.createElement("p", {
    style: {
      fontSize: 15,
      lineHeight: 1.5,
      color: "var(--gray-600)",
      margin: "0 0 24px",
      maxWidth: 280
    }
  }, "One more step. Comparing this photo with your ID.")));
};

// ============================================================
// SCREEN 09 - Photo check, second beat (Face Match running in backend)
// ============================================================
window.Screen09 = function Screen09() {
  return /*#__PURE__*/React.createElement(Phone, {
    label: "09 Photo check, confirming",
    bg: "white"
  }, /*#__PURE__*/React.createElement(TopBar, null), /*#__PURE__*/React.createElement(StepIndicator, {
    active: 2,
    status: {
      2: "active"
    }
  }), /*#__PURE__*/React.createElement("div", {
    style: {
      padding: "8px 24px 0",
      flex: 1,
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      textAlign: "center"
    }
  }, /*#__PURE__*/React.createElement(SelfieWithRing, null), /*#__PURE__*/React.createElement("h2", {
    style: {
      fontSize: 18,
      fontWeight: 600,
      margin: "24px 0 6px",
      color: "var(--navy)"
    }
  }, "Checking your photo"), /*#__PURE__*/React.createElement("p", {
    style: {
      fontSize: 13,
      color: "var(--gray-500)",
      margin: 0
    }
  }, "Confirming it's you")), /*#__PURE__*/React.createElement("div", {
    style: {
      textAlign: "center",
      padding: "0 0 24px",
      color: "var(--gray-300)",
      fontSize: 11
    }
  }));
};
window.Screen09Extended = function Screen09Extended() {
  return /*#__PURE__*/React.createElement(Phone, {
    label: "09b Photo check extended wait",
    bg: "white"
  }, /*#__PURE__*/React.createElement(TopBar, null), /*#__PURE__*/React.createElement(StepIndicator, {
    active: 2,
    status: {
      2: "active"
    }
  }), /*#__PURE__*/React.createElement("div", {
    style: {
      padding: "8px 24px 0",
      flex: 1,
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      textAlign: "center"
    }
  }, /*#__PURE__*/React.createElement(SelfieWithRing, null), /*#__PURE__*/React.createElement("h2", {
    style: {
      fontSize: 18,
      fontWeight: 600,
      margin: "24px 0 6px",
      color: "var(--navy)"
    }
  }, "Checking your photo"), /*#__PURE__*/React.createElement("p", {
    style: {
      fontSize: 13,
      color: "var(--gray-500)",
      margin: 0
    }
  }, "Almost done")));
};
function SelfieWithRing() {
  return /*#__PURE__*/React.createElement("div", {
    style: {
      width: 200,
      aspectRatio: "3/4",
      marginTop: 24,
      position: "relative",
      display: "flex",
      alignItems: "center",
      justifyContent: "center"
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      width: 200,
      aspectRatio: "3/4",
      borderRadius: 18,
      overflow: "hidden",
      boxShadow: "0 0 0 1px var(--gray-200), 0 12px 32px rgba(17,24,39,.06)",
      position: "relative"
    }
  }, /*#__PURE__*/React.createElement(SelfieIllustration, null)), /*#__PURE__*/React.createElement("svg", {
    width: "calc(100% + 28px)",
    height: "calc(100% + 28px)",
    viewBox: "0 0 220 280",
    style: {
      position: "absolute",
      inset: -14,
      pointerEvents: "none"
    }
  }, /*#__PURE__*/React.createElement("rect", {
    x: "6",
    y: "6",
    width: "208",
    height: "268",
    rx: "24",
    ry: "24",
    fill: "none",
    stroke: "var(--teal-50)",
    strokeWidth: "4"
  }), /*#__PURE__*/React.createElement("rect", {
    x: "6",
    y: "6",
    width: "208",
    height: "268",
    rx: "24",
    ry: "24",
    fill: "none",
    stroke: "var(--teal)",
    strokeWidth: "4",
    strokeDasharray: "180 800",
    strokeDashoffset: "0",
    strokeLinecap: "round",
    style: {
      animation: "ring-sweep 2.4s linear infinite",
      filter: "drop-shadow(0 0 8px rgba(93,188,195,.45))"
    }
  })));
}
})(); } catch (e) { __ds_ns.__errors.push({ path: "screens-liveness.jsx", error: String((e && e.message) || e) }); }

// screens-outcomes.jsx
try { (() => {
/* global React, Phone, TopBar, StepIndicator, Button, Pill, HelpBox, ResultIcon, PhotoTile, ServiceList, Icon, Glyph, SelfieIllustration */

// ============================================================
// SCREEN 10 - Both passed (Success)
// ============================================================
window.Screen10 = function Screen10() {
  return /*#__PURE__*/React.createElement(Phone, {
    label: "10 Both passed success",
    bg: "white"
  }, /*#__PURE__*/React.createElement(TopBar, null), /*#__PURE__*/React.createElement(StepIndicator, {
    active: 2,
    status: {
      1: "complete",
      2: "complete"
    }
  }), /*#__PURE__*/React.createElement("div", {
    style: {
      padding: "8px 24px 0",
      flex: 1,
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      textAlign: "center"
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      marginTop: 24
    }
  }, /*#__PURE__*/React.createElement(ResultIcon, {
    tone: "success"
  })), /*#__PURE__*/React.createElement("h1", {
    style: {
      fontSize: 26,
      fontWeight: 700,
      margin: "20px 0 8px",
      color: "var(--navy)"
    }
  }, "You are verified"), /*#__PURE__*/React.createElement("p", {
    style: {
      fontSize: 14,
      lineHeight: 1.5,
      color: "var(--gray-600)",
      margin: "0 0 24px",
      maxWidth: 280
    }
  }, "Thanks. Taking you back to your return now."), /*#__PURE__*/React.createElement("div", {
    style: {
      width: "100%"
    }
  }, /*#__PURE__*/React.createElement(ServiceList, {
    items: [{
      label: "ID document",
      status: "done"
    }, {
      label: "Photo check",
      status: "done"
    }]
  })), /*#__PURE__*/React.createElement("div", {
    style: {
      flex: 1
    }
  })), /*#__PURE__*/React.createElement("div", {
    style: {
      padding: "0 24px 20px",
      display: "flex",
      flexDirection: "column",
      gap: 8
    }
  }, /*#__PURE__*/React.createElement(Button, {
    icon: /*#__PURE__*/React.createElement(Icon, {
      name: "arrow-right",
      size: 18,
      color: "var(--white)"
    })
  }, "Continue"), /*#__PURE__*/React.createElement("p", {
    style: {
      fontSize: 11,
      color: "var(--gray-400)",
      textAlign: "center",
      margin: 0
    }
  }, "Returning automatically in 4 seconds")));
};

// Shared bits for failure screens (AttemptCounter kept but unused on recoverable
// screens after Oct rev — attempt counter is hidden per latest direction).
function AttemptCounter({
  current,
  total,
  exhausted
}) {
  return /*#__PURE__*/React.createElement("div", {
    style: {
      display: "inline-flex",
      alignItems: "center",
      gap: 6,
      padding: "5px 10px",
      borderRadius: 999,
      background: exhausted ? "rgba(239,68,68,.08)" : "rgba(245,158,11,.10)",
      color: exhausted ? "var(--danger)" : "var(--warning-700, #b45309)",
      fontSize: 11,
      fontWeight: 600,
      letterSpacing: ".02em",
      margin: "0 auto"
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      width: 6,
      height: 6,
      borderRadius: 999,
      background: "currentColor"
    }
  }), exhausted ? "0 attempts left" : `Attempt ${current} of ${total}`);
}

// ============================================================
// SCREEN 11 - Liveness failed, RECOVERABLE (Pattern B: reason as subhead)
// Default reason: no_live_face. See Screen11b/Screen11c for other reasons.
// ============================================================
function LivenessRecoverable({
  label,
  title,
  subhead,
  tips
}) {
  return /*#__PURE__*/React.createElement(Phone, {
    label: label,
    bg: "white"
  }, /*#__PURE__*/React.createElement(TopBar, null), /*#__PURE__*/React.createElement(StepIndicator, {
    active: 2,
    status: {
      1: "complete",
      2: "failed"
    }
  }), /*#__PURE__*/React.createElement("div", {
    style: {
      padding: "8px 24px 0",
      flex: 1,
      display: "flex",
      flexDirection: "column"
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      margin: "12px auto 0"
    }
  }, /*#__PURE__*/React.createElement(ResultIcon, {
    tone: "warning"
  })), /*#__PURE__*/React.createElement("h1", {
    style: {
      fontSize: 22,
      fontWeight: 700,
      margin: "18px 0 6px",
      color: "var(--navy)",
      textAlign: "center"
    }
  }, title), /*#__PURE__*/React.createElement("p", {
    style: {
      fontSize: 14,
      lineHeight: 1.5,
      color: "var(--gray-600)",
      margin: "0 0 18px",
      textAlign: "center"
    }
  }, subhead), /*#__PURE__*/React.createElement(HelpBox, {
    tone: "warning",
    title: "For your next photo",
    items: tips
  }), /*#__PURE__*/React.createElement("div", {
    style: {
      flex: 1
    }
  }), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      flexDirection: "column",
      gap: 10,
      padding: "20px 0"
    }
  }, /*#__PURE__*/React.createElement(Button, {
    icon: /*#__PURE__*/React.createElement(Icon, {
      name: "refresh",
      size: 18,
      color: "var(--white)"
    })
  }, "Try again"), /*#__PURE__*/React.createElement(Button, {
    variant: "secondary"
  }, "Try later"))));
}
window.Screen11 = function Screen11() {
  return /*#__PURE__*/React.createElement(LivenessRecoverable, {
    label: "11 Liveness failed - no live face",
    title: "Multiple faces were detected in the frame",
    subhead: "Only your face should be visible.",
    tips: ["Make sure no one else is in the frame", "Move to a quieter spot or turn away from screens showing faces", "Remove printed photos or posters with faces from view"]
  });
};
window.Screen11b = function Screen11b() {
  return /*#__PURE__*/React.createElement(LivenessRecoverable, {
    label: "11b Liveness failed - no face detected",
    title: "We could not see your face",
    subhead: "Hold the camera in front of your face and try again.",
    tips: ["Hold the camera in front of your face", "Make sure your full face is inside the frame", "Find a well-lit spot"]
  });
};

// ============================================================
// SCREEN 12 - Liveness failed, TERMINAL
// ============================================================
window.Screen12 = function Screen12() {
  return /*#__PURE__*/React.createElement(Phone, {
    label: "12 Liveness failed (terminal)",
    bg: "white"
  }, /*#__PURE__*/React.createElement(TopBar, null), /*#__PURE__*/React.createElement(StepIndicator, {
    active: 2,
    status: {
      1: "complete",
      2: "failed"
    }
  }), /*#__PURE__*/React.createElement("div", {
    style: {
      padding: "8px 24px 0",
      flex: 1,
      display: "flex",
      flexDirection: "column"
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      margin: "12px auto 0"
    }
  }, /*#__PURE__*/React.createElement(ResultIcon, {
    tone: "danger"
  })), /*#__PURE__*/React.createElement("h1", {
    style: {
      fontSize: 22,
      fontWeight: 700,
      margin: "18px 0 8px",
      color: "var(--navy)",
      textAlign: "center",
      lineHeight: 1.25
    }
  }, "We could not confirm a live photo"), /*#__PURE__*/React.createElement("p", {
    style: {
      fontSize: 14,
      lineHeight: 1.5,
      color: "var(--gray-600)",
      margin: "0 0 12px",
      textAlign: "center"
    }
  }, "This step is now closed. You can safely return to your previous app or page whenever you are ready."), /*#__PURE__*/React.createElement("div", {
    style: {
      flex: 1
    }
  }), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      flexDirection: "column",
      gap: 10,
      padding: "20px 0"
    }
  }, /*#__PURE__*/React.createElement(Button, null, "Close"))));
};

// ============================================================
// SCREEN 13 - Face Match failed, RECOVERABLE (Pattern B: reason as subhead)
// ============================================================
window.Screen13 = function Screen13() {
  return /*#__PURE__*/React.createElement(Phone, {
    label: "13 Face match failed (recoverable)",
    bg: "white"
  }, /*#__PURE__*/React.createElement(TopBar, null), /*#__PURE__*/React.createElement(StepIndicator, {
    active: 2,
    status: {
      1: "complete",
      2: "failed"
    }
  }), /*#__PURE__*/React.createElement("div", {
    style: {
      padding: "8px 24px 0",
      flex: 1,
      display: "flex",
      flexDirection: "column"
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      margin: "12px auto 0"
    }
  }, /*#__PURE__*/React.createElement(ResultIcon, {
    tone: "warning"
  })), /*#__PURE__*/React.createElement("h1", {
    style: {
      fontSize: 22,
      fontWeight: 700,
      margin: "18px 0 6px",
      color: "var(--navy)",
      textAlign: "center"
    }
  }, "This photo did not match your ID photo."), /*#__PURE__*/React.createElement("p", {
    style: {
      fontSize: 14,
      lineHeight: 1.5,
      color: "var(--gray-600)",
      margin: "0 0 18px",
      textAlign: "center"
    }
  }, "A clearer photo usually fixes this."), /*#__PURE__*/React.createElement(HelpBox, {
    tone: "warning",
    title: "For your next photo",
    items: ["Find a well-lit room, no backlight behind you", "Remove glasses or anything covering your face", "Hold the camera at eye level, an arm's length away"]
  }), /*#__PURE__*/React.createElement("div", {
    style: {
      flex: 1
    }
  }), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      flexDirection: "column",
      gap: 10,
      padding: "20px 0"
    }
  }, /*#__PURE__*/React.createElement(Button, {
    icon: /*#__PURE__*/React.createElement(Icon, {
      name: "refresh",
      size: 18,
      color: "var(--white)"
    })
  }, "Try again"), /*#__PURE__*/React.createElement(Button, {
    variant: "secondary"
  }, "Try later"))));
};

// ============================================================
// SCREEN 14 - Face Match failed, TERMINAL
// ============================================================
window.Screen14 = function Screen14() {
  return /*#__PURE__*/React.createElement(Phone, {
    label: "14 Face match failed (terminal)",
    bg: "white"
  }, /*#__PURE__*/React.createElement(TopBar, null), /*#__PURE__*/React.createElement(StepIndicator, {
    active: 2,
    status: {
      1: "complete",
      2: "failed"
    }
  }), /*#__PURE__*/React.createElement("div", {
    style: {
      padding: "8px 24px 0",
      flex: 1,
      display: "flex",
      flexDirection: "column"
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      margin: "12px auto 0"
    }
  }, /*#__PURE__*/React.createElement(ResultIcon, {
    tone: "danger"
  })), /*#__PURE__*/React.createElement("h1", {
    style: {
      fontSize: 22,
      fontWeight: 700,
      margin: "18px 0 8px",
      color: "var(--navy)",
      textAlign: "center",
      lineHeight: 1.25
    }
  }, "We could not match the photo with your ID"), /*#__PURE__*/React.createElement("p", {
    style: {
      fontSize: 14,
      lineHeight: 1.5,
      color: "var(--gray-600)",
      margin: "0 0 12px",
      textAlign: "center"
    }
  }, "This step is now closed. You can safely return to your previous app or page whenever you are ready."), /*#__PURE__*/React.createElement("div", {
    style: {
      flex: 1
    }
  }), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      flexDirection: "column",
      gap: 10,
      padding: "20px 0"
    }
  }, /*#__PURE__*/React.createElement(Button, null, "Close"))));
};

// ============================================================
// SCREEN 15 - No face detected
// ============================================================
window.Screen15 = function Screen15() {
  return /*#__PURE__*/React.createElement(Phone, {
    label: "15 No face detected",
    bg: "white"
  }, /*#__PURE__*/React.createElement(TopBar, null), /*#__PURE__*/React.createElement(StepIndicator, {
    active: 2,
    status: {
      1: "complete",
      2: "active"
    }
  }), /*#__PURE__*/React.createElement("div", {
    style: {
      padding: "8px 24px 0",
      flex: 1,
      display: "flex",
      flexDirection: "column"
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      margin: "12px auto 0"
    }
  }, /*#__PURE__*/React.createElement(ResultIcon, {
    tone: "neutral"
  })), /*#__PURE__*/React.createElement("h1", {
    style: {
      fontSize: 22,
      fontWeight: 700,
      margin: "18px 0 8px",
      color: "var(--navy)",
      textAlign: "center"
    }
  }, "We did not see a face"), /*#__PURE__*/React.createElement("p", {
    style: {
      fontSize: 14,
      lineHeight: 1.5,
      color: "var(--gray-600)",
      margin: "0 0 18px",
      textAlign: "center"
    }
  }, "Hold the camera in front of your face and try again."), /*#__PURE__*/React.createElement(HelpBox, {
    title: "A few things to check",
    items: ["Make sure the camera is pointed at your face", "Step back so your whole head fits in the oval", "Move into better light if the room is dim"]
  }), /*#__PURE__*/React.createElement("div", {
    style: {
      flex: 1
    }
  }), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      flexDirection: "column",
      gap: 10,
      padding: "20px 0"
    }
  }, /*#__PURE__*/React.createElement(Button, {
    icon: /*#__PURE__*/React.createElement(Icon, {
      name: "refresh",
      size: 18,
      color: "var(--white)"
    })
  }, "Try again"))));
};

// ============================================================
// SCREEN 16 - Photo quality rejected (blurry pre-validation)
// ============================================================
window.Screen16 = function Screen16() {
  return /*#__PURE__*/React.createElement(Phone, {
    label: "16 Photo quality blurry",
    bg: "white"
  }, /*#__PURE__*/React.createElement(TopBar, null), /*#__PURE__*/React.createElement(StepIndicator, {
    active: 2,
    status: {
      1: "complete",
      2: "active"
    }
  }), /*#__PURE__*/React.createElement("div", {
    style: {
      padding: "8px 24px 0",
      flex: 1,
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      textAlign: "center"
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      margin: "8px 0 16px"
    }
  }, /*#__PURE__*/React.createElement(ResultIcon, {
    tone: "warning"
  })), /*#__PURE__*/React.createElement("h1", {
    style: {
      fontSize: 22,
      fontWeight: 700,
      margin: "0 0 8px",
      color: "var(--navy)"
    }
  }, "The photo is a bit blurry"), /*#__PURE__*/React.createElement("p", {
    style: {
      fontSize: 14,
      lineHeight: 1.5,
      color: "var(--gray-600)",
      margin: "0 0 16px"
    }
  }, "Hold steady and try once more."), /*#__PURE__*/React.createElement("div", {
    style: {
      width: 140,
      aspectRatio: "3/4",
      borderRadius: 14,
      overflow: "hidden",
      boxShadow: "0 0 0 1px var(--gray-200)"
    }
  }, /*#__PURE__*/React.createElement(SelfieIllustration, {
    blur: true
  })), /*#__PURE__*/React.createElement("div", {
    style: {
      flex: 1
    }
  }), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      flexDirection: "column",
      gap: 10,
      padding: "20px 0",
      width: "100%"
    }
  }, /*#__PURE__*/React.createElement(Button, {
    icon: /*#__PURE__*/React.createElement(Icon, {
      name: "camera",
      size: 18,
      color: "var(--white)"
    })
  }, "Take a new photo"), /*#__PURE__*/React.createElement(Button, {
    variant: "secondary"
  }, "Try later"))));
};

// ============================================================
// SCREEN 17 - Network or service issue
// ============================================================
window.Screen17 = function Screen17() {
  return /*#__PURE__*/React.createElement(Phone, {
    label: "17 Network or service issue",
    bg: "white"
  }, /*#__PURE__*/React.createElement(TopBar, null), /*#__PURE__*/React.createElement(StepIndicator, {
    active: 2,
    status: {
      1: "complete",
      2: "active"
    }
  }), /*#__PURE__*/React.createElement("div", {
    style: {
      padding: "8px 24px 0",
      flex: 1,
      display: "flex",
      flexDirection: "column"
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      margin: "12px auto 0"
    }
  }, /*#__PURE__*/React.createElement(ResultIcon, {
    tone: "info"
  })), /*#__PURE__*/React.createElement("h1", {
    style: {
      fontSize: 22,
      fontWeight: 700,
      margin: "18px 0 8px",
      color: "var(--navy)",
      textAlign: "center"
    }
  }, "Connection issue on our side"), /*#__PURE__*/React.createElement("p", {
    style: {
      fontSize: 14,
      lineHeight: 1.5,
      color: "var(--gray-600)",
      margin: "0 0 16px",
      textAlign: "center"
    }
  }, "We could not finish checking your photo. Your photo is saved, no need to retake it."), /*#__PURE__*/React.createElement("div", {
    style: {
      background: "var(--gray-50)",
      borderRadius: 10,
      padding: "10px 12px",
      fontFamily: "var(--font-mono)",
      fontSize: 11,
      color: "var(--gray-600)",
      textAlign: "center"
    }
  }, "ref VLF-LV-2026-0511-A47C29"), /*#__PURE__*/React.createElement("div", {
    style: {
      flex: 1
    }
  }), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      flexDirection: "column",
      gap: 10,
      padding: "20px 0"
    }
  }, /*#__PURE__*/React.createElement(Button, {
    icon: /*#__PURE__*/React.createElement(Icon, {
      name: "refresh",
      size: 18,
      color: "var(--white)"
    })
  }, "Try again"), /*#__PURE__*/React.createElement(Button, {
    variant: "secondary"
  }, "Close"))));
};

// ============================================================
// SCREEN 18 - Session expired
// ============================================================
window.Screen18 = function Screen18() {
  return /*#__PURE__*/React.createElement(Phone, {
    label: "18 Session expired",
    bg: "white"
  }, /*#__PURE__*/React.createElement(TopBar, null), /*#__PURE__*/React.createElement("div", {
    style: {
      padding: "24px 24px 0",
      flex: 1,
      display: "flex",
      flexDirection: "column"
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      margin: "20px auto 0"
    }
  }, /*#__PURE__*/React.createElement(ResultIcon, {
    tone: "clock"
  })), /*#__PURE__*/React.createElement("h1", {
    style: {
      fontSize: 24,
      fontWeight: 700,
      margin: "20px 0 8px",
      color: "var(--navy)",
      textAlign: "center"
    }
  }, "This page timed out"), /*#__PURE__*/React.createElement("p", {
    style: {
      fontSize: 14,
      lineHeight: 1.5,
      color: "var(--gray-600)",
      margin: "0 0 24px",
      textAlign: "center"
    }
  }, "Your return is still saved. Tap below to start the photo step again."), /*#__PURE__*/React.createElement("div", {
    style: {
      flex: 1
    }
  }), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      flexDirection: "column",
      gap: 10,
      padding: "20px 0"
    }
  }, /*#__PURE__*/React.createElement(Button, null, "Restart photo check"), /*#__PURE__*/React.createElement(Button, {
    variant: "secondary"
  }, "Close"))));
};

// ============================================================
// SCREEN 19 - Timer expired (capture window)
// ============================================================
window.Screen19 = function Screen19() {
  return /*#__PURE__*/React.createElement(Phone, {
    label: "19 Timer expired",
    bg: "white"
  }, /*#__PURE__*/React.createElement(TopBar, null), /*#__PURE__*/React.createElement(StepIndicator, {
    active: 2,
    status: {
      1: "complete",
      2: "failed"
    }
  }), /*#__PURE__*/React.createElement("div", {
    style: {
      padding: "8px 24px 0",
      flex: 1,
      display: "flex",
      flexDirection: "column"
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      margin: "12px auto 0"
    }
  }, /*#__PURE__*/React.createElement(ResultIcon, {
    tone: "clock"
  })), /*#__PURE__*/React.createElement("h1", {
    style: {
      fontSize: 22,
      fontWeight: 700,
      margin: "18px 0 6px",
      color: "var(--navy)",
      textAlign: "center"
    }
  }, "Time is up for this photo"), /*#__PURE__*/React.createElement("p", {
    style: {
      fontSize: 14,
      lineHeight: 1.5,
      color: "var(--gray-600)",
      margin: "0 0 18px",
      textAlign: "center"
    }
  }, "The capture window closed before we got a clear photo. You can start again whenever you are ready."), /*#__PURE__*/React.createElement(HelpBox, {
    tone: "warning",
    title: "Before you try again",
    items: ["Find a well-lit spot, no backlight behind you", "Hold the camera at eye level, an arm's length away", "Keep your face in the frame and stay still"]
  }), /*#__PURE__*/React.createElement("div", {
    style: {
      flex: 1
    }
  }), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      flexDirection: "column",
      gap: 10,
      padding: "20px 0"
    }
  }, /*#__PURE__*/React.createElement(Button, {
    icon: /*#__PURE__*/React.createElement(Icon, {
      name: "refresh",
      size: 18,
      color: "var(--white)"
    })
  }, "Try again"), /*#__PURE__*/React.createElement(Button, {
    variant: "secondary"
  }, "Try later"))));
};
})(); } catch (e) { __ds_ns.__errors.push({ path: "screens-outcomes.jsx", error: String((e && e.message) || e) }); }

// screens-preflight.jsx
try { (() => {
/* global React, Phone, TopBar, StepIndicator, Button, Pill, HelpBox, ResultIcon, Icon, Glyph */

// ============================================================
// SCREEN 01 - Intro and pre-check (MERGED)
// ============================================================
window.Screen01 = function Screen01() {
  const checks = [{
    icon: "sun",
    label: "Find a well-lit spot"
  }, {
    icon: "glasses",
    label: "Take off your glasses"
  }, {
    icon: "mask",
    label: "Remove any face mask"
  }, {
    icon: "headphones",
    label: "Take off headphones, caps, and anything covering your face"
  }, {
    icon: "face-frame",
    label: "Keep your full face in the frame"
  }];
  return /*#__PURE__*/React.createElement(Phone, {
    label: "01 Intro and pre-check",
    bg: "white"
  }, /*#__PURE__*/React.createElement(TopBar, null), /*#__PURE__*/React.createElement(StepIndicator, {
    active: 2
  }), /*#__PURE__*/React.createElement("div", {
    style: {
      padding: "8px 24px 0",
      flex: 1,
      display: "flex",
      flexDirection: "column",
      overflow: "hidden"
    }
  }, /*#__PURE__*/React.createElement("h1", {
    style: {
      fontSize: 23,
      fontWeight: 700,
      lineHeight: 1.2,
      margin: "8px 0 8px",
      color: "var(--navy)",
      letterSpacing: "-.01em"
    }
  }, "Let us take a photo of you."), /*#__PURE__*/React.createElement("p", {
    style: {
      fontSize: 14,
      lineHeight: 1.5,
      color: "var(--gray-600)",
      margin: "0 0 14px"
    }
  }, "A quick identity check to keep your account safe."), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      gap: 8,
      flexWrap: "wrap",
      marginBottom: 16
    }
  }, /*#__PURE__*/React.createElement(Pill, {
    tone: "neutral",
    size: "sm",
    icon: /*#__PURE__*/React.createElement(Icon, {
      name: "clock",
      size: 12,
      color: "var(--gray-700)"
    })
  }, "About 10 seconds"), /*#__PURE__*/React.createElement(Pill, {
    tone: "teal",
    size: "sm",
    icon: /*#__PURE__*/React.createElement(Icon, {
      name: "lock",
      size: 12,
      color: "var(--navy)"
    })
  }, "Not shared with anyone else")), /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 11,
      fontWeight: 700,
      color: "var(--gray-500)",
      letterSpacing: ".08em",
      textTransform: "uppercase",
      margin: "4px 0 8px"
    }
  }, "Before we start"), /*#__PURE__*/React.createElement("ul", {
    style: {
      listStyle: "none",
      margin: 0,
      padding: 0,
      display: "flex",
      flexDirection: "column"
    }
  }, checks.map((c, i) => /*#__PURE__*/React.createElement("li", {
    key: i,
    style: {
      display: "flex",
      alignItems: "center",
      gap: 12,
      padding: "10px 2px",
      borderBottom: i < checks.length - 1 ? "1px solid var(--gray-100)" : "none"
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      width: 32,
      height: 32,
      borderRadius: 9,
      background: "var(--gray-50)",
      display: "grid",
      placeItems: "center",
      flexShrink: 0
    }
  }, /*#__PURE__*/React.createElement(Icon, {
    name: c.icon,
    size: 18
  })), /*#__PURE__*/React.createElement("span", {
    style: {
      fontSize: 13,
      fontWeight: 500,
      color: "var(--navy)",
      lineHeight: 1.35
    }
  }, c.label)))), /*#__PURE__*/React.createElement("div", {
    style: {
      flex: 1
    }
  }), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      flexDirection: "column",
      gap: 10,
      padding: "12px 0 20px"
    }
  }, /*#__PURE__*/React.createElement(Button, null, "I am ready"), /*#__PURE__*/React.createElement(Button, {
    variant: "secondary"
  }, "Back"))));
};

// ============================================================
// SCREEN 02 - Camera permission ask
// ============================================================
window.Screen02 = function Screen02() {
  return /*#__PURE__*/React.createElement(Phone, {
    label: "02 Camera permission ask",
    bg: "surface"
  }, /*#__PURE__*/React.createElement(TopBar, null), /*#__PURE__*/React.createElement("div", {
    style: {
      padding: "8px 24px 0",
      flex: 1,
      display: "flex",
      flexDirection: "column"
    }
  }, /*#__PURE__*/React.createElement(StepIndicator, {
    active: 2
  }), /*#__PURE__*/React.createElement("div", {
    style: {
      margin: "16px 0 24px",
      position: "relative",
      background: "var(--white)",
      borderRadius: 18,
      boxShadow: "var(--shadow-card)",
      padding: 16,
      border: "1px solid var(--gray-200)"
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      gap: 10,
      alignItems: "center",
      marginBottom: 12
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      width: 28,
      height: 28,
      borderRadius: 8,
      background: "var(--gray-100)",
      display: "grid",
      placeItems: "center"
    }
  }, /*#__PURE__*/React.createElement(Icon, {
    name: "camera",
    size: 16
  })), /*#__PURE__*/React.createElement("div", {
    style: {
      flex: 1,
      fontSize: 12.5,
      color: "var(--gray-700)"
    }
  }, /*#__PURE__*/React.createElement("strong", {
    style: {
      color: "var(--navy)"
    }
  }, "valify..portal"), " wants to use your camera")), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      gap: 8
    }
  }, /*#__PURE__*/React.createElement("button", {
    style: {
      flex: 1,
      padding: "8px 0",
      fontSize: 12,
      borderRadius: 8,
      background: "var(--gray-100)",
      border: "none",
      color: "var(--gray-600)",
      fontFamily: "inherit",
      fontWeight: 500
    }
  }, "Block"), /*#__PURE__*/React.createElement("button", {
    style: {
      flex: 1,
      padding: "8px 0",
      fontSize: 12,
      borderRadius: 8,
      background: "var(--navy)",
      border: "none",
      color: "var(--white)",
      fontFamily: "inherit",
      fontWeight: 600,
      boxShadow: "0 0 0 3px var(--teal-50), 0 0 0 4px var(--teal)"
    }
  }, "Allow")), /*#__PURE__*/React.createElement("div", {
    style: {
      position: "absolute",
      right: 18,
      bottom: -28,
      color: "var(--teal-600)"
    }
  }, /*#__PURE__*/React.createElement("svg", {
    width: "32",
    height: "32",
    viewBox: "0 0 32 32",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: "2",
    strokeLinecap: "round"
  }, /*#__PURE__*/React.createElement("path", {
    d: "M22 6 14 22 11 16 4 14"
  }), /*#__PURE__*/React.createElement("path", {
    d: "m22 6-7 1M22 6l-1 7"
  })))), /*#__PURE__*/React.createElement("h1", {
    style: {
      fontSize: 22,
      fontWeight: 700,
      lineHeight: 1.25,
      margin: "12px 0 8px",
      color: "var(--navy)"
    }
  }, "Allow the camera to take your photo"), /*#__PURE__*/React.createElement("p", {
    style: {
      fontSize: 14,
      lineHeight: 1.5,
      color: "var(--gray-600)",
      margin: "0 0 20px"
    }
  }, "Your browser will ask next. Tap Allow when it does."), /*#__PURE__*/React.createElement("div", {
    style: {
      flex: 1
    }
  }), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      flexDirection: "column",
      gap: 10,
      paddingBottom: 20
    }
  }, /*#__PURE__*/React.createElement(Button, null, "Continue"), /*#__PURE__*/React.createElement(Button, {
    variant: "secondary"
  }, "Back"))));
};

// ============================================================
// SCREEN 03 - Camera permission denied
// ============================================================
window.Screen03 = function Screen03() {
  return /*#__PURE__*/React.createElement(Phone, {
    label: "03 Camera denied recovery",
    bg: "white"
  }, /*#__PURE__*/React.createElement(TopBar, null), /*#__PURE__*/React.createElement("div", {
    style: {
      padding: "8px 24px 0",
      flex: 1,
      display: "flex",
      flexDirection: "column"
    }
  }, /*#__PURE__*/React.createElement(StepIndicator, {
    active: 2
  }), /*#__PURE__*/React.createElement("div", {
    style: {
      padding: "20px 0 8px"
    }
  }, /*#__PURE__*/React.createElement(ResultIcon, {
    tone: "warning"
  })), /*#__PURE__*/React.createElement("h1", {
    style: {
      fontSize: 22,
      fontWeight: 700,
      lineHeight: 1.25,
      margin: "16px 0 8px",
      color: "var(--navy)",
      textAlign: "center"
    }
  }, "Camera access is off"), /*#__PURE__*/React.createElement("p", {
    style: {
      fontSize: 14,
      lineHeight: 1.5,
      color: "var(--gray-600)",
      margin: "0 0 20px",
      textAlign: "center"
    }
  }, "We need your camera to take the photo. You can turn it on in your browser."), /*#__PURE__*/React.createElement(HelpBox, {
    title: "How to turn it on",
    items: ["Tap the lock icon in your browser address bar", "Find Camera in the list and tap it", "Choose Allow, then come back to this page"]
  }), /*#__PURE__*/React.createElement("div", {
    style: {
      flex: 1
    }
  }), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      flexDirection: "column",
      gap: 10,
      padding: "20px 0"
    }
  }, /*#__PURE__*/React.createElement(Button, {
    icon: /*#__PURE__*/React.createElement(Icon, {
      name: "refresh",
      size: 18,
      color: "var(--white)"
    })
  }, "Try again"), /*#__PURE__*/React.createElement(Button, {
    variant: "secondary"
  }, "Close"))));
};
})(); } catch (e) { __ds_ns.__errors.push({ path: "screens-preflight.jsx", error: String((e && e.message) || e) }); }

})();
