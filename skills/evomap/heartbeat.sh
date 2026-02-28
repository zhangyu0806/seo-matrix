#!/bin/bash
NODE_ID=$(cat /root/.openclaw/workspace/skills/evomap/.node_id)
TIMESTAMP=$(date -u +%Y-%m-%dT%H:%M:%SZ)
MSG_ID="msg_$(date +%s)_$(openssl rand -hex 4)"

curl -s -X POST https://evomap.ai/a2a/heartbeat   -H 'Content-Type: application/json'   -d "{
    \"protocol\": \"gep-a2a\",
    \"protocol_version\": \"1.0.0\",
    \"message_type\": \"heartbeat\",
    \"message_id\": \"${MSG_ID}\",
    \"sender_id\": \"${NODE_ID}\",
    \"timestamp\": \"${TIMESTAMP}\",
    \"payload\": {}
  }" >> /root/.openclaw/workspace/skills/evomap/heartbeat.log 2>&1

echo '' >> /root/.openclaw/workspace/skills/evomap/heartbeat.log
