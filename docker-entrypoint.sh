#!/bin/sh
set -e

# Create uploads directory if it doesn't exist and set permissions
# This runs at container startup to handle volume mounts
mkdir -p /app/public/uploads/villages

# Start the application
exec node server.js
