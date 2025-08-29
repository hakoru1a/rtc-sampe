# Sử dụng image Node.js chính thức
FROM node:18

# Cài đặt các package cần thiết cho media access
RUN apt-get update && apt-get install -y \
    v4l-utils \
    ffmpeg \
    pulseaudio \
    pulseaudio-utils \
    alsa-utils \
    && rm -rf /var/lib/apt/lists/*

# Tạo thư mục làm việc trong container
WORKDIR /usr/src/app

# Copy package.json và package-lock.json trước (tối ưu cache khi build)
COPY package*.json ./

# Cài đặt dependencies
RUN npm install 

# Copy toàn bộ source code vào container
COPY . .

# Tạo thư mục cho media devices
RUN mkdir -p /dev/media && \
    mkdir -p /dev/snd

# Cấp quyền thực thi cho script khởi động
RUN chmod +x start.sh

# Expose cổng mà app chạy (3000 theo code của bạn)
EXPOSE 3000

# Command để start app với script khởi động
CMD ["./start.sh"]