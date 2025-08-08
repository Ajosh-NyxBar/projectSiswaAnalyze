#!/bin/bash

echo "Starting SIPERFORMA Frontend & Backend..."
echo "====================================="

# Function to check if port is available
check_port() {
    if lsof -Pi :$1 -sTCP:LISTEN -t >/dev/null ; then
        echo "Port $1 is already in use"
        return 1
    else
        return 0
    fi
}

# Start Backend
echo "Starting Backend Server..."
cd backend
if check_port 3001; then
    npm run dev &
    BACKEND_PID=$!
    echo "Backend started with PID: $BACKEND_PID"
else
    echo "Backend port 3001 is already in use. Please stop the existing process."
fi

# Wait a bit for backend to start
sleep 3

# Start Frontend
echo "Starting Frontend Development Server..."
cd ../frontend
if check_port 5173; then
    npm run dev &
    FRONTEND_PID=$!
    echo "Frontend started with PID: $FRONTEND_PID"
else
    echo "Frontend port 5173 is already in use. Please stop the existing process."
fi

echo ""
echo "Both servers are starting..."
echo "Backend: http://localhost:3001"
echo "Frontend: http://localhost:5173"
echo ""
echo "Press Ctrl+C to stop both servers"

# Wait for both processes
wait $BACKEND_PID $FRONTEND_PID
