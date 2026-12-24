// A bit of each app, small enough to need nothing else.
const $ = (id) => document.getElementById(id);
const make = (tag, props = {}, ...kids) => {
  const el = Object.assign(document.createElement(tag), props);
  el.append(...kids);
  return el;
};
const say = (id, text, good = false) => {
  $(id).textContent = text;
  $(id).className = good ? 'good' : '';
};

// Chess: a rook, a king shut in by its own pawns, and one move that ends it.
{
  const pieces = { g1: 'wK', d1: 'wR', f2: 'wP', g2: 'wP', h2: 'wP', g8: 'bK', f7: 'bP', g7: 'bP', h7: 'bP', b2: 'bR' };
  const names = { K: 'king', R: 'rook', P: 'pawn' };
  const squares = {};
  const picture = (p) => make('img', { src: `pieces/${p}.svg`, alt: '' });
  const label = (at) => `${at}${pieces[at] ? `, ${pieces[at][0] === 'w' ? 'white' : 'black'} ${names[pieces[at][1]]}` : ''}`;
  let done = false;
  const tap = (to) => {
    if (done) return;
    if (to === 'd1') return say('chess-say', 'That’s the rook. Now tap where it should go.');
    const along = to[0] === 'd' || (to[1] === '1' && 'abcef'.includes(to[0]));
    if (!along) return say('chess-say', 'A rook moves in straight lines, and can’t jump over anything.');
    if (to !== 'd8') return say('chess-say', to === 'd7' ? 'Close. The king isn’t attacked there.' : 'It can go there, but black gets away. Look at the black king: where can’t it run?');
    done = true;
    squares.d8.append(squares.d1.firstChild);
    squares.d1.classList.add('from');
    squares.d8.classList.add('to');
    delete pieces.d1;
    pieces.d8 = 'wR';
    for (const at of ['d1', 'd8']) squares[at].ariaLabel = label(at);
    say('chess-say', 'Checkmate. Its own pawns shut the king in.', true);
  };
  for (const rank of '87654321') {
    for (const file of 'abcdefgh') {
      const at = file + rank;
      const dark = ('abcdefgh'.indexOf(file) + Number(rank)) % 2 === 1;
      squares[at] = make('button', { type: 'button', className: dark ? 'dark' : '', ariaLabel: label(at), onclick: () => tap(at) }, ...(pieces[at] ? [picture(pieces[at])] : []));
      $('chess').append(squares[at]);
    }
  }
}

// Poker: the rarer hand wins.
{
  const hands = [['9♠', '8♦', '7♦', '6♣', '5♥'], ['K♣', 'J♣', '8♣', '4♣', '3♣']];
  const buttons = hands.map((cards, i) =>
    make('button', {
      type: 'button',
      ariaLabel: i ? 'Five clubs: king, jack, eight, four, three' : 'Nine, eight, seven, six, five, in mixed suits',
      onclick: () => {
        buttons[1].classList.add('won');
        say('poker-say', `${i ? 'Yes.' : 'It’s the other one.'} Five of one suit comes up half as often as five in a row, so it wins.`, i === 1);
      },
    }, make('div', {}, ...cards.map((c) => make('i', { className: /[♥♦]/.test(c) ? 'red' : '' }, `${c}\ufe0e`)))));
  $('poker').append(...buttons);
}

// Piano: four notes everyone knows.
{
  const tune = ['A♯', 'A', 'A♯', 'G'];
  const keys = ['F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B', 'C', 'C♯', 'D', 'D♯', 'E'];
  const whites = keys.filter((k) => k.length === 1);
  const buttons = {};
  let at = 0;
  let audio;
  const sound = (key) => {
    audio ??= new AudioContext();
    void audio.resume();
    const [osc, gain, now] = [audio.createOscillator(), audio.createGain(), audio.currentTime];
    osc.type = 'triangle';
    osc.frequency.value = 440 * 2 ** ((keys.indexOf(key) + 8) / 12);
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(0.3, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 1.1);
    osc.connect(gain).connect(audio.destination);
    osc.start(now);
    osc.stop(now + 1.2);
  };
  const light = () => { for (const k of keys) buttons[k].classList.toggle('next', k === tune[at % 4]); };
  const press = (key) => {
    sound(key);
    if (key !== tune[at % 4]) return;
    at++;
    light();
    if (at === 4) say('piano-say', 'Again, a bit faster.');
    if (at === 12) say('piano-say', 'That’s Shchedryk, from Ukraine. You may know it as Carol of the Bells.', true);
  };
  for (const key of keys) {
    const black = key.length > 1;
    buttons[key] = make('button', { type: 'button', className: black ? 'black' : '', ariaLabel: key.replace('♯', ' sharp') });
    if (black) buttons[key].style.left = `${((whites.indexOf(key[0]) + 1) / whites.length) * 100}%`;
    buttons[key].addEventListener('pointerdown', () => press(key));
    buttons[key].addEventListener('keydown', (e) => { if (!e.repeat && (e.key === 'Enter' || e.key === ' ')) press(key); });
  }
  $('piano').append(...keys.map((k) => buttons[k]));
  light();
}

// Maths: how steep is a curve at one point?
{
  const [px, py] = [(x) => 140 + x * 60, (y) => 180 - y * 38];
  const path = Array.from({ length: 81 }, (_, i) => (i - 40) / 18).map((x, i) => `${i ? 'L' : 'M'}${px(x).toFixed(1)} ${py(x * x).toFixed(1)}`).join('');
  $('curve').innerHTML = `<path class="axis" d="M0 ${py(0)}H280M140 0V200"/><path class="line" d="${path}"/><line class="touch"/><circle r="6"/>`;
  const [line, dot] = [$('curve').querySelector('.touch'), $('curve').querySelector('circle')];
  const draw = () => {
    const x = Number($('x').value);
    const slope = 2 * x;
    const reach = 62 / Math.hypot(60, 38 * slope);
    const ends = [x - reach, x + reach].map((at) => [px(at), py(x * x + slope * (at - x))]);
    [['x1', ends[0][0]], ['y1', ends[0][1]], ['x2', ends[1][0]], ['y2', ends[1][1]]].forEach(([k, v]) => line.setAttribute(k, v));
    dot.setAttribute('cx', px(x));
    dot.setAttribute('cy', py(x * x));
    const n = (v) => String(Number(v.toFixed(1))).replace('-', '−');
    say('curve-say', `At ${n(x)}, the slope is ${n(slope)}. Slide it and see: it’s always double.`);
  };
  $('x').addEventListener('input', draw);
  draw();
}

// Languages: the app itself, playing only while it's on screen. A tap stops it.
{
  const button = $('overhear');
  const video = button.querySelector('video');
  const dark = matchMedia('(prefers-color-scheme: dark)');
  let stopped = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let seen = false;
  const update = () => {
    if (seen && !stopped) video.play().catch(() => {});
    else video.pause();
    button.ariaLabel = stopped ? 'Play the video' : 'Pause the video';
  };
  const dress = () => {
    const look = dark.matches ? '-dark' : '';
    video.poster = `img/overhear${look}.jpg`;
    video.src = `img/overhear${look}.mp4`;
    update();
  };
  dark.addEventListener('change', dress);
  button.addEventListener('click', () => {
    stopped = !stopped;
    update();
  });
  new IntersectionObserver(([entry]) => {
    seen = entry.isIntersecting;
    update();
  }, { threshold: 0.25 }).observe(button);
  dress();
}
