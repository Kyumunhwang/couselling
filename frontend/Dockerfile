# Stage 1: 빌드 환경 구성
FROM node:20-alpine AS build-stage

WORKDIR /app

# 패키지 의존성 파일 복사 및 설치
COPY package*.json ./
RUN npm install

# 소스 코드 복사 및 빌드 진행
COPY . .
RUN npm run build

# Stage 2: Nginx 호스팅 환경 구성
FROM nginx:alpine

# 빌드 산출물 복사
COPY --from=build-stage /app/dist /usr/share/nginx/html

# Nginx 라우터 Fallback 설정 파일 복사
COPY nginx.conf /etc/nginx/conf.d/default.conf

# 포트 오픈
EXPOSE 80

# Nginx 서버 구동
CMD ["nginx", "-g", "daemon off;"]
