<template>
  <div class="monitor-container">
    <!-- 添加top-section包裹上半部分 -->
    <div class="top-section">
      <!-- 左侧状态卡片 -->
      <div class="status-cards">
        <!-- CPU状态卡片 -->
        <div class="status-card">
          <h3>CPU</h3>
          <div class="gauge-container">
            <v-chart class="gauge" :option="cpuGaugeOption" />
          </div>
          <div class="details">
            <p>核心数：{{ currentData?.cpu?.count || '-' }}</p>
            <p>使用率：{{ currentData?.cpu?.percent?.toFixed(1) || '-' }}%</p>
          </div>
        </div>

        <!-- 内存状态卡片 -->
        <div class="status-card">
          <h3>内存</h3>
          <div class="gauge-container">
            <v-chart class="gauge" :option="memoryGaugeOption" />
          </div>
          <div class="details">
            <p>总计：{{ formatBytes(currentData?.memory?.total) }}</p>
            <p>已用：{{ formatBytes(currentData?.memory?.used) }}</p>
          </div>
        </div>

        <!-- 磁盘状态卡片 -->
        <div class="status-card">
          <h3>磁盘</h3>
          <div class="gauge-container">
            <v-chart class="gauge" :option="diskGaugeOption" />
          </div>
          <div class="details">
            <p>总计：{{ formatBytes(currentData?.disk?.total) }}</p>
            <p>已用：{{ formatBytes(currentData?.disk?.used) }}</p>
          </div>
        </div>

        <!-- 网络状态卡片 -->
        <div class="status-card">
          <h3>网络</h3>
          <div class="network-info">
            <div class="network-stat">
              <div class="network-label">
                <span class="network-icon">↑</span>
                <span>上传速度</span>
              </div>
              <div class="network-value">
                {{ formatSpeed(currentData?.network?.upload_speed) }}
              </div>
              <div class="network-bar">
                <div 
                  class="network-progress upload" 
                  :style="{ width: `${getNetworkPercent(currentData?.network?.upload_speed)}%` }"
                ></div>
              </div>
            </div>
            <div class="network-stat">
              <div class="network-label">
                <span class="network-icon">↓</span>
                <span>下载速度</span>
              </div>
              <div class="network-value">
                {{ formatSpeed(currentData?.network?.download_speed) }}
              </div>
              <div class="network-bar">
                <div 
                  class="network-progress download" 
                  :style="{ width: `${getNetworkPercent(currentData?.network?.download_speed)}%` }"
                ></div>
              </div>
            </div>
            <div class="network-total">
              <div>
                <span class="label">总上传:</span>
                <span class="value">{{ formatBytes(currentData?.network?.bytes_sent) }}</span>
              </div>
              <div>
                <span class="label">总下载:</span>
                <span class="value">{{ formatBytes(currentData?.network?.bytes_recv) }}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- 右侧GPU部分 -->
      <div class="gpu-section" v-if="currentData?.gpu?.length">
        <div class="gpu-card" v-for="gpu in currentData.gpu" :key="gpu.id">
          <h3>{{ gpu.name }}</h3>
          <div class="gpu-details">
            <!-- 上部分：仪表盘 -->
            <div class="gpu-charts">
              <div class="gpu-gauge-container">
                <h4>GPU使用率</h4>
                <v-chart class="gpu-gauge" :option="getGpuGaugeOption(gpu)" />
              </div>
              <div class="gpu-gauge-container">
                <h4>显存使用率</h4>
                <v-chart class="gpu-gauge" :option="getGpuMemoryOption(gpu)" />
              </div>
            </div>
            
            <!-- 下部分：趋势图 -->
            <div class="gpu-trend-section">
              <h3>显存使用率趋势</h3>
              <div class="gpu-info-header">
                <div class="gpu-stat">
                  <span class="label">温度:</span>
                  <span class="value">{{ gpu.temperature }}°C</span>
                </div>
                <div class="gpu-stat">
                  <span class="label">显存:</span>
                  <span class="value">
                    {{ formatBytes(gpu.memory.used) }} / {{ formatBytes(gpu.memory.total) }}
                  </span>
                </div>
              </div>
              <v-chart class="gpu-trend-chart" :option="getGpuMemoryTrendOption(gpu)" />
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- 底部趋势图部分不变 -->
    <div class="charts-section">
      <div class="chart-container">
        <h3>CPU 使用率趋势</h3>
        <v-chart class="trend-chart" :option="cpuTrendOption" />
      </div>
      <div class="chart-container">
        <h3>内存使用率趋势</h3>
        <v-chart class="trend-chart" :option="memoryTrendOption" />
      </div>
      <div class="chart-container">
        <h3>网络速度趋势</h3>
        <v-chart class="trend-chart" :option="networkTrendOption" />
      </div>
    </div>
  </div>
</template>

<script>
import { use } from 'echarts/core'
import { CanvasRenderer } from 'echarts/renderers'
import { GaugeChart, LineChart } from 'echarts/charts'
import {
  GridComponent,
  TooltipComponent,
  TitleComponent,
  LegendComponent
} from 'echarts/components'
import VChart from 'vue-echarts'
import { ref, onMounted, onUnmounted } from 'vue'

use([
  CanvasRenderer,
  GaugeChart,
  LineChart,
  GridComponent,
  TooltipComponent,
  TitleComponent,
  LegendComponent
])

export default {
  name: 'SystemMonitor',
  components: {
    VChart
  },
  setup() {
    const currentData = ref(null)
    const historicalData = ref(null)
    let timer = null

    // 格式化字节数
    const formatBytes = (bytes) => {
      if (!bytes) return '-'
      const sizes = ['B', 'KB', 'MB', 'GB', 'TB']
      const i = Math.floor(Math.log(bytes) / Math.log(1024))
      return `${(bytes / Math.pow(1024, i)).toFixed(2)} ${sizes[i]}`
    }

    // 格式化网络速度
    const formatSpeed = (bytesPerSecond) => {
      if (!bytesPerSecond) return '-'
      return `${formatBytes(bytesPerSecond)}/s`
    }

    // 获取当前数据
    const fetchCurrentData = async () => {
      try {
        const response = await fetch('/api/admin/monitor/current', {
          headers: {
            'Authorization': `Bearer ${localStorage.getItem('admin_token')}`
          }
        })
        const data = await response.json()
        if (data.code === 200) {
          currentData.value = data.data
        }
      } catch (error) {
        console.error('获取监控数据失败:', error)
      }
    }

    // 获取历史数据
    const fetchHistoricalData = async () => {
      try {
        const response = await fetch('/api/admin/monitor/history', {
          headers: {
            'Authorization': `Bearer ${localStorage.getItem('admin_token')}`
          }
        })
        const data = await response.json()
        if (data.code === 200) {
          historicalData.value = data.data
          // 打印数据以便调试
          console.log('GPU历史数据:', data.data?.gpu)
        }
      } catch (error) {
        console.error('获取历史数据失败:', error)
      }
    }

    onMounted(() => {
      fetchCurrentData()
      fetchHistoricalData()
      timer = setInterval(() => {
        fetchCurrentData()
        fetchHistoricalData()
      }, 5000)
    })

    onUnmounted(() => {
      if (timer) {
        clearInterval(timer)
      }
    })

    return {
      currentData,
      historicalData,
      formatBytes,
      formatSpeed
    }
  },
  computed: {
    // CPU仪表盘配置
    cpuGaugeOption() {
      return {
        series: [{
          type: 'gauge',
          startAngle: 180,
          endAngle: 0,
          min: 0,
          max: 100,
          splitNumber: 10,
          itemStyle: {
            color: '#58D9F9'
          },
          progress: {
            show: true,
            roundCap: true,
            width: 18
          },
          pointer: {
            show: false
          },
          axisLine: {
            roundCap: true,
            lineStyle: {
              width: 18
            }
          },
          axisTick: {
            show: false
          },
          splitLine: {
            show: false
          },
          axisLabel: {
            show: false
          },
          title: {
            show: false
          },
          detail: {
            valueAnimation: true,
            offsetCenter: [0, '0%'],
            fontSize: 30,
            formatter: '{value}%'
          },
          data: [{
            value: this.currentData?.cpu?.percent || 0
          }]
        }]
      }
    },
    // 内存仪表盘配置
    memoryGaugeOption() {
      return {
        series: [{
          type: 'gauge',
          startAngle: 180,
          endAngle: 0,
          min: 0,
          max: 100,
          splitNumber: 10,
          itemStyle: {
            color: '#91CC75'
          },
          progress: {
            show: true,
            roundCap: true,
            width: 18
          },
          pointer: {
            show: false
          },
          axisLine: {
            roundCap: true,
            lineStyle: {
              width: 18
            }
          },
          axisTick: {
            show: false
          },
          splitLine: {
            show: false
          },
          axisLabel: {
            show: false
          },
          title: {
            show: false
          },
          detail: {
            valueAnimation: true,
            offsetCenter: [0, '0%'],
            fontSize: 30,
            formatter: '{value}%'
          },
          data: [{
            value: this.currentData?.memory?.percent || 0
          }]
        }]
      }
    },
    // 磁盘仪表盘配置
    diskGaugeOption() {
      return {
        series: [{
          type: 'gauge',
          startAngle: 180,
          endAngle: 0,
          min: 0,
          max: 100,
          splitNumber: 10,
          itemStyle: {
            color: '#EE6666'
          },
          progress: {
            show: true,
            roundCap: true,
            width: 18
          },
          pointer: {
            show: false
          },
          axisLine: {
            roundCap: true,
            lineStyle: {
              width: 18
            }
          },
          axisTick: {
            show: false
          },
          splitLine: {
            show: false
          },
          axisLabel: {
            show: false
          },
          title: {
            show: false
          },
          detail: {
            valueAnimation: true,
            offsetCenter: [0, '0%'],
            fontSize: 30,
            formatter: '{value}%'
          },
          data: [{
            value: this.currentData?.disk?.percent || 0
          }]
        }]
      }
    },
    // CPU趋势图配置
    cpuTrendOption() {
      const data = this.historicalData?.cpu || []
      return {
        tooltip: {
          trigger: 'axis'
        },
        xAxis: {
          type: 'time',
          boundaryGap: false
        },
        yAxis: {
          type: 'value',
          min: 0,
          max: 100,
          name: '使用率(%)'
        },
        series: [{
          name: 'CPU使用率',
          type: 'line',
          smooth: true,
          data: data.map(item => [item.timestamp, item.percent])
        }]
      }
    },
    // 内存趋势图配置
    memoryTrendOption() {
      const data = this.historicalData?.memory || []
      return {
        tooltip: {
          trigger: 'axis'
        },
        xAxis: {
          type: 'time',
          boundaryGap: false
        },
        yAxis: {
          type: 'value',
          min: 0,
          max: 100,
          name: '使用率(%)'
        },
        series: [{
          name: '内存使用率',
          type: 'line',
          smooth: true,
          data: data.map(item => [item.timestamp, item.percent])
        }]
      }
    },
    // 网络趋势图配置
    networkTrendOption() {
      const data = this.historicalData?.network || []
      return {
        tooltip: {
          trigger: 'axis'
        },
        legend: {
          data: ['上传速度', '下载速度']
        },
        xAxis: {
          type: 'time',
          boundaryGap: false
        },
        yAxis: {
          type: 'value',
          name: '速度(MB/s)'
        },
        series: [
          {
            name: '上传速度',
            type: 'line',
            smooth: true,
            data: data.map(item => [
              item.timestamp,
              (item.upload_speed / 1024 / 1024).toFixed(2)
            ])
          },
          {
            name: '下载速度',
            type: 'line',
            smooth: true,
            data: data.map(item => [
              item.timestamp,
              (item.download_speed / 1024 / 1024).toFixed(2)
            ])
          }
        ]
      }
    }
  },
  methods: {
    // GPU仪表盘配置
    getGpuGaugeOption(gpu) {
      return {
        series: [{
          type: 'gauge',
          startAngle: 180,
          endAngle: 0,
          min: 0,
          max: 100,
          splitNumber: 10,
          itemStyle: {
            color: '#5470C6'
          },
          progress: {
            show: true,
            roundCap: true,
            width: 18
          },
          pointer: {
            show: false
          },
          axisLine: {
            roundCap: true,
            lineStyle: {
              width: 18
            }
          },
          axisTick: {
            show: false
          },
          splitLine: {
            show: false
          },
          axisLabel: {
            show: false
          },
          title: {
            show: true,
            offsetCenter: [0, '30%'],
            fontSize: 14
          },
          detail: {
            valueAnimation: true,
            offsetCenter: [0, '0%'],
            fontSize: 30,
            formatter: '{value}%'
          },
          data: [{
            value: gpu.utilization.gpu,
            name: 'GPU使用率'
          }]
        }]
      }
    },
    // GPU显存配置
    getGpuMemoryOption(gpu) {
      return {
        series: [{
          type: 'gauge',
          startAngle: 180,
          endAngle: 0,
          min: 0,
          max: 100,
          splitNumber: 10,
          itemStyle: {
            color: '#91CC75'
          },
          progress: {
            show: true,
            roundCap: true,
            width: 18
          },
          pointer: {
            show: false
          },
          axisLine: {
            roundCap: true,
            lineStyle: {
              width: 18
            }
          },
          axisTick: {
            show: false
          },
          splitLine: {
            show: false
          },
          axisLabel: {
            show: false
          },
          title: {
            show: true,
            offsetCenter: [0, '30%'],
            fontSize: 14
          },
          detail: {
            valueAnimation: true,
            offsetCenter: [0, '0%'],
            fontSize: 30,
            formatter: (value) => value.toFixed(1) + '%'
          },
          data: [{
            value: gpu.memory.percent,
            name: '显存使用率'
          }]
        }]
      }
    },
    // 计算网络速度百分比（用于进度条）
    getNetworkPercent(speed) {
      if (!speed) return 0
      // 假设最大速度为1Gbps，可以根据实际情况调整
      const maxSpeed = 1024 * 1024 * 1024 // 1 Gbps
      return Math.min((speed / maxSpeed) * 100, 100)
    },
    // 修改 getGpuMemoryTrendOption 方法
    getGpuMemoryTrendOption(gpu) {
      // 从历史数据中获取当前GPU的数据
      const gpuHistory = this.historicalData?.gpu || [];
      // 构造显存使用率数据
      const memoryData = gpuHistory.map(item => {
        const gpuData = item.data.find(g => g.id === gpu.id);
        return [
          item.timestamp,
          gpuData ? Number(gpuData.memory_percent).toFixed(1) : 0
        ];
      });

      return {
        tooltip: {
          trigger: 'axis',
          formatter: function(params) {
            const data = params[0];
            const date = new Date(data.value[0]);
            const timeStr = date.toLocaleTimeString();
            return `${timeStr}<br/>${data.seriesName}: ${data.value[1]}%`;
          }
        },
        grid: {
          top: 30,
          right: 20,
          bottom: 30,
          left: 50,
          containLabel: true
        },
        xAxis: {
          type: 'time',
          boundaryGap: false,
          axisLine: {
            show: true
          },
          axisTick: {
            show: true
          },
          axisLabel: {
            formatter: (value) => {
              const date = new Date(value);
              return date.toLocaleTimeString('zh-CN', { hour12: false });
            }
          }
        },
        yAxis: {
          type: 'value',
          min: 0,
          max: 100,
          name: '使用率(%)',
          splitLine: {
            show: true,
            lineStyle: {
              type: 'dashed'
            }
          },
          axisLabel: {
            formatter: '{value}%'
          }
        },
        series: [{
          name: '显存使用率',
          type: 'line',
          smooth: true,
          data: memoryData,
          areaStyle: {
            opacity: 0.2
          },
          lineStyle: {
            width: 2
          },
          itemStyle: {
            color: '#91CC75'
          }
        }]
      };
    }
  }
}
</script>

<style scoped>
.monitor-container {
  padding: 20px;
  font-family: 'CustomFont', sans-serif;
  display: grid;
  gap: 20px;
  grid-template-rows: auto auto;
}

.top-section {
  display: flex;
  gap: 20px;
  width: 100%;
  max-width: 1600px; /* 添加最大宽度限制 */
  margin: 0 auto; /* 居中显示 */
}

.status-cards {
  display: grid;
  grid-template-columns: repeat(2, 1fr); /* 左侧卡片两列均分 */
  grid-template-rows: repeat(2, auto);
  gap: 20px;
  margin-bottom: 0;
  flex: 1; /* 占据剩余空间的一半 */
  max-width: 50%; /* 限制最大宽度为50% */
}

.status-card, .gpu-card {
  background: rgba(255, 255, 255, 0.9);
  padding: 20px;
  border-radius: 8px;
  box-shadow: 0 2px 4px rgba(0,0,0,0.1);
}

.gauge-container {
  height: 200px;
}

.gauge {
  width: 100%;
  height: 100%;
}

.gpu-section {
  flex: 1;
  max-width: 50%;
  margin-bottom: 0;
  display: flex;
}

.gpu-card {
  background: rgba(255, 255, 255, 0.9);
  padding: 20px;
  border-radius: 8px;
  box-shadow: 0 2px 4px rgba(0,0,0,0.1);
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
}

.gpu-details {
  display: flex;
  flex-direction: column;
  gap: 20px;
  flex: 1;
  height: 100%; /* 改为100%填充 */
}

.gpu-charts {
  display: flex;
  gap: 20px;
  justify-content: space-between;

  border-bottom: 1px solid rgba(0, 0, 0, 0.1);
  /* 上半部分占50%高度 */
  height: 50%;
}

.gpu-gauge-container {
  flex: 1;
  text-align: center;
  display: flex;
  flex-direction: column;
}

.gpu-gauge {
  flex: 1; /* 让仪表盘填充剩余空间 */
  width: 100%;
}

.gpu-trend-section {
  /* 下半部分占剩余高度 */
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.gpu-trend-section h3 {
  margin: 0;
  color: #333;
  font-size: 16px;
  padding: 10px 0;
}

.gpu-info-header {
  display: flex;
  justify-content: space-between;
  padding: 0 10px;
}

.gpu-trend-chart {
  flex: 1; /* 让趋势图填充剩余空间 */
  width: 100%;
}

.gpu-stat {
  display: flex;
  gap: 8px;
  align-items: center;
}

.gpu-stat .label {
  color: #666;
}

.gpu-stat .value {
  font-weight: bold;
}

.charts-section {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(400px, 1fr));
  gap: 20px;
}

.chart-container {
  background: rgba(255, 255, 255, 0.9);
  padding: 20px;
  border-radius: 8px;
  box-shadow: 0 2px 4px rgba(0,0,0,0.1);
}

.trend-chart {
  width: 100%;
  height: 300px;
}

.network-info {
  padding: 15px;
  display: flex;
  flex-direction: column;
  gap: 15px;
}

.network-stat {
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.network-label {
  display: flex;
  align-items: center;
  gap: 8px;
  color: #666;
}

.network-icon {
  font-size: 18px;
  font-weight: bold;
}

.network-value {
  font-size: 24px;
  font-weight: bold;
  color: #2c3e50;
}

.network-bar {
  height: 8px;
  background: rgba(0, 0, 0, 0.1);
  border-radius: 4px;
  overflow: hidden;
}

.network-progress {
  height: 100%;
  transition: width 0.3s ease;
}

.network-progress.upload {
  background: linear-gradient(90deg, #58D9F9 0%, #58D9F9 100%);
}

.network-progress.download {
  background: linear-gradient(90deg, #91CC75 0%, #91CC75 100%);
}

.network-total {
  margin-top: 10px;
  padding-top: 10px;
  border-top: 1px solid rgba(0, 0, 0, 0.1);
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.network-total .label {
  color: #666;
  margin-right: 8px;
}

.network-total .value {
  font-weight: bold;
  color: #2c3e50;
}
</style> 