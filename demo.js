const controls = [...document.querySelectorAll('.case-controls button')];
const sheets = [...document.querySelectorAll('.case-sheet')];
const slots = ['current', 'next', 'last'];
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
let activeSheet = 0;
let animation;

controls.forEach((button, selected) => {
  button.addEventListener('click', () => {
    if (selected === activeSheet) return;
    animation?.cancel();
    const direction = selected > activeSheet ? 1 : -1;
    activeSheet = selected;
    sheets.forEach((sheet, index) => {
      const slot = (index - selected + sheets.length) % sheets.length;
      sheet.classList.remove(...slots);
      sheet.classList.add(slots[slot]);
      sheet.inert = slot !== 0;
      sheet.setAttribute('aria-hidden', slot !== 0);
      controls[index].setAttribute('aria-pressed', slot === 0);
    });
    if (!reduceMotion.matches) {
      animation = sheets[selected].animate([
        {transform: `translateX(${direction * 13}%) translateY(8%) rotateY(${direction * 28}deg) rotateZ(${direction * 7}deg)`, opacity: .5},
        {transform: 'translateX(0) translateY(-5%) rotateY(0) rotateZ(0)', opacity: 1, offset: .73},
        {transform: 'translateX(0) translateY(0) rotateY(0) rotateZ(0)', opacity: 1}
      ], {duration: 780, easing: 'cubic-bezier(.18,.74,.28,1)'});
    }
  });
});
const form = document.querySelector('#claim-form');
const claimPanels = [...form.querySelectorAll('.claim-step')];
const claimSteps = [...document.querySelectorAll('.claim-steps li')];
const nextClaim = form.querySelector('.claim-next');
const backClaim = form.querySelector('.claim-back');
const nextLabels = ['המשך לפרטי האירוע', 'המשך למסמכים ולרכב', 'המשך לייפוי כוח'];
let claimStep = 0;

function connectConditional(triggerId, detailId, showWhen) {
  const select = document.getElementById(triggerId);
  const detail = document.getElementById(detailId);
  const control = detail.querySelector('input, select');
  function update() {
    const show = select.value === showWhen;
    detail.hidden = !show;
    control.disabled = !show;
    if (!show) control.value = '';
  }
  select.addEventListener('change', update);
  update();
}

connectConditional('insurance-status', 'insurer-detail', 'insured');
connectConditional('repair-status', 'report-detail', 'yes');

form.querySelectorAll('[data-limit]').forEach(input => {
  input.addEventListener('change', () => {
    const limit = Number(input.dataset.limit);
    input.setCustomValidity(input.files.length > limit ? 'יש לבחור עד ' + limit + ' קבצים.' : '');
    if (!input.validity.valid) input.reportValidity();
  });
});

function showClaimStep(index, moveFocus = true) {
  claimStep = index;
  claimPanels.forEach((panel, i) => {
    const active = i === index;
    panel.hidden = !active;
    panel.disabled = !active;
  });
  claimSteps.forEach((step, i) => {
    step.classList.toggle('complete', i < index);
    if (i === index) step.setAttribute('aria-current', 'step');
    else step.removeAttribute('aria-current');
  });
  nextClaim.textContent = nextLabels[index];
  backClaim.hidden = index === 0;
  if (!moveFocus) return;
  const heading = claimPanels[index].querySelector('legend');
  heading.focus({preventScroll:true});
  document.querySelector('.claim-panel').scrollIntoView({
    block: 'start',
    behavior: reduceMotion.matches ? 'instant' : 'smooth'
  });
}

function advanceClaim() {
  for (const control of claimPanels[claimStep].querySelectorAll('input, select, textarea')) {
    if (!control.reportValidity()) return;
  }
  if (claimStep < claimPanels.length - 1) showClaimStep(claimStep + 1);
  else {
    form.reset();
    document.querySelector('#insurance-status').dispatchEvent(new Event('change'));
    document.querySelector('#repair-status').dispatchEvent(new Event('change'));
    showClaimStep(0, false);
    location.assign('power-of-attorney.html');
  }
}

form.addEventListener('submit', event => {
  event.preventDefault();
  advanceClaim();
});
nextClaim.addEventListener('click', advanceClaim);
backClaim.addEventListener('click', () => showClaimStep(claimStep - 1));
const track = document.querySelector('#review-track');
const reviewCards = [...track.querySelectorAll('.review-glass')];
const reviewTools = document.querySelector('.review-tools');
const previousReview = reviewTools.querySelector('.review-prev');
const nextReview = reviewTools.querySelector('.review-next');
const reviewPosition = reviewTools.querySelector('.review-position');
reviewTools.hidden = false;

function updateReviewControls() {
  const bounds = track.getBoundingClientRect();
  const shown = reviewCards.flatMap((card, index) => {
    const rect = card.getBoundingClientRect();
    return rect.left >= bounds.left - 2 && rect.right <= bounds.right + 2 ? [index + 1] : [];
  });
  if (!shown.length) return;
  const first = shown[0], last = shown.at(-1);
  previousReview.disabled = first === 1;
  nextReview.disabled = last === reviewCards.length;
  reviewPosition.textContent = first === last ? `${first} מתוך ${reviewCards.length}` : `${first}–${last} מתוך ${reviewCards.length}`;
}

function shiftReviews(direction) {
  track.scrollBy({left: -direction * track.clientWidth, behavior: reduceMotion.matches ? 'instant' : 'smooth'});
}
previousReview.addEventListener('click', () => shiftReviews(-1));
nextReview.addEventListener('click', () => shiftReviews(1));
track.addEventListener('scroll', updateReviewControls, {passive:true});
new ResizeObserver(updateReviewControls).observe(track);
updateReviewControls();

if ('IntersectionObserver' in window) {
  const reveal = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add('entered');
      reveal.unobserve(entry.target);
    }
  }, {threshold:.18});
  document.querySelectorAll('.services, .case-demo, .reviews-grid').forEach(section => reveal.observe(section));
}

const theater = document.querySelector('.story-theater');
const stage = theater.querySelector('.story-stage');
const sceneTitle = theater.querySelector('#story-scene-title');
const sceneText = theater.querySelector('#story-scene-text');
const progressSegments = [...theater.querySelectorAll('.story-progress li')];
const scenes = [
  {title: 'מתעדים את הנזק', text: 'מספרים לדנה מה קרה ומוסיפים תמונות אם יש.', duration: 1700},
  {title: 'דנה וצוות LDY פותחים תיק', text: 'דנה והצוות עושים סדר בפרטים ומסבירים מה צריך להכין.', duration: 1900},
  {title: 'אנחנו מדברים ישירות עם הביטוח', text: 'דנה וצוות LDY מרכזים את הטיפול מול הביטוח והגורמים הרלוונטיים ומעדכנים אתכם.', duration: 2750},
  {title: 'חברת הביטוח העבירה את התשלום', text: 'הכסף מגיע לחשבון הלקוח, ודנה מלווה אותו עד קבלת התשלום.', duration: 2600}
];
let storyTimer;
let storyVisible = false;
let paymentFrame;
const paymentTotal = stage.querySelector('.dossier-amount');
const paymentFormat = new Intl.NumberFormat('en-US');

function animatePayment() {
  if (reduceMotion.matches) return;
  paymentTotal.textContent = '₪0';
  const start = performance.now();
  function draw(now) {
    const progress = Math.min(1, (now - start) / 780);
    const total = Math.round((1 - (1 - progress) ** 3) * 40000);
    paymentTotal.textContent = '₪' + paymentFormat.format(total);
    if (progress < 1) paymentFrame = requestAnimationFrame(draw);
  }
  paymentFrame = requestAnimationFrame(draw);
}

function showScene(index) {
  const {title, text, duration} = scenes[index];
  stage.dataset.scene = index;
  theater.style.setProperty('--scene-time', duration + 'ms');
  sceneTitle.textContent = title;
  sceneText.textContent = text;
  stage.classList.remove('scene-active');
  void stage.offsetWidth;
  stage.classList.add('scene-active');

  cancelAnimationFrame(paymentFrame);
  paymentTotal.textContent = '₪40,000';
  if (index === scenes.length - 1) animatePayment();

  progressSegments.forEach((segment, i) => {
    segment.classList.toggle('done', i < index);
    if (i === index) segment.setAttribute('aria-current', 'step');
    else segment.removeAttribute('aria-current');
  });

  storyTimer = setTimeout(() => showScene((index + 1) % scenes.length), duration);
}

function updateStoryPlayback() {
  clearTimeout(storyTimer);
  cancelAnimationFrame(paymentFrame);
  const active = storyVisible && !document.hidden;
  theater.classList.toggle('story-running', active);
  if (active) showScene(0);
}

if ('IntersectionObserver' in window) {
  const visibilityThreshold = .28;
  const storyInView = new IntersectionObserver(([entry]) => {
    const visible = entry.isIntersecting && entry.intersectionRatio >= visibilityThreshold;
    if (visible === storyVisible) return;
    storyVisible = visible;
    updateStoryPlayback();
  }, {threshold: visibilityThreshold});
  storyInView.observe(stage);
} else {
  storyVisible = true;
  updateStoryPlayback();
}
document.addEventListener('visibilitychange', updateStoryPlayback);
