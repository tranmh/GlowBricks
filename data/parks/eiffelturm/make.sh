#!/bin/bash
# Everything from the description to the build in final/, checked. Then: node import.mjs <address of the server>, and node shots.mjs <address>
cd "$(dirname "$0")"; node build.mjs && node verify.mjs
