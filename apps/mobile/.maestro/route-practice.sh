#!/bin/zsh
# Drives the simulator along the sample route r1 (data/exam-centers/porto-example.json) while
# route-practice.yaml runs. DEVICE=<udid> to pick a simulator.
set -e
dir=${0:A:h}
device=${DEVICE:-booted}
# Parked ~300 m before the first point (p4) until the session has started.
xcrun simctl location "$device" set 41.1415,-8.6195
( sleep 30; xcrun simctl location "$device" start --speed=25 \
    41.1415,-8.6195 \
    41.1440,-8.6210 41.1520,-8.6250 41.1590,-8.6160 41.1660,-8.6130 41.1560,-8.6020 ) &
mover=$!
trap 'kill $mover 2>/dev/null; xcrun simctl location "$device" set 41.1500,-8.6100' EXIT
args=()
[[ -n "$DEVICE" ]] && args=(--device "$DEVICE")
~/.maestro/bin/maestro "${args[@]}" test "$dir/route-practice.yaml"
