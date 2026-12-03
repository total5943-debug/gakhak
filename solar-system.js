// Switch planet groups while preserving the shared summary.
const categoryButtons = [...document.querySelectorAll('[data-planet-category]')];
const categoryStatus = document.getElementById('solar-category-status');
const categoryLabels = {
  terrestrial: '지구형 행성 · 수성, 금성, 지구, 화성',
  jovian: '목성형 행성 · 목성, 토성, 천왕성, 해왕성'
};
function selectPlanetCategory(category) {
  categoryButtons.forEach(button => {
    const selected = button.dataset.planetCategory === category;
    button.setAttribute('aria-pressed', String(selected));
    document.getElementById(button.getAttribute('aria-controls')).hidden = !selected;
  });
  categoryStatus.textContent = categoryLabels[category];
}
categoryButtons.forEach(button => {
  button.addEventListener('click', () => selectPlanetCategory(button.dataset.planetCategory));
});
// One question per slide. Native dialogs retain Escape and focus handling.
function connectQuizDialog(triggerSelector, dialogId) {
  const dialog = document.getElementById(dialogId);
  const cards = [...dialog.querySelectorAll('.quiz')];
  const status = document.createElement('p');
  status.className = 'solar-slide-status';
  status.setAttribute('aria-live', 'polite');
  const controls = document.createElement('div');
  controls.className = 'solar-slide-controls';
  const previous = document.createElement('button');
  previous.type = 'button';
  previous.textContent = '이전 문제';
  const next = document.createElement('button');
  next.type = 'button';
  const restart = document.createElement('button');
  restart.type = 'button';
  restart.textContent = '다시 풀기';
  restart.hidden = true;
  controls.append(previous, next, restart);
  const completion = document.createElement('section');
  completion.className = 'solar-slide-completion';
  completion.tabIndex = -1;
  completion.hidden = true;
  completion.textContent = '모든 문제를 풀었어요! 우주 탐구를 계속해 보세요.';
  cards[0].before(status);
  cards[cards.length - 1].after(completion, controls);
  let current = 0;
  const solved = new Set();
  const mistakes = new Map();
  let reviewIndex = 0;
  function renderReview() {
    completion.replaceChildren();
    const heading = document.createElement('h3');
    heading.textContent = '학습 완료 · 오답 풀이';
    const summary = document.createElement('p');
    summary.textContent = `전체 ${cards.length}문제 중 처음부터 맞힌 문제 ${cards.length - mistakes.size}개, 다시 풀어 맞힌 문제 ${mistakes.size}개`;
    completion.append(heading, summary);
    const entries = [...mistakes.entries()].sort((a, b) => a[0] - b[0]);
    if (!entries.length) {
      const message = document.createElement('p');
      message.textContent = '모든 문제를 한 번에 맞혔어요! 오답이 없습니다.';
      completion.append(message);
      return;
    }
    const [questionIndex, wrongAnswers] = entries[reviewIndex];
    const card = cards[questionIndex];
    const options = [...card.querySelectorAll('.answers button')];
    const review = document.createElement('article');
    review.className = 'solar-review-card';
    const label = document.createElement('p');
    label.className = 'solar-slide-status';
    label.textContent = `오답 풀이 ${reviewIndex + 1} / ${entries.length}`;
    const question = document.createElement('h4');
    question.textContent = card.querySelector('h3').textContent;
    review.append(label, question);
    wrongAnswers.forEach(answer => {
      const selected = document.createElement('p');
      selected.className = 'solar-review-wrong';
      selected.textContent = '내가 고른 오답: ' + options[answer].textContent;
      const reason = document.createElement('p');
      reason.textContent = '틀린 이유: ' + (card.dataset[`wrong${answer + 1}`] || card.dataset.explanation);
      review.append(selected, reason);
    });
    const correct = document.createElement('p');
    correct.className = 'solar-review-correct';
    correct.textContent = '정답: ' + options[Number(card.dataset.answer)].textContent;
    const explanation = document.createElement('p');
    explanation.textContent = card.dataset.explanation;
    review.append(correct, explanation);
    completion.append(review);
    const reviewNav = document.createElement('div');
    reviewNav.className = 'solar-slide-controls';
    [['이전 풀이', -1], ['다음 풀이', 1]].forEach(([text, step]) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = text;
      button.disabled = reviewIndex + step < 0 || reviewIndex + step >= entries.length;
      button.addEventListener('click', () => {
        reviewIndex += step;
        renderReview();
        completion.focus({preventScroll: true});
        dialog.scrollTop = 0;
      });
      reviewNav.append(button);
    });
    completion.append(reviewNav);
  }
  function showSlide(focus = false) {
    cards.forEach((card, index) => { card.hidden = index !== current; });
    const finished = current === cards.length;
    completion.hidden = !finished;
    if (finished) renderReview();
    previous.hidden = finished;
    next.hidden = finished;
    restart.hidden = !finished;
    previous.disabled = current === 0;
    next.disabled = !solved.has(current);
    next.textContent = current === cards.length - 1 ? '완료하기' : '다음 문제';
    status.textContent = finished ? `${cards.length}문제 완료` : `${current + 1} / ${cards.length} 문제`;
    if (focus) {
      const target = finished ? completion : cards[current].querySelector('h3');
      target.tabIndex = -1;
      target.focus({preventScroll: true});
    }
    dialog.scrollTop = 0;
  }
  cards.forEach((card, index) => {
    const buttons = [...card.querySelectorAll('.answers button')];
    const feedback = card.querySelector('.feedback');
    buttons.forEach((button, answer) => {
      button.addEventListener('click', () => {
        if (solved.has(index)) return;
        buttons.forEach(item => {item.classList.remove('wrong', 'correct'); item.setAttribute('aria-pressed', 'false');});
        const correct = answer === Number(card.dataset.answer);
        button.setAttribute('aria-pressed', 'true');
        button.classList.add(correct ? 'correct' : 'wrong');
        feedback.textContent = correct ? '정답이에요! ' + card.dataset.explanation : '다시 생각해 보세요. 다른 답을 선택할 수 있어요.';
        if (!correct) {
          if (!mistakes.has(index)) mistakes.set(index, new Set());
          mistakes.get(index).add(answer);
        }
        if (correct) {
          solved.add(index);
          buttons.forEach(item => {item.disabled = true;});
          next.disabled = false;
        }
      });
    });
  });
  previous.addEventListener('click', () => {if (current > 0) {current--; showSlide(true);}});
  next.addEventListener('click', () => {if (solved.has(current) && current < cards.length) {current++; showSlide(true);}});
  function reset(focus = false) {
    current = 0;
    solved.clear();
    mistakes.clear();
    reviewIndex = 0;
    cards.forEach(card => {
      card.querySelector('.feedback').textContent = '';
      card.querySelectorAll('.answers button').forEach(button => {
        button.disabled = false;
        button.classList.remove('wrong', 'correct');
        button.setAttribute('aria-pressed', 'false');
      });
    });
    showSlide(focus);
  }
  restart.addEventListener('click', () => reset(true));
  document.querySelectorAll(triggerSelector).forEach(button => {
    button.addEventListener('click', () => {
      if (!dialog.open) {
        reset();
        dialog.showModal();
        document.body.classList.add('solar-modal-open');
      }
    });
  });
  dialog.addEventListener('close', () => {
    if (!document.querySelector('dialog[open]')) document.body.classList.remove('solar-modal-open');
  });
  reset();
}
connectQuizDialog('[data-open-solar-quiz]', 'solar-quiz-dialog');
connectQuizDialog('[data-open-venus-quiz]', 'venus-quiz-dialog');