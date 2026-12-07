export const snapValue = (value: number, increment: number) => increment > 0 ? Math.round(value / increment) * increment : value
export const snapAngle = (degrees: number, increment: number) => ((snapValue(degrees, increment) % 360) + 360) % 360
