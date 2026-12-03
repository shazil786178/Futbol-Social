/** Local `next dev`, or an explicit opt-in on a preview. Off in production by default. */
export function arenaDemoEnabled() {
  return (
    process.env.NODE_ENV === "development" || process.env.ARENA_DEMO === "1"
  );
}
