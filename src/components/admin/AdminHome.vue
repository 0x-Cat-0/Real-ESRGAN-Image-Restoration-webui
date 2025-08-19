<template>
  <div class="admin-container">
    <div class="sidebar">
      <div class="logo">Real-ESRGAN 管理系统</div>
      <div class="menu-content">
        <div class="menu-items">
          <div 
            v-for="(item, index) in menuItems" 
            :key="index"
            :class="['menu-item', { active: currentTab === item.key }]"
            @click="currentTab = item.key"
          >
            {{ item.label }}
          </div>
        </div>
        <div class="menu-item logout" @click="handleLogout">退出登录</div>
      </div>
    </div>
    
    <div class="main-content">
      <!-- 系统监控 -->
      <SystemMonitor v-if="currentTab === 'monitor'" />

      <!-- 用户管理 -->
      <div v-if="currentTab === 'users'" class="content-section">
        <h2>用户管理</h2>
        
        <!-- 搜索和过滤区 -->
        <div class="filter-section">
          <div class="search-box">
            <a-input
              v-model:value="userSearch"
              placeholder="搜索用户名或手机号"
              @input="debounceSearch"
              style="width: 250px"
              allow-clear
            >
              <template #prefix>
                <search-outlined />
              </template>
            </a-input>
            <a-button type="primary" @click="showAddUserModal">
              添加用户
            </a-button>
          </div>
          <div class="filter-options">
            <a-checkbox
              v-model:checked="includeDeleted"
              @change="fetchUsers"
            >
              显示已禁用用户
            </a-checkbox>
          </div>
        </div>

        <!-- 用户表格 -->
        <a-table
          :dataSource="users"
          :columns="userColumns"
          :loading="loading"
          :pagination="false"
          rowKey="id"
        >
          <template #bodyCell="{ column, record }">
            <template v-if="column.key === 'status'">
              <a-tag :color="record.is_deleted ? 'red' : 'green'">
                {{ record.is_deleted ? '已禁用' : '正常' }}
              </a-tag>
            </template>
            <template v-if="column.key === 'action'">
              <a-space>
                <a-button type="primary" size="small" @click="showEditUserModal(record)">
                  编辑
                </a-button>
                <a-button
                  :type="record.is_deleted ? 'primary' : 'primary'"
                  :danger="!record.is_deleted"
                  size="small"
                  @click="toggleUserStatus(record)"
                >
                  {{ record.is_deleted ? '启用' : '禁用' }}
                </a-button>
                <a-button
                  type="primary"
                  danger
                  size="small"
                  @click="handleDeleteUser(record)"
                >
                  删除
                </a-button>
              </a-space>
            </template>
          </template>
        </a-table>

        <!-- 分页控件 -->
        <div class="pagination">
          <a-pagination
            v-model:current="currentPage"
            v-model:pageSize="perPage"
            :total="totalUsers"
            :showSizeChanger="true"
            :pageSizeOptions="['10', '20', '50', '100']"
            @change="handlePageChange"
            @showSizeChange="handleSizeChange"
            :showTotal="(total) => `共 ${total} 条记录`"
          />
        </div>

        <!-- 用户表单模态框 -->
        <a-modal
          :title="userFormMode === 'add' ? '添加用户' : '编辑用户'"
          v-model:visible="userModalVisible"
          @ok="handleUserSubmit"
          @cancel="handleUserCancel"
          :confirmLoading="submitLoading"
        >
          <a-form
            :model="userForm"
            :rules="userFormRules"
            ref="userFormRef"
            :label-col="{ span: 6 }"
            :wrapper-col="{ span: 16 }"
          >
            <a-form-item label="用户名" name="username">
              <a-input v-model:value="userForm.username" />
            </a-form-item>
            <a-form-item label="手机号" name="phone">
              <a-input v-model:value="userForm.phone" />
            </a-form-item>
            <a-form-item 
              label="密码" 
              name="password"
              v-if="userFormMode === 'add'"
            >
              <a-input-password v-model:value="userForm.password" />
            </a-form-item>
          </a-form>
        </a-modal>
      </div>

      <!-- 使用统计 -->
      <div v-if="currentTab === 'statistics'" class="content-section">
        <h2>使用统计</h2>
        
        <div v-if="isLoading" class="loading-overlay">
          <div class="loading-spinner"></div>
        </div>
        
        <!-- 统计卡片 -->
        <div class="stats-cards">
          <div class="stat-card">
            <h3>今日处理量</h3>
            <div class="stat-numbers">
              <div class="stat-item">
                <i class="stat-icon">📷</i>
                <div class="stat-detail">
                  <span class="stat-label">图片处理</span>
                  <span class="stat-value">{{ todayStats.imageCount }}</span>
                </div>
              </div>
              <div class="stat-item">
                <i class="stat-icon">🎥</i>
                <div class="stat-detail">
                  <span class="stat-label">视频处理</span>
                  <span class="stat-value">{{ todayStats.videoCount }}</span>
                </div>
              </div>
            </div>
          </div>
          
          <div class="stat-card">
            <h3>总处理量</h3>
            <div class="stat-numbers">
              <div class="stat-item">
                <i class="stat-icon">📷</i>
                <div class="stat-detail">
                  <span class="stat-label">图片总量</span>
                  <span class="stat-value">{{ totalStats.imageCount }}</span>
                </div>
              </div>
              <div class="stat-item">
                <i class="stat-icon">🎥</i>
                <div class="stat-detail">
                  <span class="stat-label">视频总量</span>
                  <span class="stat-value">{{ totalStats.videoCount }}</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- 图表展示 -->
        <div class="charts-container">
          <div class="chart-card">
            <h3>处理量趋势</h3>
            <div class="chart-toolbar">
              <select v-model="chartPeriod" @change="fetchStats">
                <option value="week">最近7天</option>
                <option value="month">最近30天</option>
              </select>
            </div>
            <div ref="trendChart" class="chart"></div>
          </div>

          <div class="chart-card">
            <h3>类型分布</h3>
            <div ref="pieChart" class="chart"></div>
          </div>
        </div>
      </div>

      <!-- 任务监控 -->
      <div v-if="currentTab === 'tasks'" class="content-section">
        <h2>任务监控</h2>
        
        <!-- 搜索和过滤区 -->
        <div class="filter-section">
          <div class="task-filters">
            <a-select v-model:value="taskType" style="width: 120px" @change="fetchTasks">
              <a-select-option value="all">全部任务</a-select-option>
              <a-select-option value="image">图片任务</a-select-option>
              <a-select-option value="video">视频任务</a-select-option>
            </a-select>
            <a-select v-model:value="taskStatus" style="width: 120px; margin-left: 8px" @change="fetchTasks">
              <a-select-option value="all">全部状态</a-select-option>
              <a-select-option value="pending">等待中</a-select-option>
              <a-select-option value="processing">处理中</a-select-option>
              <a-select-option value="completed">已完成</a-select-option>
              <a-select-option value="failed">失败</a-select-option>
            </a-select>
          </div>
        </div>

        <!-- 任务表格 -->
        <table class="data-table">
          <thead>
            <tr>
              <th>任务ID</th>
              <th>用户</th>
              <th>类型</th>
              <th>模型</th>
              <th>开始时间</th>
              <th>结束时间</th>
              <th>状态</th>
              <th>参数</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="task in tasks" :key="task.task_id">
              <td>{{ task.task_id }}</td>
              <td>{{ task.username }}</td>
              <td>{{ task.type === 'image' ? '图片' : '视频' }}</td>
              <td>{{ task.model_name }}</td>
              <td>{{ formatDate(task.start_time) }}</td>
              <td>{{ formatDate(task.end_time) }}</td>
              <td>
                <span :class="['status-badge', getStatusClass(task.status)]">
                  {{ getStatusText(task.status) }}
                </span>
              </td>
              <td>
                <a-button type="primary" size="small" @click="showParameters(task)">查看参数</a-button>
              </td>
              <td>
                <a-button 
                  v-if="task.status === 'processing'" 
                  type="primary" 
                  danger
                  size="small"
                  @click="cancelTask(task)"
                >
                  取消
                </a-button>
                <a-button 
                  v-if="task.status === 'completed'" 
                  type="primary"
                  size="small"
                  @click="viewResult(task)"
                >
                  查看结果
                </a-button>
              </td>
            </tr>
          </tbody>
        </table>

        <!-- 分页控件 -->
        <div class="pagination">
          <a-pagination
            v-model:current="currentPage"
            :total="totalPages * perPage"
            :pageSize="perPage"
            @change="changePage"
            show-size-changer
            :pageSizeOptions="['10', '20', '50']"
            @showSizeChange="changePageSize"
          />
        </div>

        <!-- 参数弹窗 -->
        <div v-if="showParamDialog" class="dialog-overlay" @click="closeParamDialog">
          <div class="dialog-content" @click.stop>
            <h3>任务参数</h3>
            <div class="param-list">
              <div class="param-item">
                <span class="param-label">模型：</span>
                <span class="param-value">{{ selectedTask.model_name }}</span>
              </div>
              <div class="param-item">
                <span class="param-label">降噪强度：</span>
                <span class="param-value">{{ selectedTask.denoise_strength }}</span>
              </div>
              <div class="param-item">
                <span class="param-label">放大倍数：</span>
                <span class="param-value">{{ selectedTask.outscale }}x</span>
              </div>
            </div>
            <a-button type="primary" @click="closeParamDialog">关闭</a-button>
          </div>
        </div>

        <!-- 结果对话框 -->
        <div v-if="showResultDialog" class="dialog-overlay" @click="closeResultDialog">
          <div class="dialog-content result-dialog" @click.stop>
            <h3>处理结果</h3>
            <div class="result-comparison">
              <div class="result-item">
                <h4>处理前</h4>
                <template v-if="currentTask?.type === 'image'">
                  <img :src="'data:image/jpeg;base64,' + originalImage" alt="原始图片">
                </template>
                <template v-else>
                  <video 
                    controls 
                    :src="'data:video/mp4;base64,' + originalImage"
                    class="video-player"
                  >
                    您的浏览器不支持视频播放
                  </video>
                </template>
              </div>
              <div class="result-item">
                <h4>处理后</h4>
                <template v-if="currentTask?.type === 'image'">
                  <img :src="'data:image/jpeg;base64,' + processedImage" alt="处理后图片">
                </template>
                <template v-else>
                  <video 
                    controls 
                    :src="'data:video/mp4;base64,' + processedImage"
                    class="video-player"
                  >
                    您的浏览器不支持视频播放
                  </video>
                </template>
              </div>
            </div>
            <div class="result-info">
              <div class="info-item">
                <span class="info-label">处理时间：</span>
                <span>{{ resultInfo.processing_time }} 秒</span>
              </div>
              <div class="info-item">
                <span class="info-label">文件大小：</span>
                <span>{{ formatFileSize(resultInfo.file_size) }}</span>
              </div>
            </div>
            <a-button type="primary" @click="closeResultDialog">关闭</a-button>
          </div>
        </div>
      </div>

      <!-- 用户限制管理 -->
      <div v-if="currentTab === 'limits'" class="content-section">
        <h2>用户限制管理</h2>
        
        <div v-if="isLimitLoading" class="loading-overlay">
          <div class="loading-spinner"></div>
        </div>
        
        <!-- 搜索和操作区 -->
        <div class="filter-section">
          <div class="search-box">
            <a-input
              v-model:value="limitSearch"
              placeholder="搜索用户名"
              @input="filterLimits"
              style="width: 250px"
              allow-clear
            >
              <template #prefix>
                <search-outlined />
              </template>
            </a-input>
          </div>
          <div class="batch-actions">
            <a-button type="primary" @click="batchReset">批量重置</a-button>
          </div>
        </div>

        <table class="data-table">
          <thead>
            <tr>
              <th>用户ID</th>
              <th>用户名</th>
              <th>图片限制</th>
              <th>视频限制</th>
              <th>上次重置时间</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="limit in filteredLimits" :key="limit.user_id">
              <td>{{ limit.user_id }}</td>
              <td>{{ limit.username }}</td>
              <td>
                <div class="limit-input-group">
                  <a-input-number
                    v-model:value="limit.image_limit"
                    :min="0"
                    :precision="0"
                    @change="validateInput($event, limit, 'image_limit')"
                    :class="{ 'modified': isModified(limit, 'image_limit') }"
                    style="width: 100px"
                  />
                  <span class="limit-unit">次/月</span>
                </div>
              </td>
              <td>
                <div class="limit-input-group">
                  <a-input-number
                    v-model:value="limit.video_limit"
                    :min="0"
                    :precision="0"
                    @change="validateInput($event, limit, 'video_limit')"
                    :class="{ 'modified': isModified(limit, 'video_limit') }"
                    style="width: 100px"
                  />
                  <span class="limit-unit">次/月</span>
                </div>
              </td>
              <td>{{ formatDate(limit.last_reset) }}</td>
              <td>
                <a-button 
                  type="primary"
                  size="small"
                  @click="updateUserLimit(limit)"
                  :disabled="!isLimitModified(limit)"
                >
                  保存
                </a-button>
                <a-button 
                  type="primary"
                  danger
                  size="small"
                  @click="resetLimit(limit)"
                >
                  重置
                </a-button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- 管理员管理 -->
      <div v-if="currentTab === 'admins'" class="content-section">
        <h2>管理员管理</h2>
        
        <!-- 搜索和操作栏 -->
        <div class="filter-section">
          <div class="search-box">
            <a-input
              v-model:value="adminSearch"
              placeholder="搜索管理员用户名"
              @input="debounceAdminSearch"
              style="width: 250px"
              allow-clear
            >
              <template #prefix>
                <search-outlined />
              </template>
            </a-input>
            <a-button type="primary" @click="showAddAdminModal">
              添加管理员
            </a-button>
          </div>
        </div>

        <!-- 管理员列表 -->
        <a-table
          :dataSource="adminUsers"
          :columns="adminColumns"
          :loading="adminLoading"
          :pagination="false"
          rowKey="id"
        >
          <template #bodyCell="{ column, record }">
            <template v-if="column.key === 'action'">
              <a-space>
                <a-button type="primary" size="small" @click="showEditAdminModal(record)">
                  编辑
                </a-button>
                <a-button
                  type="primary"
                  danger
                  size="small"
                  @click="handleDeleteAdmin(record)"
                >
                  删除
                </a-button>
              </a-space>
            </template>
          </template>
        </a-table>

        <!-- 分页器 -->
        <div class="pagination">
          <a-pagination
            v-model:current="adminCurrentPage"
            v-model:pageSize="adminPageSize"
            :total="adminTotal"
            :showSizeChanger="true"
            :pageSizeOptions="['10', '20', '50', '100']"
            @change="handleAdminPageChange"
            @showSizeChange="handleAdminSizeChange"
            :showTotal="(total) => `共 ${total} 条记录`"
          />
        </div>

        <!-- 添加/编辑管理员对话框 -->
        <a-modal
          :title="adminFormMode === 'add' ? '添加管理员' : '修改密码'"
          v-model:visible="adminModalVisible"
          @ok="handleAdminSubmit"
          @cancel="handleAdminCancel"
          :confirmLoading="adminSubmitLoading"
        >
          <a-form
            :model="adminForm"
            :rules="adminFormRules"
            ref="adminFormRef"
            :label-col="{ span: 6 }"
            :wrapper-col="{ span: 16 }"
          >
            <a-form-item 
              label="用户名" 
              name="username" 
              v-if="adminFormMode === 'add'"
            >
              <a-input v-model:value="adminForm.username" />
            </a-form-item>
            <a-form-item 
              :label="adminFormMode === 'add' ? '密码' : '新密码'"
              name="password"
            >
              <a-input-password v-model:value="adminForm.password" />
            </a-form-item>
          </a-form>
        </a-modal>
      </div>
    </div>
  </div>
</template>

<script>
import * as echarts from 'echarts'
import { Button, Select, Pagination, Input, Checkbox, Modal } from 'ant-design-vue'
import { SearchOutlined } from '@ant-design/icons-vue'
import SystemMonitor from './SystemMonitor.vue'

export default {
  name: 'AdminHome',
  components: {
    AButton: Button,
    ASelect: Select,
    ASelectOption: Select.Option,
    APagination: Pagination,
    AInput: Input,
    ACheckbox: Checkbox,
    AModal: Modal,
    SearchOutlined,
    SystemMonitor
  },
  data() {
    return {
      currentTab: 'monitor',
      menuItems: [
        { key: 'monitor', label: '系统监控' },
        { key: 'statistics', label: '使用统计' },
        { key: 'tasks', label: '任务监控' },
        { key: 'limits', label: '用户限制' },
        { key: 'users', label: '用户管理' },
        { key: 'admins', label: '管理员管理' }
      ],
      users: [],
      todayStats: { imageCount: 0, videoCount: 0 },
      totalStats: { imageCount: 0, videoCount: 0 },
      taskType: 'all',
      taskStatus: 'all',
      tasks: [],
      userLimits: [],
      userSearch: '',
      includeDeleted: false,
      currentPage: 1,
      perPage: 10,
      totalPages: 1,
      totalUsers: 0,
      sortBy: 'created_at',
      sortOrder: 'desc',
      searchTimeout: null,
      chartPeriod: 'week',
      trendChart: null,
      pieChart: null,
      isLoading: false,
      limitSearch: '',
      filteredLimits: [],
      originalLimits: {},
      isLimitLoading: false,
      showParamDialog: false,
      selectedTask: null,
      showResultDialog: false,
      originalImage: '',
      processedImage: '',
      resultInfo: {
        processing_time: 0,
        file_size: 0
      },
      currentTask: null,
      userColumns: [
        { title: 'ID', dataIndex: 'id', key: 'id', sorter: true },
        { title: '用户名', dataIndex: 'username', key: 'username', sorter: true },
        { title: '手机号', dataIndex: 'phone', key: 'phone' },
        { 
          title: '创建时间', 
          dataIndex: 'created_at', 
          key: 'created_at',
          sorter: true,
          customRender: ({ text }) => this.formatDate(text)
        },
        { 
          title: '最后登录', 
          dataIndex: 'last_login', 
          key: 'last_login',
          sorter: true,
          customRender: ({ text }) => this.formatDate(text)
        },
        { title: '状态', key: 'status' },
        { title: '操作', key: 'action' }
      ],
      userModalVisible: false,
      userFormMode: 'add',
      userForm: {
        id: null,
        username: '',
        phone: '',
        password: ''
      },
      userFormRules: {
        username: [
          { required: true, message: '请输入用户名', trigger: 'blur' },
          { min: 3, max: 80, message: '长度在 3 到 80 个字符', trigger: 'blur' }
        ],
        phone: [
          { required: true, message: '请输入手机号', trigger: 'blur' },
          { pattern: /^1[3-9]\d{9}$/, message: '请输入正确的手机号', trigger: 'blur' }
        ],
        password: [
          { required: true, message: '请输入密码', trigger: 'blur' },
          { min: 6, message: '密码长度不能小于6位', trigger: 'blur' }
        ]
      },
      submitLoading: false,
      adminSearch: '',
      adminUsers: [],
      adminLoading: false,
      adminCurrentPage: 1,
      adminPageSize: 10,
      adminTotal: 0,
      adminModalVisible: false,
      adminFormMode: 'add',
      adminForm: {
        id: null,
        username: '',
        password: ''
      },
      adminFormRules: {
        username: [
          { required: true, message: '请输入用户名', trigger: 'blur' },
          { min: 3, max: 80, message: '长度在 3 到 80 个字符', trigger: 'blur' }
        ],
        password: [
          { required: true, message: '请输入新密码', trigger: 'blur' },
          { min: 6, message: '密码长度不能小于6位', trigger: 'blur' }
        ]
      },
      adminSubmitLoading: false,
      adminColumns: [
        { title: 'ID', dataIndex: 'id', key: 'id' },
        { title: '用户名', dataIndex: 'username', key: 'username' },
        { 
          title: '创建时间', 
          dataIndex: 'created_at', 
          key: 'created_at',
          customRender: ({ text }) => this.formatDate(text)
        },
        { 
          title: '最后登录', 
          dataIndex: 'last_login', 
          key: 'last_login',
          customRender: ({ text }) => this.formatDate(text)
        },
        { title: '操作', key: 'action' }
      ]
    }
  },
  computed: {
    filteredTasks() {
      return this.tasks.filter(task => {
        if (this.taskType !== 'all' && task.type !== this.taskType) return false
        if (this.taskStatus !== 'all' && task.status !== this.taskStatus) return false
        return true
      })
    }
  },
  watch: {
    currentTab: {
      handler(newTab) {
        if (newTab === 'statistics') {
          this.$nextTick(() => {
            this.fetchStats()
          })
        } else if (newTab === 'limits') {
          this.$nextTick(() => {
            this.fetchUserLimits()
          })
        }
      },
      immediate: true
    }
  },
  methods: {
    formatDate(date) {
      if (!date) return '-'
      return new Date(date).toLocaleString()
    },
    debounceSearch() {
      if (this.searchTimeout) {
        clearTimeout(this.searchTimeout)
      }
      this.searchTimeout = setTimeout(() => {
        this.currentPage = 1
        this.fetchUsers()
      }, 300)
    },
    async fetchUsers() {
      try {
        const queryParams = new URLSearchParams({
          page: this.currentPage,
          per_page: this.perPage,
          include_deleted: this.includeDeleted,
          sort_by: this.sortBy,
          sort_order: this.sortOrder
        })

        if (this.userSearch) {
          queryParams.append('search', this.userSearch)
        }

        const response = await fetch(`/api/admin/users?${queryParams}`, {
          headers: {
            'Authorization': `Bearer ${localStorage.getItem('admin_token')}`
          }
        })

        if (!response.ok) {
          throw new Error('请求失败')
        }

        const data = await response.json()
        if (data.code === 200) {
          this.users = data.data.items
          this.totalUsers = data.data.total
          this.totalPages = data.data.pages
          this.currentPage = data.data.current_page
        } else {
          throw new Error(data.message || '获取数据失败')
        }
      } catch (error) {
        this.$message.error(error.message || '获取用户列表失败')
      }
    },
    async toggleUserStatus(record) {
      try {
        const action = record.is_deleted ? '启用' : '禁用'
        
        // 使用 ant-design-vue 的确认对话框
        await this.$confirm({
          title: '确认操作',
          content: `确认${action}用户 "${record.username}" 吗？`,
          okText: '确认',
          cancelText: '取消',
          type: 'warning'
        })
        
        const response = await fetch(`/api/admin/users/${record.id}/status`, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${localStorage.getItem('admin_token')}`
          },
          body: JSON.stringify({
            is_deleted: !record.is_deleted  // 切换状态
          })
        })
        
        const data = await response.json()
        
        if (data.code === 200) {
          this.$message.success(`${action}成功`)
          // 重新获取用户列表以确保数据同步
          await this.fetchUsers()
        } else if (data.code === 404) {
          this.$message.error('用户不存在')
        } else if (data.code === 400) {
          this.$message.error('参数错误')
        } else {
          throw new Error(data.message || '操作失败')
        }
      } catch (error) {
        // 如果是用户取消操作，不显示错误提示
        if (error.toString().includes('cancel')) {
          return
        }
        this.$message.error(error.message || '操作失败')
      }
    },
    async fetchStats() {
      this.isLoading = true
      try {
        const response = await fetch('/api/admin/statistics', {
          headers: {
            'Authorization': `Bearer ${localStorage.getItem('admin_token')}`
          }
        })

        if (response.ok) {
          const data = await response.json()
          this.todayStats = data.today
          this.totalStats = data.total
          this.$nextTick(() => {
            this.initCharts()
          })
        } else {
          const error = await response.json()
          alert(error.error || '获取统计数据失败')
        }
      } catch (error) {
        console.error('获取统计数据失败:', error)
        alert('获取统计数据失败')
      } finally {
        this.isLoading = false
      }
    },
    initCharts() {
      if (!this.$refs.trendChart || !this.$refs.pieChart) {
        return
      }

      // 如果实例存在，先销毁
      this.trendChart?.dispose()
      this.pieChart?.dispose()

      // 重新初始化图表
      this.trendChart = echarts.init(this.$refs.trendChart)
      this.pieChart = echarts.init(this.$refs.pieChart)

      // 设置趋势图配置
      const trendOption = {
        tooltip: {
          trigger: 'axis'
        },
        legend: {
          data: ['图片处理', '视频处理']
        },
        xAxis: {
          type: 'category',
          data: ['周一', '周二', '周三', '周四', '周五', '周六', '周日']
        },
        yAxis: {
          type: 'value'
        },
        series: [
          {
            name: '图片处理',
            type: 'line',
            data: [this.todayStats.imageCount, 120, 140, 160, 180, 200, 220],
            smooth: true
          },
          {
            name: '视频处理',
            type: 'line',
            data: [this.todayStats.videoCount, 20, 30, 40, 50, 60, 70],
            smooth: true
          }
        ]
      }

      // 设置饼图配置
      const pieOption = {
        tooltip: {
          trigger: 'item',
          formatter: '{a} <br/>{b}: {c} ({d}%)'
        },
        legend: {
          orient: 'vertical',
          left: 10,
          data: ['图片处理', '视频处理']
        },
        series: [
          {
            name: '处理类型',
            type: 'pie',
            radius: ['50%', '70%'],
            avoidLabelOverlap: false,
            label: {
              show: false,
              position: 'center'
            },
            emphasis: {
              label: {
                show: true,
                fontSize: '30',
                fontWeight: 'bold'
              }
            },
            labelLine: {
              show: false
            },
            data: [
              { value: this.totalStats.imageCount, name: '图片处理' },
              { value: this.totalStats.videoCount, name: '视频处理' }
            ]
          }
        ]
      }

      // 渲染图表
      this.trendChart.setOption(trendOption)
      this.pieChart.setOption(pieOption)
    },
    handleResize() {
      this.trendChart?.resize()
      this.pieChart?.resize()
    },
    async fetchTasks() {
      try {
        const queryParams = new URLSearchParams({
          page: this.currentPage,
          per_page: this.perPage,
          type: this.taskType,
          status: this.taskStatus
        })

        const response = await fetch(`/api/admin/tasks?${queryParams}`, {
          headers: {
            'Authorization': `Bearer ${localStorage.getItem('admin_token')}`
          }
        })

        if (response.ok) {
          const data = await response.json()
          this.tasks = data.tasks
          this.totalPages = data.pages
          this.currentPage = data.current_page
        } else {
          const error = await response.json()
          alert(error.error || '获取任务列表失败')
        }
      } catch (error) {
        console.error('获取任务列表失败:', error)
        alert('获取任务列表失败')
      }
    },
    async fetchUserLimits() {
      try {
        const response = await fetch('/api/admin/users/limits', {
          headers: {
            'Authorization': `Bearer ${localStorage.getItem('admin_token')}`
          }
        })

        if (response.ok) {
          this.userLimits = await response.json()
          this.filteredLimits = this.userLimits
          this.originalLimits = this.userLimits.reduce((acc, limit) => {
            acc[limit.user_id] = {
              image_limit: limit.image_limit,
              video_limit: limit.video_limit
            }
            return acc
          }, {})
        } else {
          const error = await response.json()
          alert(error.error || '获取用户限制列表失败')
        }
      } catch (error) {
        console.error('获取用户限制列表失败:', error)
        alert('获取用户限制列表失败')
      }
    },
    validateInput(value, limit, field) {
      // 确保值为非负整数
      if (value < 0) {
        limit[field] = 0
      } else {
        limit[field] = Math.floor(Number(value))
      }
    },
    async updateUserLimit(limit) {
      if (!this.validateLimit(limit)) {
        return
      }

      try {
        const response = await fetch(`/api/admin/users/${limit.user_id}/limits`, {
          method: 'PUT',
          headers: {
            'Authorization': `Bearer ${localStorage.getItem('admin_token')}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            image_limit: parseInt(limit.image_limit),
            video_limit: parseInt(limit.video_limit)
          })
        })

        if (response.ok) {
          this.originalLimits[limit.user_id] = {
            image_limit: parseInt(limit.image_limit),
            video_limit: parseInt(limit.video_limit)
          }
          alert('用户限制更新成功')
        } else {
          const error = await response.json()
          alert(error.message || '更新失败')
        }
      } catch (error) {
        console.error('更新用户限制失败:', error)
        alert('更新失败，请重试')
      }
    },
    handleLogout() {
      localStorage.removeItem('admin_token')
      this.$router.push('/admin/login')
    },
    updateSort(column) {
      if (this.sortBy === column) {
        this.sortOrder = this.sortOrder === 'desc' ? 'asc' : 'desc'
      } else {
        this.sortBy = column
        this.sortOrder = 'desc'
      }
      this.fetchUsers()
    },
    changePage(page) {
      this.currentPage = page
      this.fetchTasks()
    },
    changePageSize() {
      this.currentPage = 1
      this.fetchTasks()
    },
    filterLimits() {
      if (!this.limitSearch) {
        this.filteredLimits = this.userLimits
      } else {
        this.filteredLimits = this.userLimits.filter(limit => 
          limit.username.toLowerCase().includes(this.limitSearch.toLowerCase())
        )
      }
    },
    validateLimit(limit) {
      if (limit.image_limit < 0 || limit.video_limit < 0) {
        alert('限制数量不能为负数')
        return false
      }
      if (!Number.isInteger(Number(limit.image_limit)) || !Number.isInteger(Number(limit.video_limit))) {
        alert('限制数量必须为整数')
        return false
      }
      return true
    },
    async resetLimit(limit) {
      try {
        await this.$confirm({
          title: '确认重置',
          content: `确认重置用户 "${limit.username}" 的使用限制吗？图片处理次数将重置为50次/月，视频处理次数将重置为10次/月。`,
          okText: '确认',
          cancelText: '取消',
          type: 'warning'
        })

        const response = await fetch(`/api/admin/users/${limit.user_id}/limits`, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${localStorage.getItem('admin_token')}`
          },
          body: JSON.stringify({
            image_limit: 50,
            video_limit: 10
          })
        })

        const data = await response.json()
        if (response.ok && data.message === '更新成功') {
          this.$message.success('重置成功')
          // 更新本地数据
          limit.image_limit = 50
          limit.video_limit = 10
          limit.last_reset = new Date().toISOString()
          // 更新原始数据，避免显示修改标记
          this.originalLimits[limit.user_id] = {
            image_limit: 50,
            video_limit: 10
          }
        } else if (response.status === 404) {
          this.$message.error('用户限制记录不存在')
        } else {
          throw new Error(data.error || '重置失败')
        }
      } catch (error) {
        if (error.toString().includes('cancel')) {
          return
        }
        this.$message.error(error.message || '重置失败')
      }
    },
    isModified(limit, field) {
      return this.originalLimits[limit.user_id] && 
             this.originalLimits[limit.user_id][field] !== limit[field]
    },
    isLimitModified(limit) {
      return this.isModified(limit, 'image_limit') || this.isModified(limit, 'video_limit')
    },
    batchReset() {
      // 实现批量重置逻辑
    },
    getStatusClass(status) {
      if (status === 'processing') return 'processing-status'
      if (status === 'completed') return 'completed-status'
      if (status === 'failed') return 'failed-status'
      return ''
    },
    getStatusText(status) {
      if (status === 'processing') return '处理中'
      if (status === 'completed') return '已完成'
      if (status === 'failed') return '失败'
      return status
    },
    showParameters(task) {
      this.selectedTask = task
      this.showParamDialog = true
    },
    closeParamDialog() {
      this.showParamDialog = false
    },
    async viewResult(task) {
      try {
        const response = await fetch(`/api/admin/tasks/${task.task_id}/result`, {
          headers: {
            'Authorization': `Bearer ${localStorage.getItem('admin_token')}`
          }
        })
        
        if (response.ok) {
          const result = await response.json()
          this.originalImage = result.original_file
          this.processedImage = result.processed_file
          this.resultInfo = {
            processing_time: result.processing_time || 0,
            file_size: result.file_size || 0
          }
          this.currentTask = task
          this.showResultDialog = true
        } else {
          alert('获取结果失败')
        }
      } catch (error) {
        console.error('查看结果失败:', error)
        alert('查看结果失败')
      }
    },
    closeResultDialog() {
      this.showResultDialog = false
    },
    async cancelTask(task) {
      try {
        const response = await fetch(`/api/admin/tasks/${task.task_id}/cancel`, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${localStorage.getItem('admin_token')}`
          }
        })

        if (response.ok) {
          alert('任务已取消')
          this.fetchTasks()
        } else {
          alert('取消任务失败')
        }
      } catch (error) {
        console.error('取消任务失败:', error)
        alert('取消任务失败')
      }
    },
    formatFileSize(bytes) {
      if (!bytes || bytes === 0) return '0 B'
      const k = 1024
      const sizes = ['B', 'KB', 'MB', 'GB']
      const i = Math.floor(Math.log(bytes) / Math.log(k))
      return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
    },
    showAddUserModal() {
      this.userFormMode = 'add'
      this.userForm = {
        id: null,
        username: '',
        phone: '',
        password: ''
      }
      this.userModalVisible = true
    },
    showEditUserModal(record) {
      this.userFormMode = 'edit'
      this.userForm = {
        id: record.id,
        username: record.username,
        phone: record.phone || '',
        password: ''
      }
      this.userModalVisible = true
    },
    async handleUserSubmit() {
      try {
        await this.$refs.userFormRef.validate()
        this.submitLoading = true

        const url = this.userFormMode === 'add' 
          ? '/api/admin/users' 
          : `/api/admin/users/${this.userForm.id}`
        
        const response = await fetch(url, {
          method: this.userFormMode === 'add' ? 'POST' : 'PUT',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${localStorage.getItem('admin_token')}`
          },
          body: JSON.stringify({
            username: this.userForm.username,
            phone: this.userForm.phone || null,
            ...(this.userFormMode === 'add' ? { password: this.userForm.password } : {})
          })
        })

        const data = await response.json()
        
        if (data.code === 200) {
          this.$message.success(this.userFormMode === 'add' ? '添加成功' : '更新成功')
          this.userModalVisible = false
          this.fetchUsers()
          this.$refs.userFormRef?.resetFields()
        } else {
          throw new Error(data.message)
        }
      } catch (error) {
        this.$message.error(error.message || '操作失败')
      } finally {
        this.submitLoading = false
      }
    },
    handleUserCancel() {
      this.userModalVisible = false
      this.$refs.userFormRef?.resetFields()
    },
    handlePageChange(page, pageSize) {
      this.currentPage = page
      this.perPage = pageSize
      this.fetchUsers()
    },
    handleSizeChange(current, size) {
      this.perPage = size
      this.currentPage = 1
      this.fetchUsers()
    },
    async handleDeleteUser(record) {
      try {
        // 添加更详细的确认信息
        await this.$confirm({
          title: '确认删除',
          content: `确认删除用户 "${record.username}" 吗？此操作将同时删除该用户的所有记录，包括处理记录、使用记录、任务记录等。此操作不可恢复！`,
          okText: '确认删除',
          cancelText: '取消',
          type: 'warning',
          okButtonProps: {
            danger: true
          }
        })
        
        // 修改删除请求的URL
        const response = await fetch(`/api/admin/users/${record.id}/delete`, {
          method: 'DELETE',
          headers: {
            'Authorization': `Bearer ${localStorage.getItem('admin_token')}`
          }
        })
        
        const data = await response.json()
        
        if (data.code === 200) {
          this.$message.success('删除成功')
          // 重新获取用户列表
          await this.fetchUsers()
        } else if (data.code === 404) {
          this.$message.error('用户不存在')
        } else if (data.code === 500) {
          // 添加对服务器错误的特殊处理
          this.$message.error(`删除失败: ${data.message}`)
        } else {
          throw new Error(data.message || '删除失败')
        }
      } catch (error) {
        // 如果是用户取消操作，不显示错误提示
        if (error.toString().includes('cancel')) {
          return
        }
        this.$message.error(error.message || '删除失败')
      }
    },
    async fetchAdminUsers() {
      this.adminLoading = true
      try {
        const queryParams = new URLSearchParams({
          page: this.adminCurrentPage,
          size: this.adminPageSize,
          search: this.adminSearch || ''  // 确保 search 参数不为 undefined
        })

        const response = await fetch(`/api/admin/admins?${queryParams}`, {
          headers: {
            'Authorization': `Bearer ${localStorage.getItem('admin_token')}`
          }
        })

        const data = await response.json()
        if (data.code === 200) {
          this.adminUsers = data.data.admins
          this.adminTotal = data.data.total
          this.adminCurrentPage = data.data.current_page
        } else {
          throw new Error(data.message || '获取管理员列表失败')
        }
      } catch (error) {
        this.$message.error(error.message || '获取管理员列表失败')
      } finally {
        this.adminLoading = false
      }
    },
    async handleDeleteAdmin(record) {
      try {
        // 检查是否是删除自己
        const currentAdminId = localStorage.getItem('admin_id')
        if (String(record.id) === String(currentAdminId)) {
          this.$message.error('不能删除自己的账号')
          return
        }

        // 使用 Modal.confirm 而不是 this.$modal.confirm
        const confirmed = await new Promise((resolve) => {
          Modal.confirm({
            title: '确认删除',
            content: `确认删除管理员 "${record.username}" 吗？此操作不可恢复！`,
            okText: '确认删除',
            cancelText: '取消',
            type: 'warning',
            okButtonProps: {
              danger: true
            },
            onOk: () => resolve(true),
            onCancel: () => resolve(false)
          })
        })

        if (!confirmed) {
          return
        }
        
        const response = await fetch(`/api/admin/admins/${record.id}`, {
          method: 'DELETE',
          headers: {
            'Authorization': `Bearer ${localStorage.getItem('admin_token')}`
          }
        })
        
        const data = await response.json()
        
        if (data.code === 200) {
          this.$message.success('删除成功')
          await this.fetchAdminUsers()
        } else if (data.code === 404) {
          this.$message.error('管理员不存在')
        } else if (data.code === 400) {
          this.$message.error(data.message)
        } else {
          throw new Error(data.message || '删除失败')
        }
      } catch (error) {
        this.$message.error(error.message || '删除失败')
      }
    },
    showAddAdminModal() {
      this.adminFormMode = 'add'
      this.adminForm = {
        id: null,
        username: '',
        password: ''
      }
      this.adminModalVisible = true
    },
    showEditAdminModal(record) {
      this.adminFormMode = 'edit'
      this.adminForm = {
        id: record.id,
        password: ''
      }
      this.adminModalVisible = true
    },
    async handleAdminSubmit() {
      try {
        const valid = await this.$refs.adminFormRef.validate()
        if (!valid) {
          return
        }
        
        this.adminSubmitLoading = true

        const url = this.adminFormMode === 'add' 
          ? '/api/admin/admins' 
          : `/api/admin/admins/${this.adminForm.id}`
        
        const response = await fetch(url, {
          method: this.adminFormMode === 'add' ? 'POST' : 'PUT',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${localStorage.getItem('admin_token')}`
          },
          body: JSON.stringify(
            this.adminFormMode === 'add' 
              ? {
                  username: this.adminForm.username,
                  password: this.adminForm.password
                }
              : {
                  password: this.adminForm.password
                }
          )
        })

        const data = await response.json()
        
        if (data.code === 200) {
          this.$message.success(this.adminFormMode === 'add' ? '添加成功' : '密码修改成功')
          this.adminModalVisible = false
          await this.fetchAdminUsers()
          this.$refs.adminFormRef?.resetFields()
        } else if (data.code === 404) {
          this.$message.error('管理员不存在')
        } else {
          throw new Error(data.message || '操作失败')
        }
      } catch (error) {
        this.$message.error(error.message || '操作失败')
      } finally {
        this.adminSubmitLoading = false
      }
    },
    handleAdminCancel() {
      this.adminModalVisible = false
      this.$refs.adminFormRef?.resetFields()
    },
    handleAdminPageChange(page, pageSize) {
      this.adminCurrentPage = page
      this.adminPageSize = pageSize
      this.fetchAdminUsers()
    },
    handleAdminSizeChange(current, size) {
      this.adminPageSize = size
      this.adminCurrentPage = 1
      this.fetchAdminUsers()
    },
    debounceAdminSearch() {
      if (this.searchTimeout) {
        clearTimeout(this.searchTimeout)
      }
      this.searchTimeout = setTimeout(() => {
        this.adminCurrentPage = 1  // 搜索时重置页码
        this.fetchAdminUsers()
      }, 300)
    }
  },
  mounted() {
    this.fetchUsers()
    this.fetchTasks()
    this.fetchUserLimits()
    this.filteredLimits = this.userLimits
    this.fetchAdminUsers()
    window.addEventListener('resize', this.handleResize)
  },
  beforeUnmount() {
    window.removeEventListener('resize', this.handleResize)
    this.trendChart?.dispose()
    this.pieChart?.dispose()
  }
}
</script>

<style scoped>
.admin-container {
  display: flex;
  min-height: 100vh;
  background-color: #f0f2f5;
}

.sidebar {
  width: 250px;
  background-color: #2c3e50;
  color: white;
  padding: 20px 0;
  display: flex;
  flex-direction: column;
  position: fixed;
  height: 100vh;
  left: 0;
  top: 0;
  z-index: 10;
}

.logo {
  padding: 20px;
  font-size: 18px;
  font-weight: bold;
  border-bottom: 1px solid #3c546c;
  font-family: 'CustomFont', sans-serif;
}

.menu-content {
  display: flex;
  flex-direction: column;
  flex: 1;
  justify-content: space-between;
  padding-bottom: 20px;
}

.menu-items {
  flex-grow: 1;
}

.menu-item {
  padding: 15px 20px;
  cursor: pointer;
  transition: background-color 0.3s;
}

.menu-item:hover {
  background-color: #3c546c;
}

.menu-item.active {
  background-color: #3c546c;
}

.logout {
  border-top: 1px solid #3c546c;
  margin-top: auto;
}

.main-content {
  flex: 1;
  margin-left: 250px; /* 与侧边栏宽度相同 */
  padding: 20px;
  min-height: 100vh;
  width: calc(100% - 250px); /* 减去侧边栏宽度 */
  box-sizing: border-box;
  overflow-x: hidden; /* 防止水平滚动 */
}

.content-section {
  background: white;
  padding: 20px;
  border-radius: 8px;
  box-shadow: 0 2px 4px rgba(0,0,0,0.1);
}

.data-table {
  width: 100%;
  border-collapse: collapse;
  margin-top: 20px;
}

.data-table th,
.data-table td {
  padding: 12px;
  text-align: left;
  border-bottom: 1px solid #ddd;
}

.data-table th {
  background-color: #f8f9fa;
}

.stats-cards {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
  gap: 20px;
  margin-bottom: 30px;
}

.stat-card {
  background: white;
  border-radius: 10px;
  padding: 20px;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.1);
}

.stat-item {
  display: flex;
  align-items: center;
  margin: 15px 0;
}

.stat-icon {
  font-size: 24px;
  margin-right: 15px;
}

.stat-detail {
  display: flex;
  flex-direction: column;
}

.stat-label {
  color: #666;
  font-size: 14px;
}

.stat-value {
  font-size: 24px;
  font-weight: bold;
  color: #2c3e50;
}

.charts-container {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(400px, 1fr));
  gap: 20px;
  margin-top: 30px;
}

.chart-card {
  background: white;
  border-radius: 10px;
  padding: 20px;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.1);
}

.chart {
  height: 300px;
  margin-top: 20px;
}

.chart-toolbar {
  display: flex;
  justify-content: flex-end;
  margin: 10px 0;
}

.chart-toolbar select {
  padding: 6px 12px;
  border: 1px solid #ddd;
  border-radius: 4px;
  background-color: white;
}

h3 {
  margin: 0;
  color: #2c3e50;
  font-size: 18px;
  font-family: 'CustomFont', sans-serif;
}

.filter-section {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;
}

.search-box {
  display: flex;
  gap: 16px;
  align-items: center;
}

.filter-options {
  display: flex;
  gap: 16px;
}

.status-badge {
  padding: 4px 8px;
  border-radius: 12px;
  font-size: 12px;
}

.status-badge.active {
  background-color: #e6f4ea;
  color: #1e7e34;
}

.status-badge.disabled {
  background-color: #fbe9e7;
  color: #dc3545;
}

.pagination {
  display: flex;
  justify-content: center;
  align-items: center;
  margin-top: 20px;
  gap: 10px;
}

.pagination button {
  padding: 6px 12px;
  background-color: #4CAF50;
  color: white;
  border: none;
  border-radius: 4px;
  cursor: pointer;
}

.pagination button:disabled {
  background-color: #cccccc;
  cursor: not-allowed;
}

.pagination select {
  padding: 6px;
  border: 1px solid #ddd;
  border-radius: 4px;
  margin-left: 10px;
}

.page-info {
  margin: 0 10px;
}

.sort-icon {
  margin-left: 5px;
  cursor: pointer;
}

th {
  cursor: pointer;
}

th:hover {
  background-color: #f0f0f0;
}

.loading-overlay {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(255, 255, 255, 0.8);
  display: flex;
  justify-content: center;
  align-items: center;
}

.loading-spinner {
  width: 40px;
  height: 40px;
  border: 4px solid #f3f3f3;
  border-top: 4px solid #3498db;
  border-radius: 50%;
  animation: spin 1s linear infinite;
}

@keyframes spin {
  0% { transform: rotate(0deg); }
  100% { transform: rotate(360deg); }
}

.limit-input-group {
  display: flex;
  align-items: center;
}

.limit-input {
  padding: 8px;
  border: 1px solid #ddd;
  border-radius: 4px;
  width: 100px;
}

.limit-unit {
  margin-left: 5px;
}

.batch-actions {
  display: flex;
  gap: 10px;
}

.batch-btn {
  padding: 6px 12px;
  background-color: #4CAF50;
  color: white;
  border: none;
  border-radius: 4px;
  cursor: pointer;
}

.dialog-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.5);
  display: flex;
  justify-content: center;
  align-items: center;
}

.dialog-content {
  background: white;
  padding: 20px;
  border-radius: 8px;
  max-width: 80%;
  max-height: 80%;
  overflow: auto;
}

.param-list {
  margin-bottom: 20px;
}

.param-item {
  margin-bottom: 10px;
}

.param-label {
  font-weight: bold;
}

.param-value {
  margin-left: 10px;
}

.close-btn {
  padding: 8px 16px;
  background-color: #4CAF50;
  color: white;
  border: none;
  border-radius: 4px;
  cursor: pointer;
}

.result-dialog {
  min-width: 900px;
  max-width: 90%;
  max-height: 90vh;
  overflow: auto;
}

.result-comparison {
  display: flex;
  justify-content: space-between;
  gap: 20px;
  margin: 20px 0;
}

.result-item {
  flex: 1;
  text-align: center;
}

.result-item img {
  width: 100%;
  height: 400px;
  object-fit: contain;
  background-color: #f5f5f5;
  border: 1px solid #ddd;
  border-radius: 4px;
}

.result-info {
  margin-top: 20px;
}

.info-item {
  margin-bottom: 10px;
}

.info-label {
  font-weight: bold;
}

.task-filters {
  display: flex;
  gap: 8px;
}

.video-player {
  width: 100%;
  height: 400px;
  object-fit: contain;
  background-color: #f5f5f5;
  border: 1px solid #ddd;
  border-radius: 4px;
}

/* 确保图表容器有足够的宽度 */
:deep(.monitor-container) {
  width: 100%;
  box-sizing: border-box;
}

:deep(.status-cards),
:deep(.gpu-section),
:deep(.charts-section) {
  width: 100%;
  box-sizing: border-box;
}

/* 确保图表能够自适应容器宽度 */
:deep(.chart-container) {
  width: 100%;
  box-sizing: border-box;
}

:deep(.trend-chart) {
  width: 100% !important;
  height: 300px !important;
}
</style> 