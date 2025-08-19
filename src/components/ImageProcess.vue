<template>
  <div class="image-process">
    <div class="process-container">
      <!-- 左侧参数选择区域 -->
      <div class="params-panel-container">
        <h3>处理参数</h3>
        <!-- 参数面板 -->
        <div class="params-panel">
          <div class="form-group">
            <label>模型选择</label>
            <select v-model="modelName" class="input-field" @change="handleModelChange">
              <option value="RealESRGAN_x4plus">RealESRGAN x4 (通用模型)</option>
              <option value="RealESRNet_x4plus">RealESRNet x4 (降噪较少)</option>
              <option value="RealESRGAN_x4plus_anime_6B">RealESRGAN x4 Anime (动漫优化)</option>
              <option value="RealESRGAN_x2plus">RealESRGAN x2 (轻量级)</option>
              <option value="realesr-animevideov3">Real-ESRGAN Anime Video v3</option>
              <option value="realesr-general-x4v3">Real-ESRGAN General x4 v3</option>
            </select>
            <div class="model-description">
              {{ currentModelDescription }}
            </div>
          </div>

          <div class="form-group">
            <label>放大倍数</label>
            <select v-model="outscale" class="input-field">
              <option value="2">2x</option>
              <option value="3">3x</option>
              <option value="4">4x</option>
            </select>
          </div>
          
          <div class="form-group">
            <label>降噪强度</label>
            <input 
              type="range" 
              v-model="denoiseStrength" 
              min="0" 
              max="1" 
              step="0.1" 
              class="slider"
            >
            <span class="slider-value">{{ denoiseStrength }}</span>
          </div>

          <div class="checkbox-group">
            <label class="checkbox-label">
              <input 
                type="checkbox" 
                v-model="faceEnhance"
              >
              人脸增强
            </label>

            <label class="checkbox-label" title="使用 FP32 精度进行处理，可能提高质量但会降低速度">
              <input 
                type="checkbox" 
                v-model="fp32"
              >
              高精度处理
            </label>
          </div>
        </div>
        
        <!-- 按钮容器 -->
        <button 
          @click="processImage" 
          class="btn" 
          :disabled="!selectedFile || processing"
        >
          {{ processing ? '处理中...' : '开始处理' }}
        </button>
      </div>

      <!-- 右侧文件上传区 -->
      <div class="upload-panel">
        <div 
          class="drop-zone"
          @dragover.prevent
          @drop.prevent="handleDrop"
          :class="{ 'has-file': selectedFile }"
        >
          <div v-if="!selectedFile" class="upload-hint">
            <i class="upload-icon">📁</i>
            <p>拖入图片或点击上传</p>
            <input 
              type="file" 
              @change="handleFileChange" 
              accept="image/*"
              class="file-input"
            >
          </div>
          <div v-else class="preview">
            <img :src="previewUrl" alt="预览图">
            <button @click="clearFile" class="clear-btn">×</button>
          </div>
        </div>

        <!-- 添加进度显示区域 -->
        <div class="progress-section" v-if="processing">
          <div class="progress">
            <div class="progress-bar" :style="{width: progress + '%'}"></div>
          </div>
          <div class="progress-info">
            <span class="progress-text">处理进度: {{progress}}</span>
            <span class="progress-time">用时: {{ formatTime(processingTime) }}</span>
          </div>
        </div>

        <!-- 处理结果显示 -->
        <div class="result-section" v-if="resultUrl">
          <h3>处理结果</h3>
          <img :src="resultUrl" alt="处理结果">
          <button @click="downloadResult" class="btn">下载结果</button>
        </div>
      </div>
    </div>

    <!-- 可以添加一个加载指示器 -->
    <div v-if="processing" class="processing-indicator">
      <div class="spinner"></div>
      <p>正在处理图片，请稍候...</p>
    </div>
  </div>
</template>

<script>
export default {
  name: 'ImageProcess',
  data() {
    return {
      selectedFile: null,
      previewUrl: null,
      resultUrl: null,
      modelName: 'RealESRGAN_x4plus',
      outscale: '4',
      denoiseStrength: 0.5,
      faceEnhance: false,
      fp32: false,
      modelDescriptions: {
        'RealESRGAN_x4plus': '通用型号，适合处理各种真实照片，4倍放大',
        'RealESRNet_x4plus': '与x4plus类似但降噪效果较弱，保留更多细节',
        'RealESRGAN_x4plus_anime_6B': '专门针对动漫图像优化，提供更好的动漫风格处理效果',
        'RealESRGAN_x2plus': '轻量级模型，2倍放大，处理速度更快',
        'realesr-animevideov3': '针对动漫视频优化，平衡细节和流畅度',
        'realesr-general-x4v3': '通用型号的改进版本，提供更好的整体效果'
      },
      processing: false,
      progress: 0,
      processingTime: 0,
      timerInterval: null,
    }
  },
  computed: {
    currentModelDescription() {
      return this.modelDescriptions[this.modelName]
    }
  },
  methods: {
    handleDrop(e) {
      const file = e.dataTransfer.files[0]
      if (file && file.type.startsWith('image/')) {
        this.handleFile(file)
      }
    },
    handleFileChange(event) {
      const file = event.target.files[0]
      if (file) {
        this.handleFile(file)
      }
    },
    handleFile(file) {
      this.selectedFile = file
      this.previewUrl = URL.createObjectURL(file)
      this.resultUrl = null
    },
    clearFile() {
      this.selectedFile = null
      this.previewUrl = null
      this.resultUrl = null
    },
    formatTime(seconds) {
      const minutes = Math.floor(seconds / 60)
      const remainingSeconds = seconds % 60
      return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`
    },
    startTimer() {
      this.processingTime = 0
      this.timerInterval = setInterval(() => {
        this.processingTime++
      }, 1000)
    },
    stopTimer() {
      if (this.timerInterval) {
        clearInterval(this.timerInterval)
        this.timerInterval = null
      }
    },
    handleModelChange() {
      console.log('Selected model:', this.modelName) // 调试用
    },
    async processImage() {
      try {
        if (!this.selectedFile) {
          throw new Error('请先选择图片')
        }

        const formData = new FormData()
        formData.append('file', this.selectedFile)
        formData.append('model_name', this.modelName)
        formData.append('outscale', this.outscale)
        formData.append('denoise_strength', this.denoiseStrength)
        formData.append('face_enhance', this.faceEnhance)
        formData.append('fp32', this.fp32)

        this.processing = true
        this.startTimer()  // 开始计时
        
        const token = localStorage.getItem('token')
        if (!token) {
          this.$router.push('/login')
          throw new Error('请先登录')
        }

        console.log('正在发送请求，参数:', {
          file: this.selectedFile.name,
          model_name: this.modelName,
          outscale: this.outscale,
          denoise_strength: this.denoiseStrength,
          face_enhance: this.faceEnhance,
          fp32: this.fp32
        })

        const response = await fetch('/api/inference_realesrgan_img', {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${token}`
          },
          body: formData,
          credentials: 'same-origin'
        })

        if (!response.ok) {
          let errorMessage = '处理失败'
          try {
            const errorData = await response.json()
            errorMessage = errorData.error || `请求失败 (${response.status})`
          } catch (e) {
            errorMessage = `请求失败 (${response.status})`
          }

          if (response.status === 401) {
            this.$router.push('/login')
            throw new Error('登录已过期，请重新登录')
          }
          throw new Error(errorMessage)
        }

        const blob = await response.blob()
        if (blob.size === 0) {
          throw new Error('处理结果为空')
        }
        
        this.resultUrl = URL.createObjectURL(blob)
        console.log('处理成功')
        
      } catch (error) {
        console.error('处理失败:', error)
        alert(error.message || '图片处理失败，请重试')
      } finally {
        this.stopTimer()  // 停止计时
        this.processing = false
      }
    },
    downloadResult() {
      if (this.resultUrl) {
        const link = document.createElement('a')
        link.href = this.resultUrl
        link.download = `enhanced_${this.selectedFile.name}`
        document.body.appendChild(link)
        link.click()
        document.body.removeChild(link)
      }
    }
  },
  beforeUnmount() {
    this.stopTimer()  // 组件销毁时清理定时器
  }
}
</script>

<style scoped>
.image-process {
  padding: 20px;
  font-family: 'CustomFont', sans-serif;  /* 添加字体 */
}

.process-container {
  display: flex;
  gap: 20px;
  min-height: 500px;
}

.params-panel-container {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 20px;
  background: rgba(245, 245, 245, 0.5);
  border-radius: 8px;
  box-shadow: 0 2px 4px rgba(0,0,0,0.1);
  backdrop-filter: blur(5px);
  padding: 20px;
}

.params-panel-container h3 {
  margin: 0;
}

.params-panel {
  height: 60vh;  /* 设置高度为视窗高度的60% */
  overflow-y: auto;
  scrollbar-width: thin;
  scrollbar-color: rgba(0, 0, 0, 0.2) transparent;
}

/* Webkit浏览器的滚动条样式 */
.params-panel::-webkit-scrollbar {
  width: 6px;
}

.params-panel::-webkit-scrollbar-track {
  background: transparent;
}

.params-panel::-webkit-scrollbar-thumb {
  background-color: rgba(0, 0, 0, 0.2);
  border-radius: 3px;
}

.params-panel::-webkit-scrollbar-thumb:hover {
  background-color: rgba(0, 0, 0, 0.3);
}

.upload-panel {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 20px;
  background: rgba(245, 245, 245, 0.5);
  border-radius: 8px;
  box-shadow: 0 2px 4px rgba(0,0,0,0.1);
  backdrop-filter: blur(5px);
  padding: 20px;
}

.drop-zone {
  height: 30vh;  /* 修改为视窗高度的30% */
  border: 2px dashed #ccc;
  border-radius: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
  position: relative;
  background: white;
  transition: all 0.3s;
}

.drop-zone:hover {
  border-color: #4CAF50;
}

.drop-zone.has-file {
  border-style: solid;
}

.upload-hint {
  text-align: center;
  color: #666;
}

.upload-icon {
  font-size: 48px;
  margin-bottom: 10px;
}

.file-input {
  background: rgba(255, 255, 255, 0.5);
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  opacity: 0;
  cursor: pointer;
}

.preview {
  width: 100%;
  height: 100%;
  position: relative;
}

.preview img {
  width: 100%;
  height: 100%;
  object-fit: contain;
}

.clear-btn {
  position: absolute;
  top: 10px;
  right: 10px;
  width: 30px;
  height: 30px;
  border-radius: 50%;
  border: none;
  background: rgba(0,0,0,0.5);
  color: white;
  cursor: pointer;
}

.form-group {
  margin-bottom: 20px;
}

.form-group label {
  display: block;
  margin-bottom: 5px;
  font-weight: bold;
}

.input-field {
  background-color: rgb(255, 255, 255,0.8);
  width: 100%;
  padding: 8px;
  border: 1px solid #ddd;
  border-radius: 4px;
}

.btn {
  width: 100%;
  padding: 10px;
  border: none;
  border-radius: 4px;
  background-color: #4CAF50;
  color: white;
  cursor: pointer;
}

.btn:disabled {
  background-color: #ccc;
  cursor: not-allowed;
}

.result-section {
  background: rgb(255, 255, 255,0.5);
  padding: 20px;
  border-radius: 8px;
  box-shadow: 0 2px 4px rgba(0,0,0,0.1);
  height: 100%;
}

.result-section img {
  width: 100%;
  height: 30vh;  /* 设置图片高度为视窗高度的30% */
  object-fit: contain;  /* 保持图片比例 */
  margin: 10px 0;
}

.result-section h3 {
  margin: 0 0 10px 0;  /* 减少标题的外边距 */
}

.result-section .btn {
  margin-top: 10px;  /* 给按钮添加一些上边距 */
}

/* 美化结果区域的滚动条 */
.result-section::-webkit-scrollbar {
  width: 6px;
}

.result-section::-webkit-scrollbar-track {
  background: transparent;
}

.result-section::-webkit-scrollbar-thumb {
  background-color: rgba(0, 0, 0, 0.2);
  border-radius: 3px;
}

.result-section::-webkit-scrollbar-thumb:hover {
  background-color: rgba(0, 0, 0, 0.3);
}

.slider {
  width: 100%;
  margin: 10px 0;
}

.slider-value {
  display: inline-block;
  margin-left: 10px;
  color: #666;
}

.checkbox-group {
  display: flex;
  flex-direction: column;
  gap: 10px;
  margin-bottom: 20px;
}

.checkbox-label {
  display: flex;
  align-items: center;
  gap: 8px;
  cursor: pointer;
  user-select: none;
}

.checkbox-label input[type="checkbox"] {
  width: 16px;
  height: 16px;
}

.model-description {
  font-size: 0.9em;
  color: #666;
  margin-top: 5px;
  padding: 5px;
  border-radius: 4px;
  background-color: rgba(240, 240, 240, 0.8);
}

.processing-indicator {
  position: fixed;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  background: rgba(255, 255, 255, 0.9);
  padding: 20px;
  border-radius: 8px;
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.1);
  text-align: center;
  z-index: 1000;
}

.spinner {
  width: 40px;
  height: 40px;
  margin: 0 auto 10px;
  border: 4px solid #f3f3f3;
  border-top: 4px solid #4CAF50;
  border-radius: 50%;
  animation: spin 1s linear infinite;
}

@keyframes spin {
  0% { transform: rotate(0deg); }
  100% { transform: rotate(360deg); }
}

.progress-section {
  background: white;
  padding: 15px;
  border-radius: 8px;
  box-shadow: 0 1px 3px rgba(0,0,0,0.1);
}

.progress-info {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-top: 8px;
}

.progress-text, .progress-time {
  color: #666;
  font-size: 0.9em;
}

h2 {
  color: #2c3e50;
  margin-bottom: 20px;
  font-family: 'CustomFont', sans-serif;  /* 添加字体 */
}
</style> 