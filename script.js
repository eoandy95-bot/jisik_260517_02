/* ===================================================
   운명의 선 추첨기 - 메인 스크립트
   기능: 입력 검증, 랜덤 추첨, 카운트다운, 결과 공개, 기록 저장
   =================================================== */

// ===== DOM 요소 참조 =====
const DOM = {
  // 입력 영역
  totalStudents: document.getElementById('total-students'),
  pickCount: document.getElementById('pick-count'),
  warningMessage: document.getElementById('warning-message'),
  btnStart: document.getElementById('btn-start'),
  btnResetAll: document.getElementById('btn-reset-all'),
  inputSection: document.getElementById('input-section'),

  // 추첨 장치 영역
  deviceSection: document.getElementById('device-section'),
  deviceInstruction: document.getElementById('device-instruction'),
  wiresContainer: document.getElementById('wires-container'),
  countdownDisplay: document.getElementById('countdown-display'),
  countdownNumber: document.getElementById('countdown-number'),

  // 결과 영역
  resultSection: document.getElementById('result-section'),
  resultCards: document.getElementById('result-cards'),
  btnRetry: document.getElementById('btn-retry'),

  // 기록 영역
  historyList: document.getElementById('history-list'),
  historyEmpty: document.getElementById('history-empty'),
  btnClearHistory: document.getElementById('btn-clear-history'),

  // 효과 요소
  flashOverlay: document.getElementById('flash-overlay'),
  confettiContainer: document.getElementById('confetti-container'),
};

// ===== 상태 관리 =====
const state = {
  totalStudents: 0,    // 학생 총수
  pickCount: 0,        // 추첨할 명수
  selectedNumbers: [], // 뽑힌 학생 번호 배열
  isRunning: false,    // 추첨 진행 중 여부
};

// ===== 로컬스토리지 키 =====
const HISTORY_KEY = 'lottery_history';

// ===================================================
// 1. 입력 검증 함수
// ===================================================

/**
 * 사용자 입력값을 검증하는 함수
 * @returns {boolean} 유효하면 true, 아니면 false
 */
function validateInputs() {
  const total = parseInt(DOM.totalStudents.value, 10);
  const pick = parseInt(DOM.pickCount.value, 10);

  // 학생 총수가 비어있거나 유효하지 않은 경우
  if (!total || total < 1) {
    showWarning('학생 총수를 1명 이상 입력해주세요! 😊');
    return false;
  }

  // 학생 총수가 너무 큰 경우
  if (total > 100) {
    showWarning('학생 총수는 최대 100명까지 가능합니다! 📏');
    return false;
  }

  // 추첨 명수가 비어있거나 유효하지 않은 경우
  if (!pick || pick < 1) {
    showWarning('추첨할 명수를 1명 이상 입력해주세요! 🎯');
    return false;
  }

  // 추첨 명수가 학생 총수보다 큰 경우
  if (pick > total) {
    showWarning(`추첨할 명수(${pick}명)가 학생 총수(${total}명)보다 많아요! 줄여주세요 😅`);
    return false;
  }

  // 모든 검증 통과
  hideWarning();
  state.totalStudents = total;
  state.pickCount = pick;
  return true;
}

/**
 * 경고 메시지를 표시하는 함수
 * @param {string} message - 표시할 메시지
 */
function showWarning(message) {
  DOM.warningMessage.textContent = message;
  DOM.warningMessage.classList.remove('hidden');
  // 흔들림 애니메이션 재실행을 위해 클래스를 제거했다가 다시 추가
  DOM.warningMessage.style.animation = 'none';
  // offsetHeight를 읽어서 리플로우를 강제 (애니메이션 재시작 트릭)
  void DOM.warningMessage.offsetHeight;
  DOM.warningMessage.style.animation = '';
}

/**
 * 경고 메시지를 숨기는 함수
 */
function hideWarning() {
  DOM.warningMessage.classList.add('hidden');
}

// ===================================================
// 2. 랜덤 추첨 함수 (중복 없이 공정하게)
// ===================================================

/**
 * 1부터 total까지의 숫자 중 count개를 중복 없이 랜덤으로 뽑는 함수
 * Fisher-Yates 셔플 알고리즘 기반
 * @param {number} total - 전체 학생 수
 * @param {number} count - 뽑을 인원 수
 * @returns {number[]} 뽑힌 번호 배열 (오름차순 정렬)
 */
function drawRandomNumbers(total, count) {
  // 1부터 total까지의 배열 생성
  const pool = [];
  for (let i = 1; i <= total; i++) {
    pool.push(i);
  }

  // Fisher-Yates 셔플로 앞에서 count개만 뽑기
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    // 두 위치의 값을 교환
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }

  // 앞에서 count개를 잘라서 오름차순 정렬
  return pool.slice(0, count).sort((a, b) => a - b);
}

// ===================================================
// 3. 추첨 시작 (선 선택 화면 표시)
// ===================================================

/**
 * 추첨을 시작하는 함수
 * 입력 검증 후, 추첨 장치 영역을 표시
 */
function startLottery() {
  if (state.isRunning) return; // 이미 진행 중이면 무시

  if (!validateInputs()) return;

  state.isRunning = true;

  // 결과 영역 숨기기
  DOM.resultSection.classList.add('hidden');
  DOM.resultCards.innerHTML = '';

  // 추첨 장치 영역 표시
  DOM.deviceSection.classList.remove('hidden');
  DOM.deviceInstruction.textContent = '운명의 선을 하나 골라주세요!';
  DOM.countdownDisplay.classList.add('hidden');

  // 선(와이어) 초기화 - 모두 보이게
  resetWires();

  // 부드럽게 스크롤 이동
  DOM.deviceSection.scrollIntoView({ behavior: 'smooth', block: 'center' });

  // 추첨 시작 버튼 비활성화
  DOM.btnStart.disabled = true;
  DOM.btnStart.style.opacity = '0.5';
}

/**
 * 선(와이어)들을 초기 상태로 되돌리는 함수
 */
function resetWires() {
  const wires = DOM.wiresContainer.querySelectorAll('.wire');
  wires.forEach(wire => {
    wire.classList.remove('selected', 'not-selected');
    wire.style.display = 'flex';
    wire.style.opacity = '1';
    wire.style.animation = '';
    wire.disabled = false;
    // 흔들림 애니메이션 재시작
    void wire.offsetHeight;
  });
  DOM.wiresContainer.style.display = 'flex';
}

// ===================================================
// 4. 선 선택 처리
// ===================================================

/**
 * 사용자가 선을 선택했을 때 실행되는 함수
 * @param {string} color - 선택한 선의 색상
 */
function onWireSelected(color) {
  const wires = DOM.wiresContainer.querySelectorAll('.wire');

  // 선택한 선은 빛나며, 나머지는 사라짐
  wires.forEach(wire => {
    if (wire.dataset.color === color) {
      wire.classList.add('selected');
    } else {
      wire.classList.add('not-selected');
    }
    wire.disabled = true;
  });

  // 안내 문구 변경
  DOM.deviceInstruction.textContent = '선택 완료! 카운트다운 시작...';
  DOM.deviceInstruction.style.animation = 'none';

  // 잠시 후 카운트다운 시작 (선 애니메이션이 끝난 뒤)
  setTimeout(() => {
    DOM.wiresContainer.style.display = 'none';
    startCountdown();
  }, 800);
}

// ===================================================
// 5. 카운트다운
// ===================================================

/**
 * 카운트다운을 시작하는 함수
 * 5초에서 1초까지 카운트다운 후 결과 공개
 */
function startCountdown() {
  DOM.countdownDisplay.classList.remove('hidden');
  DOM.deviceInstruction.textContent = '두근두근... 곧 공개됩니다!';

  let count = 5;
  DOM.countdownNumber.textContent = count;

  const countdownInterval = setInterval(() => {
    count--;

    if (count > 0) {
      DOM.countdownNumber.textContent = count;

      // 화면 흔들림 효과 (매 초마다)
      triggerScreenShake();

      // 숫자가 줄어들수록 더 빠른 펄스 (긴장감 증가)
      DOM.countdownNumber.style.animationDuration = `${0.3 + count * 0.15}s`;

    } else {
      // 카운트다운 종료
      clearInterval(countdownInterval);
      DOM.countdownNumber.textContent = '!';

      // 마지막 강한 흔들림
      triggerScreenShake();

      // 빛 터짐 효과 후 결과 공개
      setTimeout(() => {
        triggerFlashEffect();
      }, 300);

      setTimeout(() => {
        showResults();
      }, 1200);
    }
  }, 1000);
}

/**
 * 화면 흔들림 효과를 트리거하는 함수
 */
function triggerScreenShake() {
  document.body.classList.add('screen-shake');
  setTimeout(() => {
    document.body.classList.remove('screen-shake');
  }, 150);
}

/**
 * 빛 터짐 효과를 실행하는 함수
 * 화면이 잠깐 어두워졌다가 밝아지는 연출
 */
function triggerFlashEffect() {
  const overlay = DOM.flashOverlay;
  overlay.classList.remove('hidden');

  // 먼저 어두운 효과
  overlay.className = 'flash-dark';

  setTimeout(() => {
    // 그 다음 빛 터짐 효과
    overlay.className = 'flash-light';

    setTimeout(() => {
      overlay.className = 'hidden';
    }, 800);
  }, 600);
}

// ===================================================
// 6. 결과 공개
// ===================================================

/**
 * 추첨 결과를 공개하는 함수
 * 학생 번호를 1명씩 순차적으로 카드로 표시
 */
function showResults() {
  // 랜덤 추첨 실행
  state.selectedNumbers = drawRandomNumbers(state.totalStudents, state.pickCount);

  // 추첨 장치 숨기고 결과 영역 표시
  DOM.deviceSection.classList.add('hidden');
  DOM.resultSection.classList.remove('hidden');
  DOM.resultCards.innerHTML = '';

  // 컨페티(반짝이) 효과 실행
  launchConfetti();

  // 결과 카드를 1명씩 순차적으로 표시
  state.selectedNumbers.forEach((number, index) => {
    setTimeout(() => {
      createResultCard(number, index);
    }, index * 500); // 0.5초 간격으로 등장
  });

  // 모든 카드가 나온 후 기록 저장
  const totalDelay = state.selectedNumbers.length * 500 + 300;
  setTimeout(() => {
    saveHistory(state.selectedNumbers);
    state.isRunning = false;
    DOM.btnStart.disabled = false;
    DOM.btnStart.style.opacity = '1';
  }, totalDelay);

  // 결과 영역으로 스크롤
  DOM.resultSection.scrollIntoView({ behavior: 'smooth', block: 'center' });
}

/**
 * 결과 카드를 생성하여 화면에 추가하는 함수
 * @param {number} number - 학생 번호
 * @param {number} index - 카드 순서 (애니메이션 딜레이용)
 */
function createResultCard(number, index) {
  const card = document.createElement('div');
  card.classList.add('result-card');

  const content = document.createElement('div');
  content.classList.add('result-card-content');

  const numEl = document.createElement('span');
  numEl.classList.add('card-number');
  numEl.textContent = number;

  const labelEl = document.createElement('span');
  labelEl.classList.add('card-label');
  labelEl.textContent = `${number}번 학생`;

  content.appendChild(numEl);
  content.appendChild(labelEl);
  card.appendChild(content);

  DOM.resultCards.appendChild(card);
}

// ===================================================
// 7. 컨페티(반짝이) 효과
// ===================================================

/**
 * 화면에 컨페티(반짝이 조각) 효과를 생성하는 함수
 */
function launchConfetti() {
  const container = DOM.confettiContainer;
  container.innerHTML = '';

  // 색상 팔레트
  const colors = ['#ffd700', '#ff6b6b', '#c56cf0', '#7bed9f', '#3742fa', '#ff4757', '#ffc312'];
  // 모양 종류
  const shapes = ['circle', 'square'];

  // 반짝이 조각 50개 생성
  for (let i = 0; i < 50; i++) {
    const piece = document.createElement('div');
    piece.classList.add('confetti-piece');

    const color = colors[Math.floor(Math.random() * colors.length)];
    const shape = shapes[Math.floor(Math.random() * shapes.length)];
    const size = Math.random() * 8 + 6; // 6~14px
    const left = Math.random() * 100; // 0~100%
    const delay = Math.random() * 1.5; // 0~1.5초 딜레이
    const duration = Math.random() * 2 + 2; // 2~4초

    piece.style.width = `${size}px`;
    piece.style.height = `${size}px`;
    piece.style.background = color;
    piece.style.left = `${left}%`;
    piece.style.top = '-10px';
    piece.style.borderRadius = shape === 'circle' ? '50%' : '2px';
    piece.style.animationDelay = `${delay}s`;
    piece.style.animationDuration = `${duration}s`;

    container.appendChild(piece);
  }

  // 4초 후 컨페티 제거
  setTimeout(() => {
    container.innerHTML = '';
  }, 5000);
}

// ===================================================
// 8. 다시 추첨하기
// ===================================================

/**
 * 기존 입력값은 유지하고 결과만 초기화한 뒤
 * 다시 추첨 과정을 시작하는 함수
 */
function retryLottery() {
  state.selectedNumbers = [];
  state.isRunning = false;

  // 결과 영역 숨기기
  DOM.resultSection.classList.add('hidden');
  DOM.resultCards.innerHTML = '';

  // 입력 영역으로 스크롤
  DOM.inputSection.scrollIntoView({ behavior: 'smooth', block: 'center' });

  // 추첨 시작 버튼 활성화
  DOM.btnStart.disabled = false;
  DOM.btnStart.style.opacity = '1';
}

// ===================================================
// 9. 전체 초기화
// ===================================================

/**
 * 학생 총수, 추첨 인원, 결과를 모두 초기화하는 함수
 */
function resetAll() {
  // 상태 초기화
  state.totalStudents = 0;
  state.pickCount = 0;
  state.selectedNumbers = [];
  state.isRunning = false;

  // 입력 필드 초기화
  DOM.totalStudents.value = '';
  DOM.pickCount.value = '';

  // 경고 숨기기
  hideWarning();

  // 추첨 장치 및 결과 영역 숨기기
  DOM.deviceSection.classList.add('hidden');
  DOM.resultSection.classList.add('hidden');
  DOM.resultCards.innerHTML = '';

  // 버튼 활성화
  DOM.btnStart.disabled = false;
  DOM.btnStart.style.opacity = '1';

  // 입력 영역으로 스크롤
  DOM.inputSection.scrollIntoView({ behavior: 'smooth', block: 'center' });
}

// ===================================================
// 10. 기록 관리 (localStorage 사용)
// ===================================================

/**
 * 추첨 결과를 localStorage에 저장하는 함수
 * @param {number[]} numbers - 뽑힌 학생 번호 배열
 */
function saveHistory(numbers) {
  const history = loadHistory();

  // 새 기록 객체 생성
  const record = {
    id: Date.now(), // 고유 ID (타임스탬프)
    time: new Date().toLocaleString('ko-KR'), // 추첨 시각
    total: state.totalStudents, // 학생 총수
    pick: state.pickCount, // 추첨 명수
    numbers: [...numbers], // 뽑힌 번호 배열 (복사본)
  };

  // 최신 기록을 앞에 추가
  history.unshift(record);

  // 최대 20개까지만 유지 (너무 많아지지 않도록)
  if (history.length > 20) {
    history.length = 20;
  }

  // localStorage에 저장
  localStorage.setItem(HISTORY_KEY, JSON.stringify(history));

  // 화면에 기록 갱신
  renderHistory();
}

/**
 * localStorage에서 기록을 불러오는 함수
 * @returns {Array} 기록 배열
 */
function loadHistory() {
  try {
    const data = localStorage.getItem(HISTORY_KEY);
    return data ? JSON.parse(data) : [];
  } catch (e) {
    // JSON 파싱 실패 시 빈 배열 반환
    return [];
  }
}

/**
 * 기록 목록을 화면에 렌더링하는 함수
 */
function renderHistory() {
  const history = loadHistory();

  // 기록이 없으면 빈 메시지 표시
  if (history.length === 0) {
    DOM.historyList.innerHTML = '';
    DOM.historyEmpty.style.display = 'block';
    DOM.historyList.appendChild(DOM.historyEmpty);
    return;
  }

  DOM.historyList.innerHTML = '';

  // 각 기록을 아이템으로 표시
  history.forEach(record => {
    const item = document.createElement('div');
    item.classList.add('history-item');

    // 시간 표시
    const timeEl = document.createElement('div');
    timeEl.classList.add('history-time');
    timeEl.textContent = record.time;

    // 뽑힌 번호 표시
    const numbersEl = document.createElement('div');
    numbersEl.classList.add('history-numbers');
    numbersEl.textContent = `🎉 ${record.numbers.map(n => `${n}번`).join(', ')}`;

    // 추가 정보 (총 몇 명 중 몇 명)
    const infoEl = document.createElement('div');
    infoEl.classList.add('history-info');
    infoEl.textContent = `전체 ${record.total}명 중 ${record.pick}명 추첨`;

    item.appendChild(timeEl);
    item.appendChild(numbersEl);
    item.appendChild(infoEl);

    DOM.historyList.appendChild(item);
  });
}

/**
 * 모든 기록을 삭제하는 함수
 */
function clearHistory() {
  if (!confirm('추첨 기록을 모두 삭제할까요?')) return;

  localStorage.removeItem(HISTORY_KEY);
  renderHistory();
}

// ===================================================
// 11. 이벤트 바인딩
// ===================================================

/**
 * 모든 이벤트 리스너를 등록하는 함수
 */
function bindEvents() {
  // 추첨 시작 버튼
  DOM.btnStart.addEventListener('click', startLottery);

  // 전체 초기화 버튼
  DOM.btnResetAll.addEventListener('click', resetAll);

  // 다시 추첨하기 버튼
  DOM.btnRetry.addEventListener('click', retryLottery);

  // 기록 삭제 버튼
  DOM.btnClearHistory.addEventListener('click', clearHistory);

  // 선(와이어) 클릭 이벤트 (이벤트 위임 사용)
  DOM.wiresContainer.addEventListener('click', (e) => {
    // 클릭된 요소에서 가장 가까운 .wire 요소를 찾기
    const wire = e.target.closest('.wire');
    if (wire && !wire.disabled) {
      onWireSelected(wire.dataset.color);
    }
  });

  // Enter 키로 추첨 시작 (입력 필드에서)
  DOM.totalStudents.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') DOM.pickCount.focus();
  });

  DOM.pickCount.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') startLottery();
  });
}

// ===================================================
// 12. 초기화 (앱 시작)
// ===================================================

/**
 * 앱을 초기화하는 함수
 * 페이지 로드 시 실행
 */
function initApp() {
  bindEvents();     // 이벤트 등록
  renderHistory();  // 저장된 기록 표시
}

// DOM이 준비되면 앱 초기화
document.addEventListener('DOMContentLoaded', initApp);
