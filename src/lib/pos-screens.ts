export interface PosScreenConfig {
  id: string
  code: string
  name: string
}

export const DEFAULT_THEME_B_SCREENS: PosScreenConfig[] = [
  { id: "s1", code: "T1", name: "Table 1" },
  { id: "s2", code: "W1", name: "Waiting 1" },
  { id: "s3", code: "W2", name: "Waiting 2" },
  { id: "s4", code: "W3", name: "Waiting 3" },
  { id: "s5", code: "W4", name: "Waiting 4" },
  { id: "s6", code: "W5", name: "Waiting 5" },
  { id: "s7", code: "W6", name: "Waiting 6" },
  { id: "s8", code: "W7", name: "Waiting 7" },
  { id: "s9", code: "W8", name: "Waiting 8" },
  { id: "s10", code: "W9", name: "Waiting 9" },
]

export function parseOutletScreens(rawScreens: any): PosScreenConfig[] {
  if (!rawScreens) return DEFAULT_THEME_B_SCREENS

  let parsed: any = rawScreens
  if (typeof rawScreens === "string") {
    try {
      parsed = JSON.parse(rawScreens)
    } catch {
      return DEFAULT_THEME_B_SCREENS
    }
  }

  if (!Array.isArray(parsed) || parsed.length === 0) {
    return DEFAULT_THEME_B_SCREENS
  }

  const screens: PosScreenConfig[] = []
  for (let i = 0; i < 10; i++) {
    const existing = parsed[i]
    const fallback = DEFAULT_THEME_B_SCREENS[i]
    if (existing && typeof existing === "object") {
      screens.push({
        id: existing.id || `s${i + 1}`,
        code: (existing.code || fallback.code).toString().trim().toUpperCase(),
        name: (existing.name || fallback.name).toString().trim(),
      })
    } else {
      screens.push(fallback)
    }
  }

  return screens
}
