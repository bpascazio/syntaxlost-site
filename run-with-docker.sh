#!/bin/bash

# Script to run the syntaxlost site with Docker

echo "Building and running Syntax Lost site with Docker..."

# Check if Docker is installed
if ! command -v docker &> /dev/null
then
    echo "Docker could not be found. Please install Docker first:"
    echo "  - For macOS: https://docs.docker.com/desktop/mac/install/"
    echo "  - For Windows: https://docs.docker.com/desktop/windows/install/"
    echo "  - For Linux: https://docs.docker.com/engine/install/"
    exit 1
fi

# Build the Docker image
echo "Building Docker image..."
docker build -t syntaxlost .

# Run the container
echo "Starting container on http://localhost:4321"
docker run -p 4321:4321 syntaxlost

echo "Visit http://localhost:4321 to view the site!"