<template>
  <div class="login-container">
    <h1 class="main-title">欢迎使用 Real-ESRGAN 超分辨率处理工具</h1>
    <div class="login-box">
      <h2>{{ isLogin ? '登录' : '注册' }}</h2>
      <div class="form-group">
        <input 
          type="text" 
          v-model="username" 
          :placeholder="isLogin ? '用户名/手机号' : '用户名'" 
          class="input-field"
        >
      </div>
      <div class="form-group" v-if="!isLogin">
        <input 
          type="text" 
          
          v-model="phone" 
          placeholder="手机号" 
          class="input-field"
          maxlength="11"
          @input="validatePhone"
        >
      </div>
      <div class="form-group">
        <input 
          type="password" 
          v-model="password" 
          placeholder="密码" 
          class="input-field"
        >
      </div>
      <button @click="handleSubmit" class="btn">{{ isLogin ? '登录' : '注册' }}</button>
      <p class="switch-text" @click="toggleMode">
        {{ isLogin ? '没有账号？点击注册' : '已有账号？点击登录' }}
      </p>
    </div>
  </div>
</template>

<script>
export default {
  name: 'LoginPage',
  data() {
    return {
      username: '',
      password: '',
      phone: '',
      isLogin: true
    }
  },
  methods: {
    validatePhone() {
      // 限制只能输入数字
      this.phone = this.phone.replace(/\D/g, '')
    },
    async handleSubmit() {
      try {
        if (!this.isLogin && !this.validatePhoneFormat()) {
          alert('请输入正确的手机号码')
          return
        }

        if (!this.username || !this.password) {
          alert('用户名和密码不能为空')
          return
        }

        const url = this.isLogin ? '/api/login' : '/api/register'
        const data = {
          username: this.username,
          password: this.password
        }
        
        if (!this.isLogin) {
          data.phone = this.phone
        }

        console.log('发送请求到:', window.location.origin + url)
        
        const response = await fetch(url, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify(data)
        })
        
        console.log('请求URL:', response.url)
        console.log('响应状态:', response.status)
        console.log('响应头:', Object.fromEntries(response.headers.entries()))

        const result = await response.json()
        console.log('响应数据:', result)

        if (response.ok) {
          if (this.isLogin) {
            localStorage.setItem('token', result.access_token)
            this.$router.push('/home')
          } else {
            alert('注册成功，请登录')
            this.isLogin = true
          }
        } else {
          alert(result.error || '操作失败')
        }
      } catch (error) {
        console.error('Error:', error)
        alert('操作失败，请重试')
      }
    },
    validatePhoneFormat() {
      return /^1[3-9]\d{9}$/.test(this.phone)
    },
    toggleMode() {
      this.isLogin = !this.isLogin
      this.username = ''
      this.password = ''
      this.phone = ''
    }
  }
}
</script>

<style scoped>
.main-title {
  font-family: 'CustomFont', sans-serif;
  color: #000000;
  font-size: 28px;
  text-align: center;
  margin-bottom: 100px;
  text-shadow: 2px 2px 4px rgba(255, 255, 255, 0.3);
  position: relative;
  z-index: 1;
}

.login-container {
  height: 100vh;
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  background-image: url('@/assets/images/background.jpg');
  background-size: cover;
  background-position: center;
  background-repeat: no-repeat;
  position: relative;
}

.login-container::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background-color: white;
  opacity: 0.2;
}

.login-box {
  background-color: rgba(255, 255, 255, 0.8);
  padding: 30px;
  border-radius: 8px;
  box-shadow: 0 0 10px rgba(0,0,0,0.1);
  width: 400px;
  position: relative;
  z-index: 1;
  font-family: 'CustomFont', sans-serif;
}

.login-box h2 {
  margin-bottom: 30px;
  color: #333;
  text-align: center;
  font-family: 'CustomFont', sans-serif;
}

.form-group {
  margin-bottom: 15px;
}

.input-field {
  width: 100%;
  padding: 10px;
  background-color: rgba(255, 255, 255, 0.1);
  border: 1px solid rgba(0, 0, 0, 0.8);
  border-radius: 4px;
  font-size: 16px;
  color: #000;
  outline: none;
  transition: all 0.3s ease;
}

.btn{
  background-color: #3bcd95;
  width: 100%;
  border-radius: 4px;
  border-block-color: rgb(87, 87, 87);
  margin-top: 20px;
}

.input-field::placeholder {
  color: rgba(0, 0, 0, 0.6);
}

.input-field:focus {
  border-color: #000;
  background-color: rgba(255, 255, 255, 0.4);
}

.switch-text {
  font-family: 'CustomFont', sans-serif;
  color: #4CAF50;
  cursor: pointer;
  margin-top: 15px;
}
</style> 