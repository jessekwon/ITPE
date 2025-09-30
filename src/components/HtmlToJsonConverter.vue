<template>
  <div class="converter-container">
    <h3>HTML → JSON 변환기</h3>
    
    <div class="upload-section">
      <input 
        type="file" 
        accept=".html" 
        @change="handleFileUpload"
        ref="fileInput"
        id="fileInput"
        class="file-input"
      />
      <label for="fileInput" class="btn">HTML 파일 선택</label>
    </div>
    
    <div v-if="loading" class="loading">
      변환 중...
    </div>
    
    <div v-if="result" class="result-section">
      <h4>변환 결과</h4>
      <div class="result-info">
        <p><strong>과목:</strong> {{ result.subject }}</p>
        <p><strong>주제 수:</strong> {{ result.topics.length }}개</p>
      </div>
      
      <div class="actions">
        <button @click="downloadJson" class="btn">JSON 다운로드</button>
        <button @click="copyToClipboard" class="btn">클립보드 복사</button>
      </div>
      
      <div class="preview">
        <h5>미리보기 (처음 3개 주제)</h5>
        <pre>{{ JSON.stringify(result.topics.slice(0, 3), null, 2) }}</pre>
      </div>
    </div>
    
    <div v-if="error" class="error">
      <strong>오류:</strong> {{ error }}
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { convertHtmlFileToJson, downloadJsonFile, type SubjectData } from '@/utils/htmlToJson'

const fileInput = ref<HTMLInputElement>()
const loading = ref(false)
const result = ref<SubjectData | null>(null)
const error = ref<string | null>(null)

const handleFileUpload = async (event: Event) => {
  const target = event.target as HTMLInputElement
  const file = target.files?.[0]
  
  if (!file) return
  
  loading.value = true
  error.value = null
  result.value = null
  
  try {
    const data = await convertHtmlFileToJson(file)
    result.value = data
  } catch (err) {
    error.value = err instanceof Error ? err.message : '알 수 없는 오류가 발생했습니다.'
  } finally {
    loading.value = false
  }
}

const downloadJson = () => {
  if (result.value) {
    const filename = `${result.value.subject.replace(/\s+/g, '_')}.json`
    downloadJsonFile(result.value, filename)
  }
}

const copyToClipboard = async () => {
  if (result.value) {
    const jsonString = JSON.stringify(result.value, null, 2)
    try {
      await navigator.clipboard.writeText(jsonString)
      alert('클립보드에 복사되었습니다!')
    } catch (err) {
      console.error('클립보드 복사 실패:', err)
    }
  }
}
</script>

<style scoped>
.converter-container {
  max-width: 800px;
  margin: 0 auto;
  padding: 20px;
}

.upload-section {
  margin-bottom: 20px;
}

.file-input {
  display: none;
}

.result-section {
  margin-top: 20px;
  padding: 20px;
  background: var(--card);
  border-radius: 12px;
}

.result-info {
  margin-bottom: 15px;
}

.result-info p {
  margin: 5px 0;
}

.actions {
  display: flex;
  gap: 10px;
  margin-bottom: 20px;
}

.preview {
  background: #0f1527;
  padding: 15px;
  border-radius: 8px;
  overflow-x: auto;
}

.preview pre {
  margin: 0;
  font-size: 12px;
  line-height: 1.4;
}

.loading {
  text-align: center;
  padding: 20px;
  color: var(--accent);
}

.error {
  color: #ff6b6b;
  padding: 15px;
  background: rgba(255, 107, 107, 0.1);
  border-radius: 8px;
  margin-top: 20px;
}
</style>
