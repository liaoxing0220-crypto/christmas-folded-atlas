// The same timeline runs backwards when returning to the cover.
export const coverDuration = 2.55;
function phase(t, start, end) {
  if (t <= start) return 0;
  if (t >= end) return 1;
  const x = (t - start) / (end - start);
  return x * x * (3 - 2 * x);
}

export function coverPose(t) {
  return {
    envelope: phase(t, 0, .16),
    hinge: phase(t, .16, .64),
    rise: phase(t, .66, 1)
  };
}

// Keep the printed inside edge on the binding, including at 90 degrees.
export function poseLeftHalf(half, hinge) {
  const angle = (hinge - 1) * Math.PI;
  const paperY = .011;
  half.rotation.z = angle;
  half.position.set(paperY * Math.sin(angle), paperY * (1 - Math.cos(angle)), 0);
}
