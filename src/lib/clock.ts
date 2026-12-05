export type Clock = () => Date

/** The production clock. Tests inject a deterministic clock instead. */
export const systemClock: Clock = () => new Date()
