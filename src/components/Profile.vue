<template>
  <div class="profile-container">
    <div class="profile-box">
      <h2>个人信息</h2>
      <div class="form-group">
        <label>用户名</label>
        <input 
          type="text" 
          v-model="userInfo.username" 
          class="input-field"
          placeholder="请输入用户名"
        >
      </div>
      <div class="form-group">
        <label>手机号</label>
        <input 
          type="text" 
          v-model="userInfo.phone" 
          class="input-field input-readonly"
          readonly
          placeholder="未设置"
        >
      </div>
      <div class="form-group">
        <label>原密码</label>
        <input 
          type="password" 
          v-model="userInfo.oldPassword" 
          class="input-field"
          placeholder="请输入原密码"
        >
      </div>
      <div class="form-group">
        <label>新密码</label>
        <input 
          type="password" 
          v-model="userInfo.newPassword" 
          class="input-field"
          placeholder="请输入新密码"
        >
      </div>
      <div class="form-group">
        <label>确认新密码</label>
        <input 
          type="password" 
          v-model="userInfo.confirmPassword" 
          class="input-field"
          placeholder="请再次输入新密码"
        >
      </div>
      <button @click="updateProfile" class="btn">保存修改</button>
      <button @click="logout" class="btn btn-danger">退出登录</button>
    </div>
  </div>
</template>

<script>
export default {
  name: 'UserProfile',
  data() {
    return {
      userInfo: {
        username: '',
        phone: '',
        oldPassword: '',
        newPassword: '',
        confirmPassword: ''
      }
    }
  },
  methods: {
    async fetchUserInfo() {
      try {
        const response = await fetch('/api/user-info', {
          headers: {
            'Authorization': `Bearer ${localStorage.getItem('token')}`
          }
        })
        if (!response.ok) {
          throw new Error('获取用户信息失败')
        }
        const data = await response.json()
        // 只更新用户名和手机号，保持密码字段为空
        this.userInfo = {
          ...this.userInfo,
          username: data.username,
          phone: data.phone || ''
        }
      } catch (error) {
        console.error('获取用户信息失败:', error)
        alert('获取用户信息失败')
      }
    },
    async updateProfile() {
      try {
        // 验证密码修改
        if (this.userInfo.newPassword || this.userInfo.oldPassword) {
          if (!this.userInfo.oldPassword) {
            alert('请输入原密码')
            return
          }
          if (!this.userInfo.newPassword) {
            alert('请输入新密码')
            return
          }
          if (this.userInfo.newPassword !== this.userInfo.confirmPassword) {
            alert('两次输入的新密码不一致')
            return
          }
        }

        const updateData = {
          username: this.userInfo.username
        }

        // 只有在填写了密码字段时才包含密码相关数据
        if (this.userInfo.newPassword) {
          updateData.old_password = this.userInfo.oldPassword
          updateData.new_password = this.userInfo.newPassword
        }

        const response = await fetch('/api/user/profile', {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${localStorage.getItem('token')}`
          },
          body: JSON.stringify(updateData)
        })

        const data = await response.json()
        
        if (response.ok) {
          alert('个人信息更新成功')
          // 清空密码字段
          this.userInfo.oldPassword = ''
          this.userInfo.newPassword = ''
          this.userInfo.confirmPassword = ''
          // 重新获取用户信息
          await this.fetchUserInfo()
        } else {
          throw new Error(data.error || '更新失败')
        }
      } catch (error) {
        console.error('更新失败:', error)
        alert(error.message || '更新失败，请重试')
      }
    },
    logout() {
      localStorage.removeItem('token')
      this.$router.push('/login')
    }
  },
  async created() {
    await this.fetchUserInfo()
  }
}
</script>

<style scoped>
.profile-container {
  min-height: 100vh;  /* 使容器占满整个视窗高度 */
  padding: 20px;
  display: flex;
  justify-content: center;
  align-items: center;  /* 改为居中对齐 */
}

.profile-box {
  background-color: rgba(229, 244, 255, 0.5);
  border-radius: 16px;
  padding: 20px 40px 20px 20px;  
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.15);
  backdrop-filter: blur(5px);
  width: 100%;
  max-width: 450px;
  transform: translateY(-5%);
}

.form-group {
  margin-bottom: 15px;
  display: flex;
  align-items: center;
  justify-content: flex-start;  /* 改为左对齐 */
  gap: 10px;
  padding-right: 20px;  /* 添加右内边距，保持整体居中 */
}

.form-group label {
  flex: 0 0 80px;
  text-align: left;  /* 改为左对齐 */
  margin-bottom: 0;
  font-weight: bold;
  color: #2c3e50;
  padding-left: 20px;  /* 添加左内边距 */
}

.input-field {
  flex: 0 0 auto;  /* 不伸缩 */
  background-color: rgba(255, 255, 255, 0.5);
  width: 80%;  /* 调整输入框宽度 */
  height: 40px;
  padding: 1px;
  border: 1px solid #b5b5b5;
  border-radius: 4px;
  margin-top: 0;  /* 移除顶部间距 */
}

.btn {
  width: 100%;  /* 调整按钮宽度 */
  margin: 8px auto;  /* 上下间距8px，左右自动居中 */
  display: block;  /* 使margin: auto生效 */

}

.btn:hover {
  opacity: 0.9;
}

.btn-danger {
  background-color: #dc3545;
}

h2 {
  color: #2c3e50;
  margin: 0 0 25px 0;  /* 增加下方间距到25px */
  text-align: center;
  font-size: 1.8em;  /* 增大字号 */
  font-weight: 600;  /* 加粗一点 */
}

.input-readonly {
  background-color: #f5f5f5;
  cursor: not-allowed;
}
</style> 