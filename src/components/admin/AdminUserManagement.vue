<template>
  <div class="admin-user-container">
    <!-- 顶部操作栏 -->
    <div class="operation-bar">
      <el-button type="primary" @click="showAddDialog">添加管理员</el-button>
      <el-input
        v-model="searchQuery"
        placeholder="搜索用户名"
        class="search-input"
        clearable
        @clear="handleSearch"
        @keyup.enter="handleSearch"
      >
        <template #suffix>
          <el-icon class="el-input__icon" @click="handleSearch">
            <Search />
          </el-icon>
        </template>
      </el-input>
    </div>

    <!-- 用户列表表格 -->
    <el-table :data="adminUsers" v-loading="loading" style="width: 100%">
      <el-table-column prop="id" label="ID" width="80" />
      <el-table-column prop="username" label="用户名" />
      <el-table-column prop="created_at" label="创建时间" width="180">
        <template #default="scope">
          {{ formatDate(scope.row.created_at) }}
        </template>
      </el-table-column>
      <el-table-column prop="last_login" label="最后登录时间" width="180">
        <template #default="scope">
          {{ formatDate(scope.row.last_login) }}
        </template>
      </el-table-column>
      <el-table-column prop="is_deleted" label="状态" width="100">
        <template #default="scope">
          <el-tag :type="scope.row.is_deleted ? 'danger' : 'success'">
            {{ scope.row.is_deleted ? '已禁用' : '正常' }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column label="操作" width="200" fixed="right">
        <template #default="scope">
          <el-button-group>
            <el-button 
              size="small" 
              type="primary" 
              @click="showEditDialog(scope.row)"
            >
              编辑
            </el-button>
            <el-button 
              size="small" 
              :type="scope.row.is_deleted ? 'success' : 'danger'"
              @click="toggleUserStatus(scope.row)"
            >
              {{ scope.row.is_deleted ? '启用' : '禁用' }}
            </el-button>
          </el-button-group>
        </template>
      </el-table-column>
    </el-table>

    <!-- 分页器 -->
    <div class="pagination">
      <el-pagination
        v-model:current-page="currentPage"
        v-model:page-size="pageSize"
        :page-sizes="[10, 20, 50, 100]"
        layout="total, sizes, prev, pager, next"
        :total="total"
        @size-change="handleSizeChange"
        @current-change="handleCurrentChange"
      />
    </div>

    <!-- 添加/编辑对话框 -->
    <el-dialog
      :title="dialogType === 'add' ? '添加管理员' : '编辑管理员'"
      v-model="dialogVisible"
      width="500px"
    >
      <el-form
        ref="formRef"
        :model="form"
        :rules="rules"
        label-width="100px"
      >
        <el-form-item label="用户名" prop="username">
          <el-input v-model="form.username" />
        </el-form-item>
        <el-form-item 
          label="密码" 
          prop="password"
          :rules="dialogType === 'add' ? rules.password : []"
        >
          <el-input 
            v-model="form.password" 
            type="password" 
            placeholder="不修改请留空"
          />
        </el-form-item>
      </el-form>
      <template #footer>
        <span class="dialog-footer">
          <el-button @click="dialogVisible = false">取消</el-button>
          <el-button type="primary" @click="handleSubmit">确定</el-button>
        </span>
      </template>
    </el-dialog>
  </div>
</template>

<script>
import { ref, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import { Search } from '@element-plus/icons-vue'

export default {
  name: 'AdminUserManagement',
  components: {
    Search
  },
  setup() {
    const loading = ref(false)
    const adminUsers = ref([])
    const currentPage = ref(1)
    const pageSize = ref(10)
    const total = ref(0)
    const searchQuery = ref('')
    const dialogVisible = ref(false)
    const dialogType = ref('add')
    const formRef = ref(null)
    
    const form = ref({
      username: '',
      password: ''
    })

    const rules = {
      username: [
        { required: true, message: '请输入用户名', trigger: 'blur' },
        { min: 3, max: 20, message: '长度在 3 到 20 个字符', trigger: 'blur' }
      ],
      password: [
        { required: true, message: '请输入密码', trigger: 'blur' },
        { min: 6, max: 20, message: '长度在 6 到 20 个字符', trigger: 'blur' }
      ]
    }

    // 获取管理员列表
    const fetchAdminUsers = async () => {
      loading.value = true
      try {
        const response = await fetch(`/api/admin/users?page=${currentPage.value}&size=${pageSize.value}&search=${searchQuery.value}`, {
          headers: {
            'Authorization': `Bearer ${localStorage.getItem('admin_token')}`
          }
        })
        const data = await response.json()
        if (data.code === 200) {
          adminUsers.value = data.data.items
          total.value = data.data.total
        }
      } catch (error) {
        ElMessage.error('获取管理员列表失败')
      } finally {
        loading.value = false
      }
    }

    // 显示添加对话框
    const showAddDialog = () => {
      dialogType.value = 'add'
      form.value = {
        username: '',
        password: ''
      }
      dialogVisible.value = true
    }

    // 显示编辑对话框
    const showEditDialog = (row) => {
      dialogType.value = 'edit'
      form.value = {
        id: row.id,
        username: row.username,
        password: ''
      }
      dialogVisible.value = true
    }

    // 提交表单
    const handleSubmit = async () => {
      if (!formRef.value) return
      
      await formRef.value.validate(async (valid) => {
        if (valid) {
          try {
            const url = dialogType.value === 'add' ? '/api/admin/users' : `/api/admin/users/${form.value.id}`
            const method = dialogType.value === 'add' ? 'POST' : 'PUT'
            
            const response = await fetch(url, {
              method,
              headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${localStorage.getItem('admin_token')}`
              },
              body: JSON.stringify(form.value)
            })
            
            const data = await response.json()
            if (data.code === 200) {
              ElMessage.success(dialogType.value === 'add' ? '添加成功' : '修改成功')
              dialogVisible.value = false
              fetchAdminUsers()
            } else {
              ElMessage.error(data.message)
            }
          } catch (error) {
            ElMessage.error('操作失败')
          }
        }
      })
    }

    // 切换用户状态
    const toggleUserStatus = async (row) => {
      try {
        const response = await fetch(`/api/admin/users/${row.id}/status`, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${localStorage.getItem('admin_token')}`
          },
          body: JSON.stringify({
            is_deleted: !row.is_deleted
          })
        })
        
        const data = await response.json()
        if (data.code === 200) {
          ElMessage.success(row.is_deleted ? '启用成功' : '禁用成功')
          fetchAdminUsers()
        } else {
          ElMessage.error(data.message)
        }
      } catch (error) {
        ElMessage.error('操作失败')
      }
    }

    // 格式化日期
    const formatDate = (date) => {
      if (!date) return '-'
      return new Date(date).toLocaleString()
    }

    // 搜索
    const handleSearch = () => {
      currentPage.value = 1
      fetchAdminUsers()
    }

    // 分页
    const handleSizeChange = (val) => {
      pageSize.value = val
      fetchAdminUsers()
    }

    const handleCurrentChange = (val) => {
      currentPage.value = val
      fetchAdminUsers()
    }

    onMounted(() => {
      fetchAdminUsers()
    })

    return {
      loading,
      adminUsers,
      currentPage,
      pageSize,
      total,
      searchQuery,
      dialogVisible,
      dialogType,
      form,
      formRef,
      rules,
      showAddDialog,
      showEditDialog,
      handleSubmit,
      toggleUserStatus,
      formatDate,
      handleSearch,
      handleSizeChange,
      handleCurrentChange
    }
  }
}
</script>

<style scoped>
.admin-user-container {
  padding: 20px;
}

.operation-bar {
  margin-bottom: 20px;
  display: flex;
  justify-content: space-between;
}

.search-input {
  width: 300px;
}

.pagination {
  margin-top: 20px;
  display: flex;
  justify-content: flex-end;
}
</style> 