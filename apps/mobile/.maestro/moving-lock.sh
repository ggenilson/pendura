#!/bin/zsh
# The moving-car lock (§4.5) needs the simulator to keep moving while Maestro taps, so the route
# runs in the background with simctl, then stops. DEVICE=<udid> to pick a simulator.
set -e
dir=${0:A:h}
device=${DEVICE:-booted}
xcrun simctl location "$device" set 41.1500,-8.6100
# ~3 km north through placeholder points at 11 m/s (≈40 km/h); starts after the session opens.
( sleep 14; xcrun simctl location "$device" start --speed=11 \
    41.1500,-8.6100 41.1530,-8.6080 41.1560,-8.6060 41.1590,-8.6040 41.1620,-8.6020 \
    41.1650,-8.6000 41.1680,-8.5980 41.1710,-8.5960 41.1740,-8.5940 41.1770,-8.5920 ) &
mover=$!
trap 'kill $mover 2>/dev/null; xcrun simctl location "$device" set 41.1500,-8.6100' EXIT
args=()
[[ -n "$DEVICE" ]] && args=(--device "$DEVICE")
~/.maestro/bin/maestro "${args[@]}" test "$dir/moving-lock.yaml"
