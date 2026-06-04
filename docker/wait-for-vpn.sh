#!/bin/sh
# Simple wait script: poll a public IP service until it returns an IP (VPN up).
RETRIES=${WAIT_RETRIES:-30}
DELAY=${WAIT_DELAY:-2}

i=0
while [ $i -lt "$RETRIES" ]; do
  ip=$(curl -s --max-time 3 https://ifconfig.co/ip || true)
  if [ -n "$ip" ]; then
    echo "VPN public IP detected: $ip"
    exit 0
  fi
  i=$((i + 1))
  echo "Waiting for VPN network... ($i/$RETRIES)"
  sleep "$DELAY"
done

echo "VPN did not become ready after $RETRIES attempts"
exit 1