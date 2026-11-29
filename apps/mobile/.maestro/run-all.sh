#!/bin/zsh
# Runs every flow in order on a booted simulator: ./.maestro/run-all.sh
# Set DEVICE=<simulator udid> when more than one simulator is booted.
set -e
dir=${0:A:h}
device=${DEVICE:-booted}
args=()
[[ -n "$DEVICE" ]] && args=(--device "$DEVICE")
for flow in onboarding tabs session mock-exam theory language review; do
  echo "▶ $flow"
  # A parked car in Porto: a leftover simulated route would trigger the moving-car lock.
  xcrun simctl location "$device" set 41.1500,-8.6100
  ~/.maestro/bin/maestro "${args[@]}" test "$dir/$flow.yaml"
done
echo "▶ moving-lock"
"$dir/moving-lock.sh"
echo "▶ route-practice"
"$dir/route-practice.sh"
xcrun simctl location "$device" set 41.1500,-8.6100
