<template>
  <div class="login-container">
    <h1 class="main-title">Real-ESRGAN图片修复管理页面</h1>
    <div class="login-box">
      <h2>管理员登录</h2>
      <div class="form-group">
        <input 
          type="text" 
          v-model="username" 
          placeholder="管理员账号" 
          class="input-field"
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
      <button @click="handleSubmit" class="btn">登录</button>
    </div>
  </div>
</template>

<script>
export default {
  name: 'AdminLogin',
  data() {
    return {
      username: '',
      password: ''
    }
  },
  methods: {
    async handleSubmit() {
      try {
        if (!this.username || !this.password) {
          alert('用户名和密码不能为空')
          return
        }

        const response = await fetch('/api/admin/login', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            username: this.username,
            password: this.password
          })
        })

        const result = await response.json()

        if (response.ok) {
          localStorage.setItem('admin_token', result.access_token)
          this.$router.push('/admin/home')
        } else {
          alert(result.error || '登录失败')
        }
      } catch (error) {
        console.error('Error:', error)
        alert('登录失败，请重试')
      }
    }
  }
}
</script>

<style scoped>
.login-container {
  height: 100vh;
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  background-image: url('../../assets/images/background.jpg');
  background-size: cover;
}

.login-box {
  background: rgba(255, 255, 255, 0.7);
  padding: 30px;
  border-radius: 8px;
  box-shadow: 0 0 10px rgba(0,0,0,0.1);
  width: 350px;
  height: 350px;
}

.form-group {
  margin-bottom: 15px;
}

.input-field {
  width: 100%;
  padding: 8px;
  border: 1px solid #ddd;
  border-radius: 4px;
  box-sizing: border-box;
}

.btn {
  width: 100%;
  padding: 10px;
  background-color: #4CAF50;
  color: white;
  border: none;
  border-radius: 4px;
  cursor: pointer;
}

.btn:hover {
  background-color: #45a049;
}

.admin-login-container {
  font-family: 'CustomFont', sans-serif;
}

.login-box h2 {
  font-family: 'CustomFont', sans-serif;
  margin-bottom: 60px;
  text-align: center;
  color: #2c3e50;
  font-size: 24px;
}

.main-title {
  font-family: 'CustomFont', sans-serif;
  color: #ffffff;
  font-size: 28px;
  text-align: center;
  margin-bottom: 100px;
  text-shadow: 2px 2px 4px rgba(0, 0, 0, 0.3);
}
</style> 