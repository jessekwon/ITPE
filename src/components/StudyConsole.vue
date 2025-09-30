<template>
  <div class="study-console">
    <!-- 상단 네비게이션 -->
    <header class="top-nav">
      <h1 class="app-title">콘솔 앱</h1>
      <div class="nav-buttons">
      </div>
    </header>

    <div class="main-content">
      <!-- 왼쪽 콘솔 영역 -->
      <div class="console-panel">
        <h2 class="panel-title">콘솔</h2>
        
        <div v-if="!selectedFile && !showConverter" class="subject-selection">
          <h3>— 과목 선택 —</h3>
          
          <div v-if="isLoadingFile" class="loading-overlay">
            <div class="loading-spinner"></div>
            <p>파일을 로드하는 중...</p>
          </div>
          
          <div v-if="jsonFiles.length > 0" class="file-list">
            <div 
              v-for="(file, index) in jsonFiles" 
              :key="index"
              class="file-item"
              @click="selectFile(file)"
            >
              [{{ index + 1 }}] {{ file._loaded ? file.subject : file.name }} ({{ file.name }}.json{{ file._loaded ? `, 토픽 ${file.topicCount}개` : '' }})
            </div>
          </div>
          <div v-else class="welcome-message">
            <p>환영합니다! 폴더를 불러오면 과목 메뉴가 나타납니다.</p>
            <p>이미 로드된 경우 :q로 과목 메뉴를 볼 수 있어요.</p>
          </div>
          <div class="instructions">
            <p>숫자를 입력하면 과목을 선택합니다. (:q로 언제든 과목 메뉴로 돌아오기)</p>
          </div>
          
          <div class="converter-button-container">
            <button @click="showConverter = true" class="converter-btn">
              📄 HTML → JSON 변환기
            </button>
          </div>
        </div>

        <div v-else-if="!selectedFile && showConverter" class="converter-view">
          <div class="converter-header">
            <button @click="showConverter = false" class="back-btn">← 과목 선택으로 돌아가기</button>
          </div>
          <HtmlToJsonConverter />
        </div>

        <div v-else-if="selectedFile && displayMode === 'searchResult'" class="search-result-view">
          <div class="topic-header">
            <h3>검색 결과: "{{ lastSearchKeyword }}"</h3>
            <div class="progress-info">
              {{ searchResults.length }}개 발견
            </div>
          </div>
          
          <div class="topic-list">
            <div 
              v-for="(result, index) in searchResults" 
              :key="index"
              class="topic-list-item"
              @click="selectSearchResult(result.index)"
            >
              <span class="topic-number">[{{ result.index + 1 }}]</span>
              <span class="topic-name">{{ result.topic.topic }}</span>
            </div>
          </div>
          
          <div v-if="searchResults.length === 0" class="no-results">
            <p>검색 결과가 없습니다.</p>
          </div>
          
          <div class="instructions">
            <p>토픽 번호를 입력하여 해당 토픽으로 이동하세요. (:q = 과목 메뉴)</p>
          </div>
        </div>

        <div v-else-if="selectedFile && displayMode === 'topicList'" class="topic-list-view">
          <div class="topic-header">
            <h3>{{ selectedFile.subject }}</h3>
            <div class="progress-info">
              총 {{ selectedFile.topics.length }}개 토픽
            </div>
          </div>
          
          <div class="topic-list">
            <div 
              v-for="(topic, index) in selectedFile.topics" 
              :key="index"
              class="topic-list-item"
              @click="selectTopic(index)"
            >
              <span class="topic-number">[{{ index + 1 }}]</span>
              <span class="topic-name">{{ topic.topic }}</span>
            </div>
          </div>
          
          <div class="instructions">
            <p>토픽 번호를 입력하여 해당 토픽부터 학습을 시작하세요.</p>
          </div>
        </div>

        <div v-else-if="selectedFile" class="topic-view">
          <div class="topic-header">
            <h3>{{ selectedFile.subject }}</h3>
            <div class="progress-info">
              {{ currentTopicIndex + 1 }} / {{ selectedFile.topics.length }}
            </div>
          </div>
          
          <div v-if="currentTopic" class="topic-content">
            <div v-if="displayMode === 'topic'" class="topic-only">
              <h4 class="topic-title">{{ currentTopic.topic }}</h4>
            </div>
            
            <div v-else-if="displayMode === 'detail'" class="topic-detail">
              <h4 class="topic-title">{{ currentTopic.topic }}</h4>
              <div class="detail-content">
                <div v-if="currentTopic.정의" class="detail-section">
                  <h5>[정의]</h5>
                  <p v-html="formatText(currentTopic.정의)"></p>
                </div>
                <div v-if="currentTopic.두음" class="detail-section">
                  <h5>[두음]</h5>
                  <p v-html="formatText(currentTopic.두음)"></p>
                </div>
                <div v-if="currentTopic.상세설명" class="detail-section">
                  <h5>[상세설명]</h5>
                  <p v-html="formatText(currentTopic.상세설명)"></p>
                </div>
                <div v-if="currentTopic.이미지" class="image-section">
                  <img 
                    :src="currentTopic.이미지" 
                    :alt="currentTopic.topic"
                    class="topic-image"
                    @click="showImageModal = true"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- 오른쪽 덱 정보 -->
      <div class="deck-info-panel">
        <h2 class="panel-title">덱 정보</h2>
        <div class="info-content">
          <div class="info-item">
            <span class="info-label">선택한 과목:</span>
            <span class="info-value">{{ selectedFile ? selectedFile.subject : '-' }}</span>
          </div>
          <div class="info-item">
            <span class="info-label">파일명:</span>
            <span class="info-value">{{ selectedFile ? selectedFile.name + '.json' : '-' }}</span>
          </div>
          <div class="info-item">
            <span class="info-label">과목 수:</span>
            <span class="info-value">{{ jsonFiles.length }}</span>
          </div>
          <div class="info-item">
            <span class="info-label">현재 토픽 수:</span>
            <span class="info-value">{{ selectedFile ? selectedFile.topics.length : 0 }}</span>
          </div>
          <div class="info-item">
            <span class="info-label">진행도:</span>
            <span class="info-value">{{ selectedFile ? `${currentTopicIndex + 1} / ${selectedFile.topics.length}` : '0 / 0' }}</span>
          </div>
          <div class="info-item">
            <span class="info-label">단계:</span>
            <span class="info-value">{{ displayMode }}</span>
          </div>
          <div class="info-item">
            <span class="info-label">현재 토픽:</span>
            <span class="info-value">{{ currentTopic ? currentTopic.topic : '-' }}</span>
          </div>
        </div>
      </div>
    </div>

    <!-- 하단 입력창 -->
    <div class="input-section">
      <div class="input-container">
        <input 
          v-model="inputValue"
          @keydown.enter="handleKeyDown"
          @compositionstart="isComposing = true"
          @compositionend="isComposing = false"
          :placeholder="getPlaceholder()"
          class="command-input"
        />
        <button @click="handleInput" class="execute-btn">실행</button>
      </div>
      <div class="tip">
        TIP: Enter는 순서대로 주제→답. !검색, 숫자 선택, q 과목 메뉴.
      </div>
    </div>

    <!-- 이미지 모달 -->
    <div v-if="showImageModal" class="image-modal" @click="showImageModal = false">
      <div class="modal-content" @click.stop>
        <img :src="currentTopic?.이미지" :alt="currentTopic?.topic" class="modal-image" />
        <button @click="showImageModal = false" class="close-btn">×</button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import HtmlToJsonConverter from '@/components/HtmlToJsonConverter.vue'

interface Topic {
  index?: number
  topic: string
  define?: string
  head?: string
  remark?: string | null
  image?: string[]
  정의?: string
  두음?: string
  상세설명?: string
  이미지?: string
}

interface JsonFileData {
  subject: string
  topics: Topic[]
}

interface JsonFile {
  name: string
  subject: string
  topics: Topic[]
  topicCount: number
  _loader?: () => Promise<{ default: JsonFileData }> // 지연 로딩용 함수
  _loaded?: boolean // 로드 완료 여부
}

const jsonFiles = ref<JsonFile[]>([])
const selectedFile = ref<JsonFile | null>(null)
const currentTopicIndex = ref(0)
const displayMode = ref<'topicList' | 'topic' | 'detail' | 'searchResult'>('topicList')
const inputValue = ref('')
const showImageModal = ref(false)
const showConverter = ref(false)
const isLoadingFile = ref(false)
const searchResults = ref<Array<{ index: number; topic: Topic }>>([])
const lastSearchKeyword = ref('')
const isComposing = ref(false)

const currentTopic = computed(() => {
  if (!selectedFile.value) return null
  const topic = selectedFile.value.topics[currentTopicIndex.value]
  if (!topic) return null
  
  // 필드명 통일 (define -> 정의, head -> 두음, remark -> 상세설명)
  return {
    topic: topic.topic,
    정의: topic.정의 || topic.define || '',
    두음: topic.두음 || topic.head || '',
    상세설명: topic.상세설명 || topic.remark || '',
    이미지: topic.이미지 || (topic.image && topic.image.length > 0 ? '/' + topic.image[0] : '')
  }
})

const loadJsonFiles = async () => {
  try {
    // 🔥 LAZY LOADING: eager: false로 변경 - 파일 목록만 가져오고 내용은 나중에 로드
    const modules = import.meta.glob('/src/assets/json/*.json', { eager: false })
    const files: JsonFile[] = []
    
    for (const path in modules) {
      const fileName = path.split('/').pop()?.replace('.json', '') || 'Unknown'
      
      // 파일 목록만 먼저 추가 (실제 데이터는 아직 로드 안 함)
      files.push({
        name: fileName,
        subject: fileName, // 임시로 파일명 사용
        topics: [],
        topicCount: 0,
        _loader: modules[path] // 로더 함수 저장
      })
    }
    
    // 파일명으로 정렬
    files.sort((a, b) => a.name.localeCompare(b.name))
    
    jsonFiles.value = files
  } catch (error) {
    console.error('JSON 파일 로드 실패:', error)
  }
}

const selectFile = async (file: JsonFile) => {
  // 🔥 실제 파일 데이터를 여기서 로드 (사용자가 선택할 때만!)
  if (!file._loaded && file._loader) {
    try {
      isLoadingFile.value = true
      console.log(`"${file.name}" 파일 로드 중...`)
      const module = await file._loader()
      const data = module.default
      
      // 파일 데이터 업데이트
      file.subject = data.subject
      file.topics = data.topics
      file.topicCount = data.topics.length
      file._loaded = true
      
      console.log(`"${file.name}" 파일 로드 완료! 토픽 ${file.topicCount}개`)
    } catch (error) {
      console.error(`"${file.name}" 파일 로드 실패:`, error)
      alert(`파일 로드에 실패했습니다: ${file.name}`)
      return
    } finally {
      isLoadingFile.value = false
    }
  }
  
  selectedFile.value = file
  currentTopicIndex.value = 0
  displayMode.value = 'topicList'
}

const selectTopic = (index: number) => {
  currentTopicIndex.value = index
  displayMode.value = 'topic'
}

const selectSearchResult = (index: number) => {
  currentTopicIndex.value = index
  displayMode.value = 'topic'
}

const searchInCurrentFile = (keyword: string) => {
  if (!selectedFile.value || !keyword) {
    searchResults.value = []
    return
  }
  
  const lowerKeyword = keyword.toLowerCase()
  const results: Array<{ index: number; topic: Topic }> = []
  
  selectedFile.value.topics.forEach((topic, index) => {
    // 토픽명, 정의, 두음, 상세설명에서 검색
    const searchText = [
      topic.topic || '',
      topic.define || '',
      topic.head || '',
      topic.remark || ''
    ].join(' ').toLowerCase()
    
    if (searchText.includes(lowerKeyword)) {
      results.push({ index, topic })
    }
  })
  
  searchResults.value = results
  lastSearchKeyword.value = keyword
  displayMode.value = 'searchResult'
}

const handleKeyDown = (event: KeyboardEvent) => {
  // 한글 조합 중이면 엔터 무시
  if (isComposing.value) {
    event.preventDefault()
    return
  }
  
  // 엔터키 처리
  event.preventDefault()
  handleInput()
}

const handleInput = () => {
  const input = inputValue.value.trim()
  
  if (input === 'q' || input === ':q') {
    // 과목 메뉴로 돌아가기
    selectedFile.value = null
    displayMode.value = 'topicList'
    searchResults.value = []
    lastSearchKeyword.value = ''
    inputValue.value = ''
    return
  }
  
  if (input.startsWith('!')) {
    // 검색 기능
    const keyword = input.slice(1).trim()
    if (keyword && selectedFile.value) {
      searchInCurrentFile(keyword)
    }
    inputValue.value = ''
    return
  }
  
  if (!selectedFile.value) {
    // 숫자 입력으로 파일 선택
    const fileIndex = parseInt(input) - 1
    if (fileIndex >= 0 && fileIndex < jsonFiles.value.length) {
      selectFile(jsonFiles.value[fileIndex])
    }
    inputValue.value = ''
    return
  }
  
  // 검색 결과에서 토픽 번호 입력
  if (displayMode.value === 'searchResult') {
    if (input === '') {
      // 엔터만 치면 첫 번째 결과로 이동
      if (searchResults.value.length > 0) {
        selectSearchResult(searchResults.value[0].index)
      }
    } else {
      // 실제 토픽 번호로 검색 (1-based index)
      const topicNumber = parseInt(input)
      if (!isNaN(topicNumber) && selectedFile.value) {
        const topicIndex = topicNumber - 1
        // 검색 결과에 해당 토픽이 있는지 확인
        const found = searchResults.value.find(r => r.index === topicIndex)
        if (found) {
          selectSearchResult(topicIndex)
        } else {
          // 검색 결과에 없어도 전체 토픽 목록에 있으면 이동
          if (topicIndex >= 0 && topicIndex < selectedFile.value.topics.length) {
            selectTopic(topicIndex)
          }
        }
      }
    }
    inputValue.value = ''
    return
  }
  
  // 토픽 리스트에서 숫자 입력 또는 엔터
  if (displayMode.value === 'topicList') {
    if (input === '') {
      // 엔터만 치면 1번부터 시작
      selectTopic(0)
    } else {
      const topicIndex = parseInt(input) - 1
      if (topicIndex >= 0 && topicIndex < selectedFile.value.topics.length) {
        selectTopic(topicIndex)
      }
    }
    inputValue.value = ''
    return
  }
  
  // 토픽 네비게이션
  if (displayMode.value === 'topic') {
    displayMode.value = 'detail'
  } else {
    // 다음 토픽으로 이동
    currentTopicIndex.value = (currentTopicIndex.value + 1) % selectedFile.value.topics.length
    displayMode.value = 'topic'
  }
  
  inputValue.value = ''
}

const getPlaceholder = () => {
  if (!selectedFile.value) {
    return '과목 번호 입력 / :q = 과목 메뉴'
  }
  if (displayMode.value === 'searchResult') {
    return '토픽 번호 입력 (엔터 = 첫 번째 결과) / !검색어 / :q = 과목 메뉴'
  }
  if (displayMode.value === 'topicList') {
    return '토픽 번호 입력 (엔터 = 1번부터) / !검색어 / :q = 과목 메뉴'
  }
  if (displayMode.value === 'topic') {
    return '엔터 = 상세보기 / !검색어'
  }
  return '엔터 = 다음 토픽 / !검색어'
}

const resetProgress = () => {
  currentTopicIndex.value = 0
  displayMode.value = 'topic'
}

const exportProgress = () => {
  // 진행도 내보내기 기능 (추후 구현)
  console.log('진행도 내보내기')
}

const formatText = (text: string): string => {
  if (!text) return ''
  
  // HTML 특수문자 이스케이프 (XSS 방지)
  let formatted = text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;')
  
  // <br> 태그는 허용 (줄바꿈)
  formatted = formatted
    .replace(/&lt;br&gt;/gi, '<br>')
    .replace(/&lt;br\s*\/&gt;/gi, '<br>')
  
  // \n, \r\n을 <br>로 변환
  formatted = formatted
    .replace(/\r\n/g, '<br>')
    .replace(/\n/g, '<br>')
    .replace(/\r/g, '<br>')
  
  // 연속된 공백을 &nbsp;로 변환 (들여쓰기 유지)
  formatted = formatted.replace(/ {2,}/g, (match) => {
    return '&nbsp;'.repeat(match.length)
  })
  
  return formatted
}

onMounted(() => {
  loadJsonFiles()
})
</script>

<style scoped>
.study-console {
  width: 100%;
  max-width: 1400px;
  min-height: 100vh;
  background: linear-gradient(135deg, #1a1a2e 0%, #16213e 50%, #0f3460 100%);
  color: #e8f4f8;
  font-family: 'Consolas', 'Monaco', 'Courier New', monospace;
  display: flex;
  flex-direction: column;
}

.top-nav {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 1rem 3rem;
  background: rgba(0, 0, 0, 0.3);
  border-bottom: 1px solid #4a90e2;
}

.app-title {
  color: #4a90e2;
  font-size: 1.5rem;
  margin: 0;
  font-weight: 600;
}

.nav-buttons {
  display: flex;
  gap: 0.5rem;
}

.nav-btn {
  background: #4a90e2;
  color: white;
  border: none;
  padding: 0.5rem 1rem;
  border-radius: 4px;
  cursor: pointer;
  font-size: 0.9rem;
  transition: all 0.3s ease;
}

.nav-btn:hover {
  background: #357abd;
  transform: translateY(-1px);
}

.main-content {
  display: flex;
  flex: 1;
  gap: 2rem;
  padding: 1rem 3rem;
  max-width: none;
  width: 100%;
}

.console-panel {
  flex: 3;
  background: rgba(0, 0, 0, 0.2);
  border-radius: 8px;
  padding: 2rem;
  border: 1px solid #4a90e2;
  min-width: 0;
}

.deck-info-panel {
  flex: 1;
  background: rgba(0, 0, 0, 0.2);
  border-radius: 8px;
  padding: 2rem;
  border: 1px solid #4a90e2;
  min-width: 300px;
}

.panel-title {
  color: #4a90e2;
  font-size: 1.2rem;
  margin: 0 0 1rem 0;
  border-bottom: 1px solid #4a90e2;
  padding-bottom: 0.5rem;
}

.subject-selection h3 {
  color: #7dd3fc;
  margin-bottom: 1rem;
}

.file-list {
  margin: 1rem 0;
}

.file-item {
  padding: 0.5rem;
  margin: 0.25rem 0;
  background: rgba(74, 144, 226, 0.1);
  border-radius: 4px;
  cursor: pointer;
  transition: all 0.3s ease;
  border-left: 3px solid #4a90e2;
}

.file-item:hover {
  background: rgba(74, 144, 226, 0.2);
  transform: translateX(5px);
}

.welcome-message {
  margin: 1rem 0;
  color: #a0aec0;
  line-height: 1.6;
}

.instructions {
  margin-top: 1rem;
  color: #7dd3fc;
  font-size: 0.9rem;
}

.converter-button-container {
  margin-top: 2rem;
  padding-top: 2rem;
  border-top: 1px solid rgba(74, 144, 226, 0.3);
  text-align: center;
}

.converter-btn {
  background: linear-gradient(135deg, #10b981 0%, #059669 100%);
  color: white;
  border: none;
  padding: 1rem 2rem;
  border-radius: 8px;
  cursor: pointer;
  font-size: 1.1rem;
  font-weight: bold;
  transition: all 0.3s ease;
  box-shadow: 0 4px 6px rgba(16, 185, 129, 0.3);
}

.converter-btn:hover {
  background: linear-gradient(135deg, #059669 0%, #047857 100%);
  transform: translateY(-2px);
  box-shadow: 0 6px 8px rgba(16, 185, 129, 0.4);
}

.converter-btn:active {
  transform: translateY(0);
}

.converter-view {
  min-height: 400px;
}

.converter-header {
  margin-bottom: 1.5rem;
}

.back-btn {
  background: rgba(74, 144, 226, 0.2);
  color: #4a90e2;
  border: 1px solid #4a90e2;
  padding: 0.5rem 1rem;
  border-radius: 6px;
  cursor: pointer;
  font-size: 0.9rem;
  transition: all 0.3s ease;
}

.back-btn:hover {
  background: rgba(74, 144, 226, 0.3);
  transform: translateX(-3px);
}

.loading-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.8);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  z-index: 9999;
  color: #e8f4f8;
}

.loading-spinner {
  width: 50px;
  height: 50px;
  border: 5px solid rgba(74, 144, 226, 0.3);
  border-top-color: #4a90e2;
  border-radius: 50%;
  animation: spin 1s linear infinite;
  margin-bottom: 1rem;
}

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}

.loading-overlay p {
  font-size: 1.2rem;
  color: #7dd3fc;
}

.topic-list-view,
.search-result-view {
  min-height: 400px;
}

.no-results {
  text-align: center;
  padding: 3rem;
  color: #a0aec0;
  font-size: 1.1rem;
}

.topic-list {
  margin: 1rem 0;
  max-height: 60vh;
  overflow-y: auto;
}

.topic-list-item {
  padding: 0.75rem;
  margin: 0.5rem 0;
  background: rgba(74, 144, 226, 0.1);
  border-radius: 4px;
  cursor: pointer;
  transition: all 0.3s ease;
  border-left: 3px solid #4a90e2;
  display: flex;
  align-items: center;
  gap: 1rem;
}

.topic-list-item:hover {
  background: rgba(74, 144, 226, 0.2);
  transform: translateX(5px);
}

.topic-number {
  color: #fbbf24;
  font-weight: bold;
  min-width: 50px;
}

.topic-name {
  color: #e8f4f8;
  flex: 1;
}

.topic-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 1rem;
  padding-bottom: 0.5rem;
  border-bottom: 1px solid #4a90e2;
}

.topic-header h3 {
  color: #7dd3fc;
  margin: 0;
}

.progress-info {
  color: #4a90e2;
  font-weight: bold;
}

.topic-content {
  min-height: 200px;
}

.topic-title {
  color: #fbbf24;
  font-size: 1.3rem;
  margin-bottom: 1rem;
  padding: 1rem;
  background: rgba(251, 191, 36, 0.1);
  border-radius: 6px;
  border-left: 4px solid #fbbf24;
}

.detail-content {
  margin-top: 1rem;
}

.detail-section {
  margin-bottom: 1rem;
  padding: 0.75rem;
  background: rgba(0, 0, 0, 0.3);
  border-radius: 6px;
  border-left: 3px solid #10b981;
}

.detail-section h5 {
  color: #10b981;
  margin: 0 0 0.5rem 0;
  font-size: 0.9rem;
}

.detail-section p {
  margin: 0;
  line-height: 1.8;
  color: #e8f4f8;
  white-space: pre-wrap; /* 공백과 줄바꿈 유지 */
  word-wrap: break-word; /* 긴 단어 줄바꿈 */
}

.image-section {
  margin-top: 1rem;
}

.topic-image {
  max-width: 300px;
  max-height: 200px;
  border-radius: 6px;
  cursor: pointer;
  transition: all 0.3s ease;
  border: 2px solid #4a90e2;
}

.topic-image:hover {
  transform: scale(1.05);
  border-color: #7dd3fc;
}

.info-content {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

.info-item {
  display: flex;
  justify-content: space-between;
  padding: 0.5rem;
  background: rgba(0, 0, 0, 0.2);
  border-radius: 4px;
}

.info-label {
  color: #a0aec0;
  font-size: 0.9rem;
}

.info-value {
  color: #4a90e2;
  font-weight: bold;
}

.input-section {
  padding: 1rem 3rem;
  background: rgba(0, 0, 0, 0.3);
  border-top: 1px solid #4a90e2;
}

.input-container {
  display: flex;
  gap: 0.5rem;
  margin-bottom: 0.5rem;
}

.command-input {
  flex: 1;
  background: rgba(0, 0, 0, 0.5);
  border: 1px solid #4a90e2;
  color: #e8f4f8;
  padding: 0.75rem;
  border-radius: 4px;
  font-family: inherit;
  font-size: 1rem;
}

.command-input:focus {
  outline: none;
  border-color: #7dd3fc;
  box-shadow: 0 0 0 2px rgba(125, 211, 252, 0.2);
}

.execute-btn {
  background: #10b981;
  color: white;
  border: none;
  padding: 0.75rem 1.5rem;
  border-radius: 4px;
  cursor: pointer;
  font-weight: bold;
  transition: all 0.3s ease;
}

.execute-btn:hover {
  background: #059669;
  transform: translateY(-1px);
}

.tip {
  color: #a0aec0;
  font-size: 0.85rem;
  text-align: center;
}

.image-modal {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.8);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
}

.modal-content {
  position: relative;
  max-width: 90vw;
  max-height: 90vh;
}

.modal-image {
  max-width: 100%;
  max-height: 100%;
  border-radius: 8px;
}

.close-btn {
  position: absolute;
  top: -10px;
  right: -10px;
  background: #ef4444;
  color: white;
  border: none;
  width: 30px;
  height: 30px;
  border-radius: 50%;
  cursor: pointer;
  font-size: 1.2rem;
  display: flex;
  align-items: center;
  justify-content: center;
}

.close-btn:hover {
  background: #dc2626;
}

/* 모바일 반응형 스타일 */
@media (max-width: 768px) {
  .top-nav {
    flex-direction: column;
    gap: 0.5rem;
    padding: 1rem;
  }

  .app-title {
    font-size: 1.2rem;
  }

  .nav-buttons {
    flex-wrap: wrap;
    justify-content: center;
  }

  .nav-btn {
    padding: 0.4rem 0.8rem;
    font-size: 0.8rem;
  }

  .converter-btn {
    padding: 0.75rem 1.5rem;
    font-size: 1rem;
  }

  .back-btn {
    width: 100%;
    padding: 0.75rem;
  }

  .main-content {
    flex-direction: column;
    padding: 1rem;
    gap: 1rem;
  }

  .console-panel {
    flex: 1;
    padding: 1rem;
    width: 100%;
  }

  .deck-info-panel {
    flex: 1;
    padding: 1rem;
    min-width: unset;
    width: 100%;
  }

  .panel-title {
    font-size: 1rem;
  }

  .topic-title {
    font-size: 1.1rem;
    padding: 0.75rem;
  }

  .topic-image {
    max-width: 100%;
    max-height: 250px;
  }

  .input-section {
    padding: 1rem;
  }

  .command-input {
    font-size: 0.9rem;
    padding: 0.6rem;
  }

  .execute-btn {
    padding: 0.6rem 1rem;
    font-size: 0.9rem;
  }

  .tip {
    font-size: 0.75rem;
  }

  .info-item {
    flex-direction: column;
    gap: 0.25rem;
    align-items: flex-start;
  }

  .file-item {
    font-size: 0.9rem;
    padding: 0.75rem 0.5rem;
  }

  .topic-list-item {
    font-size: 0.9rem;
    padding: 0.6rem 0.5rem;
    gap: 0.5rem;
  }

  .topic-number {
    min-width: 40px;
    font-size: 0.85rem;
  }

  .detail-section {
    padding: 0.5rem;
  }

  .detail-section h5 {
    font-size: 0.85rem;
  }

  .detail-section p {
    font-size: 0.9rem;
  }

  .modal-content {
    max-width: 95vw;
    max-height: 95vh;
    padding: 0.5rem;
  }
}

/* 작은 모바일 (아이폰 SE 등) */
@media (max-width: 480px) {
  .app-title {
    font-size: 1rem;
  }

  .console-panel,
  .deck-info-panel {
    padding: 0.75rem;
  }

  .topic-title {
    font-size: 1rem;
  }

  .command-input {
    font-size: 0.85rem;
  }

  .tip {
    font-size: 0.7rem;
    line-height: 1.4;
  }
}

/* 태블릿 */
@media (min-width: 769px) and (max-width: 1024px) {
  .main-content {
    padding: 1rem 2rem;
  }

  .console-panel {
    flex: 2;
  }

  .deck-info-panel {
    min-width: 250px;
  }
}

/* 터치 디바이스 최적화 */
@media (hover: none) and (pointer: coarse) {
  .file-item,
  .topic-list-item,
  .nav-btn,
  .execute-btn,
  .close-btn,
  .converter-btn,
  .back-btn {
    min-height: 44px; /* iOS 권장 최소 터치 영역 */
  }

  .deck-info-panel {
    min-width: 200px;
  }

  .command-input {
    min-height: 44px;
  }

  .file-item:active,
  .topic-list-item:active {
    background: rgba(74, 144, 226, 0.3);
  }

  .nav-btn:active,
  .execute-btn:active {
    transform: scale(0.95);
  }

  .topic-image:active {
    transform: scale(0.98);
  }
}

/* 가로 모드 모바일 */
@media (max-width: 768px) and (orientation: landscape) {
  .main-content {
    flex-direction: row;
    gap: 1rem;
  }

  .console-panel {
    flex: 2;
  }

  .deck-info-panel {
    flex: 1;
    min-width: 200px;
  }
}
</style>
