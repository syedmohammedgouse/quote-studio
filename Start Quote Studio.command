#!/bin/bash
# Double-click to run Quote Studio on this Mac. Close this window to stop it.
cd "$(dirname "$0")/app"
( sleep 1; open "http://localhost:8765" ) &
echo "Quote Studio is running at http://localhost:8765  (close this window to stop)"
python3 -m http.server 8765
