#!/bin/bash

# Khởi tạo PulseAudio
pulseaudio --start --log-level=4

# Khởi tạo ALSA
alsactl restore 2>/dev/null || true

# Kiểm tra và tạo các thiết bị media nếu cần
if [ ! -e /dev/video0 ]; then
    echo "Warning: /dev/video0 not found. Camera access may be limited."
fi

if [ ! -e /dev/snd ]; then
    echo "Warning: /dev/snd not found. Audio access may be limited."
fi

# Khởi động ứng dụng Node.js
exec node server.js
