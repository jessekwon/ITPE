/**
 * HTML 테이블을 JSON으로 변환하는 함수
 */

export interface TopicData {
  index: number;
  topic: string;
  define: string;
  head: string;
  remark: string | null;
  image: string[];
}

export interface SubjectData {
  subject: string;
  topics: TopicData[];
}

/**
 * HTML 내용을 텍스트로 변환하면서 줄바꿈 정보를 유지
 * @param element HTML 엘리먼트
 * @returns 줄바꿈이 유지된 텍스트
 */
function extractTextWithLineBreaks(element: HTMLElement | null): string {
  if (!element) return '';
  
  // innerHTML을 가져와서 처리
  let html = element.innerHTML;
  
  // <br> 태그를 줄바꿈 문자로 변환
  html = html.replace(/<br\s*\/?>/gi, '\n');
  
  // <p>, <div> 등의 블록 요소 뒤에 줄바꿈 추가
  html = html.replace(/<\/p>/gi, '\n');
  html = html.replace(/<\/div>/gi, '\n');
  html = html.replace(/<p[^>]*>/gi, '');
  html = html.replace(/<div[^>]*>/gi, '');
  
  // 나머지 HTML 태그 제거 (이미지 태그 제외)
  const tempDiv = document.createElement('div');
  tempDiv.innerHTML = html;
  
  // textContent로 태그 제거하고 텍스트만 추출
  let text = tempDiv.textContent || '';
  
  // 연속된 줄바꿈을 최대 2개로 제한
  text = text.replace(/\n{3,}/g, '\n\n');
  
  // 앞뒤 공백 제거
  text = text.trim();
  
  return text;
}

/**
 * HTML 테이블을 파싱하여 JSON 구조로 변환
 * @param htmlContent HTML 파일 내용
 * @returns SubjectData 객체
 */
export function parseHtmlTableToJson(htmlContent: string): SubjectData {
  // HTML 파싱을 위한 임시 DOM 생성
  const parser = new DOMParser();
  const doc = parser.parseFromString(htmlContent, 'text/html');
  
  // 테이블 찾기 (첫 번째 테이블 사용)
  const table = doc.querySelector('table');
  if (!table) {
    throw new Error('테이블을 찾을 수 없습니다.');
  }
  
  // 모든 행(tr) 가져오기 (헤더 제외)
  const rows = Array.from(table.querySelectorAll('tr')).slice(1); // 첫 번째 행(헤더) 제외
  
  const topics: TopicData[] = [];
  let subject = '';
  
  rows.forEach((row, rowIndex) => {
    const cells = Array.from(row.querySelectorAll('td'));
    
    if (cells.length >= 5) {
      // 과목명은 첫 번째 행에서만 추출
      if (rowIndex === 0) {
        subject = cells[0]?.textContent?.trim() || '';
      }
      
      // cells[1]이 숫자인지 확인하여 형식 구분
      const cell1Text = cells[1]?.textContent?.trim() || '';
      const cell1IsNumber = !isNaN(parseInt(cell1Text)) && cell1Text !== '';
      
      let index: number;
      let topic: string;
      let define: string;
      let head: string;
      let remarkText: string;
      
      if (cell1IsNumber) {
        // 형식 1: [과목, index, 토픽, 정의, 두음, 상세]
        index = parseInt(cell1Text);
        topic = cells[2]?.textContent?.trim() || '';
        define = extractTextWithLineBreaks(cells[3] as HTMLElement);
        head = extractTextWithLineBreaks(cells[4] as HTMLElement);
        remarkText = cells.length >= 6 ? extractTextWithLineBreaks(cells[5] as HTMLElement) : '';
      } else {
        // 형식 2: [과목, 토픽, 정의, 두음, 상세] - index 자동 생성
        index = topics.length + 1;
        topic = cell1Text;
        define = extractTextWithLineBreaks(cells[2] as HTMLElement);
        head = extractTextWithLineBreaks(cells[3] as HTMLElement);
        remarkText = cells.length >= 5 ? extractTextWithLineBreaks(cells[4] as HTMLElement) : '';
      }
      
      const remark = remarkText || null;
      
      // 이미지 추출 (전체 행에서 img 태그 찾기)
      const images: string[] = [];
      const imgTags = row.querySelectorAll('img');
      imgTags.forEach(img => {
        const src = img.getAttribute('src');
        if (src) {
          images.push(src.replace('resources/', 'static/images/'));
        }
      });
      
      // 토픽이 있는 경우만 추가
      if (topic) {
        topics.push({
          index,
          topic,
          define,
          head,
          remark: remark || null,
          image: images
        });
      }
    }
  });
  
  return {
    subject,
    topics
  };
}

/**
 * HTML 파일을 읽어서 JSON으로 변환
 * @param file HTML 파일 객체
 * @returns Promise<SubjectData>
 */
export async function convertHtmlFileToJson(file: File): Promise<SubjectData> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    
    reader.onload = (e) => {
      try {
        const htmlContent = e.target?.result as string;
        const result = parseHtmlTableToJson(htmlContent);
        resolve(result);
      } catch (error) {
        reject(error);
      }
    };
    
    reader.onerror = () => {
      reject(new Error('파일 읽기 실패'));
    };
    
    reader.readAsText(file, 'utf-8');
  });
}

/**
 * JSON 데이터를 파일로 다운로드
 * @param data SubjectData 객체
 * @param filename 파일명 (기본값: 'subject_data.json')
 */
export function downloadJsonFile(data: SubjectData, filename: string = 'subject_data.json'): void {
  const jsonString = JSON.stringify(data, null, 2);
  const blob = new Blob([jsonString], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
