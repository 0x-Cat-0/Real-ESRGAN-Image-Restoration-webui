<template>
  <div class="main-page">
    <h1>欢迎使用 Real-ESRGAN 超分辨率处理工具</h1>
    
    <div class="features">
      <div class="feature-card" @click="goToTab('ImageProcess')">
        <h2>图片处理</h2>
        <p>支持多种图片格式的超分辨率处理，提供多种模型选择</p>
      </div>
      
      <div class="feature-card" @click="goToTab('VideoProcess')">
        <h2>视频处理</h2>
        <p>支持视频超分辨率处理，可调整帧率和画质</p>
      </div>
    </div>
  </div>
</template>

<script>
export default {
  name: 'MainPage',
  methods: {
    goToTab(tab) {
      this.$parent.currentTab = tab
    }
  }
}
</script>

<style scoped>
.main-page {
  padding: 40px;
}

h1 {
  font-family: 'CustomFont', sans-serif;
  margin-bottom: 120px;
  color: #2c3e50;
}

.features {
  display: flex;
  justify-content: center;
  gap: 40px;
  margin-top: 40px;
}

.feature-card {
  background: rgba(255, 255, 255, 0.7);
  padding: 50px;
  border-radius: 8px;
  box-shadow: 0 2px 4px rgba(0,0,0,0.1);
  backdrop-filter: blur(5px);
  text-align: center;
  width: 400px;
  cursor: pointer;
  transition: all 0.3s ease;
}

.feature-card:hover {
  background: rgba(188, 188, 188, 0.7);
  transform: translateY(-5px);
  box-shadow: 0 4px 8px rgba(0,0,0,0.2);
}

.feature-card h2 {
  color: #2c3e50;
  margin-bottom: 20px;
  transition: color 0.3s ease;
}

.feature-card:hover h2 {
  color: #1a2634;
}

.feature-card p {
  color: #666;
  margin-bottom: 20px;
  line-height: 1.5;
  transition: color 0.3s ease;
}

.feature-card:hover p {
  color: #444;
}

.feature-btn {
  display: none;
}
</style> 