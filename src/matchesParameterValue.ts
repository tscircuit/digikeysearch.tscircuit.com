const SI_MULTIPLIERS: Record<string, number> = {
  T: 1e12,
  G: 1e9,
  M: 1e6,
  K: 1e3,
  k: 1e3,
  m: 1e-3,
  u: 1e-6,
  µ: 1e-6,
  μ: 1e-6,
  n: 1e-9,
  p: 1e-12,
}

export const matchesParameterValue = (
  candidateText: string,
  query: { filterName: string; expected: string },
): boolean => {
  if (query.filterName === "pitch") {
    const parsePitchMm = [query.expected, candidateText]
    const parsedMm: Array<number | null> = []

    for (const rawPitch of parsePitchMm) {
      const trimmed = rawPitch.trim().replaceAll(",", "")
      const mmMatch = trimmed.match(/(-?\d+(?:\.\d+)?)\s*mm\b/i)
      if (mmMatch) {
        const mmNum = Number(mmMatch[1])
        parsedMm.push(Number.isFinite(mmNum) ? mmNum : null)
        continue
      }
      const inchMatch = trimmed.match(/(-?\d+(?:\.\d+)?)\s*(?:"|in\b)/i)
      if (inchMatch) {
        const inchNum = Number(inchMatch[1])
        parsedMm.push(Number.isFinite(inchNum) ? inchNum * 25.4 : null)
        continue
      }
      const bareMatch = trimmed.match(/^(-?\d+(?:\.\d+)?)$/)
      if (bareMatch) {
        const bareNum = Number(bareMatch[1])
        parsedMm.push(Number.isFinite(bareNum) ? bareNum : null)
        continue
      }
      parsedMm.push(null)
    }

    if (parsedMm[0] !== null && parsedMm[1] !== null) {
      return Math.abs((parsedMm[0] ?? 0) - (parsedMm[1] ?? 0)) < 0.01
    }
  }

  const rawInputs = [query.expected, candidateText]
  const parsedNumbers: Array<number | null> = []
  for (const rawInput of rawInputs) {
    const match = rawInput
      .trim()
      .replaceAll(",", "")
      .match(/^(-?\d+(?:\.\d+)?)\s*([TGMkKmunpµμ]?)/)
    if (!match) {
      parsedNumbers.push(null)
      continue
    }
    const baseNum = Number(match[1])
    if (!Number.isFinite(baseNum)) {
      parsedNumbers.push(null)
      continue
    }
    const prefix = match[2] ?? ""
    parsedNumbers.push(baseNum * (SI_MULTIPLIERS[prefix] ?? 1))
  }

  const expectedNumber = parsedNumbers[0] ?? null
  const actualNumber = parsedNumbers[1] ?? null
  if (expectedNumber !== null && actualNumber !== null) {
    if (expectedNumber === 0 && actualNumber === 0) return true
    const scale = Math.max(Math.abs(expectedNumber), Math.abs(actualNumber))
    return scale > 0 && Math.abs(expectedNumber - actualNumber) / scale < 0.001
  }

  return candidateText.toLowerCase().includes(query.expected.toLowerCase())
}
