export const FAMILYHUB_MOTION = {
  tactileSpring: { type: 'spring' as const, stiffness: 320, damping: 28, mass: 0.9 },
  bottomSheet: { type: 'spring' as const, stiffness: 320, damping: 28 },
  dockPill: { type: 'spring' as const, stiffness: 380, damping: 30 },
  pinShake: { type: 'spring' as const, stiffness: 520, damping: 14 },
  viewSlide: {
    initial: { opacity: 0, y: 12 },
    animate: { opacity: 1, y: 0 },
    exit: { opacity: 0, y: -8 },
    transition: { duration: 0.22, ease: [0.16, 1, 0.3, 1] as const },
  },
  pressTap: { scale: 0.97 },
};
