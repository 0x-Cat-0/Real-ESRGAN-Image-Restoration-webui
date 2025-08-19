<template>
  <div class="data-analysis">
    <div class="content-container">
      <!-- 左侧历史记录 -->
      <div class="history-panel">
        <div class="history-section">
          <h3>图片处理历史</h3>
          <div class="history-grid">
            <div v-for="item in imageHistory" 
                 :key="'img-'+item.taskId" 
                 class="history-item">
              <img :src="item.resultUrl" :alt="item.filename">
              <div class="item-info">
                <span class="filename">{{ item.filename }}</span>
                <span class="time">{{ formatDate(item.processTime) }}</span>
                <div class="parameters">
                  <span>模型: {{ item.parameters.model }}</span>
                  <span>放大: {{ item.parameters.scale }}x</span>
                  <span v-if="item.parameters.faceEnhance">人脸增强</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div class="history-section">
          <h3>视频处理历史</h3>
          <div class="history-grid">
            <div v-for="item in videoHistory" 
                 :key="'vid-'+item.taskId" 
                 class="history-item">
              <video 
                :src="item.resultUrl" 
                controls
                preload="metadata"
                controlsList="nodownload"
              >
                您的浏览器不支持视频播放
              </video>
              <div class="item-info">
                <span class="filename">{{ item.filename }}</span>
                <span class="time">{{ formatDate(item.processTime) }}</span>
                <div class="parameters">
                  <span>模型: {{ item.parameters.model }}</span>
                  <span>放大: {{ item.parameters.scale }}x</span>
                  <span v-if="item.parameters.faceEnhance">人脸增强</span>
                  <span v-if="item.parameters.fps">{{ item.parameters.fps }}fps</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- 右侧使用统计 -->
      <div class="stats-panel">
        <div class="chart-container">
          <h3>图片处理次数</h3>
          <div class="pie-chart">
            <canvas ref="imageChart"></canvas>
          </div>
          <p>剩余次数: {{ imageQuota }}</p>
        </div>

        <div class="chart-container">
          <h3>视频处理次数</h3>
          <div class="pie-chart">
            <canvas ref="videoChart"></canvas>
          </div>
          <p>剩余次数: {{ videoQuota }}</p>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import Chart from 'chart.js/auto'

export default {
  name: 'DataAnalysis',
  data() {
    return {
      imageHistory: [],
      videoHistory: [],
      imageQuota: 0,
      videoQuota: 0,
      imageChart: null,
      videoChart: null
    }
  },
  methods: {
    formatDate(date) {
      return new Date(date).toLocaleString()
    },
    async fetchHistory() {
      try {
        const token = localStorage.getItem('token')
        const response = await fetch('/api/processing-history', {
          headers: {
            'Authorization': `Bearer ${token}`
          }
        })
        if (!response.ok) {
          throw new Error('获取历史记录失败')
        }
        const data = await response.json()
        
        // 处理图片历史记录
        if (data.code === 200 && data.data && data.data.imageHistory) {
          this.imageHistory = data.data.imageHistory.map(record => ({
            taskId: record.taskId,
            filename: record.filename,
            processTime: record.processTime,
            resultUrl: record.imageData,  // 使用 imageData 作为图片的 base64 数据
            parameters: {
              model: record.parameters.model || 'unknown',
              scale: record.parameters.scale || 4,
              faceEnhance: record.parameters.faceEnhance || false
            }
          }))
        }
        
        // 处理视频历史记录
        if (data.code === 200 && data.data && data.data.videoHistory) {
          this.videoHistory = data.data.videoHistory.map(record => ({
            taskId: record.taskId,
            filename: record.filename,
            processTime: record.processTime,
            resultUrl: record.videoData,  // 使用 videoData 作为视频的 base64 数据
            parameters: {
              model: record.parameters.model || 'unknown',
              scale: record.parameters.scale || 4,
              faceEnhance: record.parameters.faceEnhance || false,
              fps: record.parameters.fps || null
            }
          }))
        }

        console.log('获取到的历史记录:', {
          imageHistory: this.imageHistory,
          videoHistory: this.videoHistory
        })
      } catch (error) {
        console.error('获取历史记录失败:', error)
      }
    },
    async fetchQuota() {
      try {
        const token = localStorage.getItem('token')
        const response = await fetch('/api/quota', {  // 使用正确的API路径
          headers: {
            'Authorization': `Bearer ${token}`
          }
        })
        if (!response.ok) {
          throw new Error('获取配额失败')
        }
        const data = await response.json()
        
        // 使用后端返回的正确数据结构
        this.imageQuota = data.imageQuota
        this.videoQuota = data.videoQuota
        this.updateCharts()
      } catch (error) {
        console.error('获取配额失败:', error)
      }
    },
    updateCharts() {
      // 更新图片处理饼图
      this.imageChart = new Chart(this.$refs.imageChart, {
        type: 'pie',
        data: {
          labels: ['已使用', '剩余'],
          datasets: [{
            data: [50 - this.imageQuota, this.imageQuota],
            backgroundColor: ['#FF6384', '#36A2EB']
          }]
        },
        options: {
          responsive: true,
          plugins: {
            legend: {
              position: 'bottom'
            }
          }
        }
      })

      // 更新视频处理饼图
      this.videoChart = new Chart(this.$refs.videoChart, {
        type: 'pie',
        data: {
          labels: ['已使用', '剩余'],
          datasets: [{
            data: [10 - this.videoQuota, this.videoQuota],
            backgroundColor: ['#FF6384', '#36A2EB']
          }]
        },
        options: {
          responsive: true,
          plugins: {
            legend: {
              position: 'bottom'
            }
          }
        }
      })
    }
  },
  async mounted() {
    await this.fetchHistory()
    await this.fetchQuota()
  },
  beforeUnmount() {
    // 清理图表实例
    if (this.imageChart) this.imageChart.destroy()
    if (this.videoChart) this.videoChart.destroy()
  }
}
</script>

<style scoped>
.data-analysis {
  padding: 20px;
}

.content-container {
  display: flex;
  gap: 20px;
  min-height: 600px;
}

.history-panel {
  flex: 2;
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.history-section {
  background: rgba(255, 255, 255, 0.5);
  border-radius: 8px;
  padding: 20px;
  box-shadow: 0 2px 4px rgba(0,0,0,0.1);
  backdrop-filter: blur(5px);
}

.history-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
  gap: 20px;
  margin-top: 20px;
  max-height: 260px;
  overflow-y: auto;
}

.history-item {
  background: white;
  border-radius: 4px;
  overflow: hidden;
  box-shadow: 0 1px 3px rgba(0,0,0,0.1);
}

.history-item img,
.history-item video {
  width: 100%;
  height: 150px;
  object-fit: cover;
}

.item-info {
  padding: 10px;
  font-size: 0.9em;
  color: #666;
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.filename {
  font-weight: 600;
  color: #2c3e50;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.time {
  font-size: 0.8em;
  color: #999;
}

.parameters {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  font-size: 0.8em;
  margin-top: 5px;
}

.parameters span {
  background: #f5f5f5;
  padding: 2px 6px;
  border-radius: 4px;
  color: #666;
}

.stats-panel {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.chart-container {
  background: rgba(255, 255, 255, 0.3);
  border-radius: 8px;
  padding: 20px;
  box-shadow: 0 2px 4px rgba(0,0,0,0.1);
  backdrop-filter: blur(5px);
  text-align: center;
  display: flex;
  flex-direction: column;
  align-items: center;
}

.pie-chart {
  margin: 20px 0;
  height: 200px;
  width: 200px;
  display: flex;
  justify-content: center;
  align-items: center;
}

.pie-chart canvas {
  max-width: 100%;
  max-height: 100%;
}

h3 {
  margin: 0;
  color: #2c3e50;
}

.history-item video {
  width: 100%;
  height: 150px;
  object-fit: cover;
  background-color: #000;
}
</style> 