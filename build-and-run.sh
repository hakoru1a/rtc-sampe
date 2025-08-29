#!/bin/bash

echo "Building Docker image..."
docker-compose build

echo "Stopping existing containers..."
docker-compose down

echo "Starting containers with new configuration..."
docker-compose up -d

echo "Container started! Check logs with: docker-compose logs -f"
echo "Access your app at: http://localhost:3030"
echo ""
echo "Note: Make sure your browser allows camera/microphone access for localhost"
echo "If you still have issues, try running with: docker-compose up (without -d) to see logs"
