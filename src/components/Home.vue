<template>
  <div class="home">
    <nav class="nav-bar">
      <button 
        v-for="(tab, index) in tabs" 
        :key="index"
        @click="currentTab = tab.name"
        :class="['nav-btn', { active: currentTab === tab.name }]"
      >
        {{ tab.label }}
      </button>
      <button @click="goToProfile" class="profile-btn">我的</button>
    </nav>

    <div class="container">
      <component :is="currentTabComponent"></component>
    </div>
  </div>
</template>

<script>
import ImageProcess from './ImageProcess.vue'
import VideoProcess from './VideoProcess.vue'
import MainPage from './MainPage.vue'
import DataAnalysis from './DataAnalysis.vue'

export default {
  name: 'HomePage',
  components: {
    ImageProcess,
    VideoProcess,
    MainPage,
    DataAnalysis
  },
  data() {
    return {
      currentTab: 'MainPage',
      tabs: [
        { name: 'MainPage', label: '主页' },
        { name: 'ImageProcess', label: '图片处理' },
        { name: 'VideoProcess', label: '视频处理' },
        { name: 'DataAnalysis', label: '历史记录' }
      ],
      parameters: {}
    }
  },
  computed: {
    currentTabComponent() {
      return this.currentTab
    }
  },
  methods: {
    goToProfile() {
      this.$router.push('/profile')
    }
  },
  async created() {
    try {
      const response = await fetch('/parameters', {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      })
      this.parameters = await response.json()
    } catch (error) {
      console.error('Error:', error)
    }
  }
}
</script>

<style scoped>
.home-container {
  font-family: 'CustomFont', sans-serif;
}

.header {
  font-family: 'CustomFont', sans-serif;
}

.nav-menu {
  font-family: 'CustomFont', sans-serif;
}

.nav-bar {
  background-color: rgba(255, 255, 255, 0.2); 
  padding: 15px;
  margin-bottom: 20px;
}

.nav-btn {
  background: none;
  border: none;
  color: rgba(22, 22, 22, 0.8);
  padding: 10px 20px;
  cursor: pointer;
  margin: 0 5px;
}

.nav-btn.active {
  background-color: rgba(108, 123, 122, 0.5);
  border-radius: 4px;
}

.profile-btn {
  background-color: rgba(108, 123, 122, 0.3);
  color: rgba(22, 22, 22, 0.8);
  border: none;
  padding: 10px 20px;
  border-radius: 4px;
  cursor: pointer;
  float: right;
  transition: background-color 0.3s;
}

.profile-btn:hover {
  background-color: #575757;
}
</style>