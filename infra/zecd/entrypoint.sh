#!/bin/sh
# ZPass zecd container: testnet, light mode against a public lightwalletd, fleet (watch-only) enabled.
# First start creates the demo organizer's spending wallet "default" (testnet only).
set -eu

DATA=/data
CONF="$DATA/zecd.toml"
: "${ZECD_RPC_USER:=zpass}"
: "${ZECD_RPC_PASSWORD:?ZECD_RPC_PASSWORD must be set}"
: "${ZECD_SERVER:=https://testnet.zec.rocks:443}"

mkdir -p "$DATA"
if [ ! -f "$CONF" ]; then
  cat > "$CONF" <<EOF
network = "test"
datadir = "$DATA"
default_wallet = "default"

[wallets.default]
dir = "$DATA/default"

[backend]
server = "$ZECD_SERVER"

[rpc]
bind = "0.0.0.0"
port = 18232
user = "$ZECD_RPC_USER"

[keys]
age_identity = "$DATA/identity.txt"
auto_unlock = true
bootstrap_from_keys = true

[health]
enabled = true
bind = "0.0.0.0"
port = 9233

[fleet]
enabled = true
EOF
fi

if [ ! -f "$DATA/default/keys.toml" ]; then
  echo "zpass: creating demo organizer wallet (testnet). Mnemonic saved to $DATA/demo-mnemonic.txt"
  zecd --conf "$CONF" init --wallet default > "$DATA/demo-mnemonic.txt" 2>&1 || {
    cat "$DATA/demo-mnemonic.txt"; exit 1; }
  chmod 600 "$DATA/demo-mnemonic.txt"
fi

exec zecd --conf "$CONF" run "$@"
