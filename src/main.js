import { createApp } from 'vue'
import App from './App.vue'
import router from './router'
import Antd from 'ant-design-vue'
import 'ant-design-vue/dist/reset.css'
import './assets/styles/fonts.css'

const app = createApp(App)

// 添加全局 API 基础路径
app.config.globalProperties.$apiBase = process.env.VUE_APP_API_BASE_URL || '/api'

app.use(router)
app.use(Antd)
app.mount('#app')
