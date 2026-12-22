const portfolioProjects = projects.filter(project => project.portfolioType === 'project');
const escapeHTML = (value) => String(value).replace(/[&<>"']/g, (c) => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[c]));
const linkTo = (project) => `project.html?id=${encodeURIComponent(project.id)}`;

function projectArt(project) {
  const artwork = {
    career: `<div class="mini-cap">V7 업무 연관성 판정 기준</div><div class="career-art"><div class="node">업무 영역<strong>35%</strong></div><div class="node">행동<strong>30%</strong></div><div class="node">결과<strong>25%</strong></div><div class="node">목적<strong>10%</strong></div><div class="node center-node">연관 업무 그룹</div></div>`,
    safety: `<div class="mini-cap">조건별 LiDAR 측정점 수</div><div class="safety-art"><div><span>사각뿔 교통콘</span><strong>+8.5%</strong><div class="condition-line"><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i class="low"></i><i class="low"></i><i class="low"></i><i class="low"></i><i class="low"></i></div></div><div><span>8각 드럼</span><strong>+15.7%</strong><div class="condition-line"><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i class="low"></i><i class="low"></i><i class="low"></i><i class="low"></i><i class="low"></i></div></div><small>각 형상 15개 비교 조건 중 5개 평균 저하</small></div>`,
    investment: `<img class="project-screenshot" src="assets/investment-play.png" alt="투자 나침반 매매 화면. 주가 차트, 가상 기업 6곳, 매수·매도 및 손익 정보가 표시됩니다."><div class="mini-note">투자 나침반 실제 구현 화면</div>`,
    process: `<div class="mini-cap">AI를 활용한 분석 업무</div><div class="steps-art"><span>사전 설계</span><b>→</b><span>분석·검증</span><b>→</b><span>결정·평가</span></div><div class="mini-note">효과 확인 ↺ 다음 의사결정</div>`,
    statistics: `<div class="mini-cap">평균 · 분산이 같은 두 가상 매장</div><div class="steps-art"><span>같은 평균</span><b>＋</b><span>같은 분산</span><b>→</b><span>다른 분포</span></div><div class="mini-note">평균 10분 · 분산 25분²</div>`,
    bars: `<div class="mini-cap">행사 없는 주 대비 판매량 차이</div><div class="mini-bars"><div><span>시음</span><i style="--w:19.4%"></i><b>+99</b></div><div><span>엔드캡</span><i style="--w:61.2%"></i><b>+312</b></div><div><span>둘 다</span><i style="--w:100%"></i><b>+510</b></div></div>`,
    regression: `<div class="mini-cap">평균 차이와 개인 기여도</div><div class="steps-art"><span>단순 비교</span><b>→</b><span>변수 검토</span><b>→</b><span>회귀 모델</span></div><div class="mini-note">75개 홈 경기일 · 1980</div>`,
    shelter: `<div class="mini-cap">긴급 쉼터의 자원 배분</div><div class="steps-art"><span>체류기간</span><b>→</b><span>숙박일수</span><b>→</b><span>지원 전략</span></div>`,
    ranking: `<div class="mini-cap">평가 기준</div><div class="steps-art"><span>평균 점수</span><b>＋</b><span>평균 등수</span><b>→</b><span>우승자</span></div>`,
    bus: `<div class="mini-cap">출발 시간 안내</div><div class="steps-art"><span>버스 도착</span><b>＋</b><span>도보 시간</span><b>→</b><span>출발 안내</span></div>`,
    calendar: `<div class="mini-cap">일정 조회 연동</div><div class="steps-art"><span>Slack</span><b>↔</b><span>캘린더</span><b>→</b><span>일정 조회</span></div>`,
    'job-map': `<div class="mini-cap">직무 탐색 흐름</div><div class="steps-art"><span>관심 업무</span><b>→</b><span>직무 선택</span><b>→</b><span>공고·준비</span></div><div class="mini-note">34개 직무 · 8개 업무 영역</div>`,
    'api-guide': `<div class="mini-cap">외부 서비스 연동 과정</div><div class="steps-art"><span>권한 판단</span><b>→</b><span>연결·구현</span><b>→</b><span>검증·복구</span></div>`,
    department: `<div class="mini-cap">학과와 학생의 소통</div><div class="steps-art"><span>공지·알림</span><b>→</b><span>확인·회신</span><b>→</b><span>질문·답변</span></div>`,
    replay: `<div class="mini-cap">거래 엔진 연결 실험</div><div class="steps-art"><span>합성 가격</span><b>→</b><span>거래 엔진</span><b>→</b><span>자산 검증</span></div><div class="mini-note">가상 기업 5종목</div>`,
    stock: `<div class="mini-cap">주가 변동의 원인 검토</div><div class="steps-art"><span>시장</span><b>＋</b><span>업종</span><b>＋</b><span>기업</span></div><div class="mini-note">확인된 사실 · 해석 · 다음 행동</div>`
  };
  return `<div class="project-art art-${escapeHTML(project.artwork)}">${artwork[project.artwork] || ''}</div>`;
}

function tagMarkup(project) {
  return `<div class="tag-group">${project.tags.map(tag => `<span>${escapeHTML(tag)}</span>`).join('')}</div>`;
}

function cardMarkup(project) {
  const wide = project.artwork === 'investment' ? ' project-wide' : '';
  const kind = escapeHTML(project.artwork);
  const preview = project.screenshots?.[0];
  const visual = preview ? `<div class="project-art art-preview"><img class="project-screenshot" src="${escapeHTML(preview[0])}" alt="${escapeHTML(preview[1])}"></div>` : projectArt(project);
  return `<article class="project-card project-${kind}${wide}">
    <div class="project-info">
      <h3><a href="${linkTo(project)}">${escapeHTML(project.title)}</a></h3>
      <p class="card-subtitle">${escapeHTML(project.subtitle)}</p>
      <p class="card-summary">${escapeHTML(project.summary)}</p>
      <div class="card-outcome"><span class="status ${project.status === '수상' ? 'award' : ''}">${escapeHTML(project.status)}</span><span>${escapeHTML(project.outcome)}</span></div>
      <div class="project-meta"><span>${escapeHTML(project.organization)}</span><span>${escapeHTML(project.period)}</span></div>
      <div class="card-links"><a class="card-detail-link" href="${linkTo(project)}">자세히 보기</a>${project.demo ? `<a class="card-demo-link" href="${escapeHTML(project.demo)}" target="_blank" rel="noopener">${escapeHTML(project.demoLabel || '체험 사이트 열기')}</a>` : ''}</div>
    </div>
    <a class="project-media${preview ? ' has-preview' : ''}" href="${linkTo(project)}" aria-label="${escapeHTML(project.title)} 상세 보기">${visual}</a>
  </article>`;
}

function compactCardMarkup(project) {
  return `<a class="compact-card" href="${linkTo(project)}">
    <div class="compact-content">
      <h3>${escapeHTML(project.title)}</h3>
      <p>${escapeHTML(project.summary)}</p>
      <div class="compact-meta"><span class="status">${escapeHTML(project.status)}</span><span>${escapeHTML(project.period)}</span></div>
      <span class="compact-more">자세히 보기</span>
    </div>
  </a>`;
}

function setupHome() {
  const collection = document.getElementById('project-collection');
  const filters = [...document.querySelectorAll('.filter')];
  const search = document.getElementById('project-search');
  let active = 'all';
  function render() {
    const query = search.value.trim().toLocaleLowerCase();
    const results = portfolioProjects.filter(p => (active === 'all' || p.category === active) && [p.title,p.subtitle,p.summary,p.organization,p.role,p.outcome,...p.tags].join(' ').toLocaleLowerCase().includes(query));
    const featured = results.filter(p => p.featured);
    const other = results.filter(p => !p.featured);
    collection.innerHTML = results.length ? [
      featured.length ? `<section class="project-group" aria-label="주요 프로젝트"><h3 class="group-heading">Featured Projects</h3><div class="featured-grid">${featured.map(cardMarkup).join('')}</div></section>` : '',
      other.length ? `<section class="project-group" aria-label="개인 작업과 실험"><h3 class="group-heading">Personal Projects</h3><div class="compact-grid">${other.map(compactCardMarkup).join('')}</div></section>` : ''
    ].join('') : '<p class="empty-state">일치하는 프로젝트가 없습니다.</p>';
    document.getElementById('results-label').textContent = `${results.length}개 프로젝트`;
  }
  filters.forEach(button => button.addEventListener('click', () => {
    active = button.dataset.filter;
    for (const item of filters) {
      const selected = item === button;
      item.classList.toggle('is-active', selected);
      item.setAttribute('aria-pressed', selected);
    }
    render();
  }));
  search.addEventListener('input', render);
  render();
}

function screenshotMarkup(project) {
  if (!project.screenshots?.length) return '';
  const images = project.screenshots.map(([src, caption]) => `<figure><a href="${escapeHTML(src)}" target="_blank" rel="noopener"><img src="${escapeHTML(src)}" alt="${escapeHTML(caption)}"></a><figcaption>${escapeHTML(caption)}</figcaption></figure>`).join('');
  return `<section class="service-screenshots"><h2>실제 서비스 화면</h2><div class="screenshot-grid">${images}</div></section>`;
}

function setupDetail() {
  const target = document.getElementById('project-detail');
  const index = portfolioProjects.findIndex(p => p.id === new URLSearchParams(location.search).get('id'));
  if (index < 0) { target.innerHTML = '<div class="not-found"><h1>프로젝트를 찾을 수 없습니다.</h1><a class="button primary" href="index.html#work">프로젝트 목록</a></div>'; return; }
  const p = portfolioProjects[index];
  document.title = `${p.title} · Joohwan Park`;
  const next = portfolioProjects[(index + 1) % portfolioProjects.length];
  const metricMarkup = p.metrics?.length ? `<div class="detail-metrics">${p.metrics.map(([value,label]) => `<div><strong>${escapeHTML(value)}</strong><span>${escapeHTML(label)}</span></div>`).join('')}</div>` : '';
  target.innerHTML = `<a class="back-link" href="index.html#work">← 프로젝트 목록</a><div class="detail-title"><div><p class="eyebrow">${escapeHTML(p.category)} <span class="divider">/</span> ${escapeHTML(p.organization)}</p><h1>${escapeHTML(p.title)}</h1><p class="detail-subtitle">${escapeHTML(p.subtitle)}</p><p class="detail-summary">${escapeHTML(p.summary)}</p>${tagMarkup(p)}${p.demo ? `<a class="demo-link" href="${escapeHTML(p.demo)}" target="_blank" rel="noopener">${escapeHTML(p.demoLabel || '체험 사이트 열기')} <span aria-hidden="true">↗</span></a>` : ''}</div><div class="detail-meta"><div><small>수행 기간</small><strong>${escapeHTML(p.period)}</strong></div><div><small>역할</small><strong>${escapeHTML(p.role)}</strong></div><div><small>결과</small><strong>${escapeHTML(p.outcome)}</strong></div><div><span class="status ${p.status === '수상' ? 'award' : ''}">${escapeHTML(p.status)}</span></div></div></div>${screenshotMarkup(p)}<div class="detail-visual">${projectArt(p)}${metricMarkup}</div><div class="detail-content">${p.sections.map(([title,body]) => `<section class="detail-section"><h2>${escapeHTML(title)}</h2><p>${escapeHTML(body)}</p></section>`).join('')}</div><a class="next-project" href="${linkTo(next)}"><div><small>다음 프로젝트</small><strong>${escapeHTML(next.title)}</strong></div><span aria-hidden="true">↗</span></a>`;
}

if (document.getElementById('project-collection')) setupHome();
if (document.getElementById('project-detail')) setupDetail();
