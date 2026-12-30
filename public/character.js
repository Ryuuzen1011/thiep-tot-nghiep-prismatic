// Nhân vật "lab" vẽ bằng SVG. Mặt được lấy cảm hứng từ dáng logo Discord (hai "tai" nhỏ trên đầu).
(function () {
  const COLORS = {
    neon: '#A3FF3F', sky: '#5AB4FF', ocean: '#2F80FF', aqua: '#3FD0E6', mint: '#5EE6C0',
    white: '#F3F8FF', yellow: '#FFD84D', coral: '#FF8FAB', lilac: '#B9A6FF',
  };

  // Mỗi nhóm: danh sách { id, label, rare? }. rare = chỉ mở khoá qua stat.
  const TRAITS = {
    color: Object.keys(COLORS).map((id) => ({ id, label: id })),
    hat: [
      { id: 'none', label: 'Không' },
      { id: 'beanie', label: 'Mũ len' },
      { id: 'catears', label: 'Tai mèo' },
      { id: 'halo', label: 'Hào quang' },
      { id: 'crown', label: 'Vương miện' },
      { id: 'grad', label: 'Mũ tốt nghiệp', rare: true },
    ],
    face: [
      { id: 'dot', label: 'Tròn xoe' },
      { id: 'happy', label: 'Vui vẻ' },
      { id: 'wink', label: 'Nháy mắt' },
      { id: 'star', label: 'Mắt sao' },
      { id: 'laugh', label: 'Cười lớn' },
      { id: 'love', label: 'Mắt tim' },
      { id: 'surprised', label: 'Ngạc nhiên' },
      { id: 'cool', label: 'Kính râm' },
      { id: 'sleepy', label: 'Thức trắng', rare: true },
    ],
    outfit: [
      { id: 'tee', label: 'Áo thun' },
      { id: 'suit', label: 'Vest' },
      { id: 'gown', label: 'Áo cử nhân' },
      { id: 'jester', label: 'Jester' },
      { id: 'hoodie', label: 'Hoodie sinh viên', rare: true },
    ],
    aura: [
      { id: 'none', label: 'Không' },
      { id: 'glow', label: 'Phát sáng' },
      { id: 'sparkle', label: 'Lấp lánh' },
      { id: 'rainbow', label: 'Cầu vồng' },
      { id: 'fire', label: 'Cày đêm rực lửa', rare: true },
    ],
    item: [
      { id: 'none', label: 'Không' },
      { id: 'bouquet', label: 'Bó hoa' },
      { id: 'balloon', label: 'Bóng bay' },
      { id: 'controller', label: 'Tay cầm' },
      { id: 'diploma', label: 'Bằng tốt nghiệp', rare: true },
    ],
  };

  const GROUP_LABELS = {
    color: 'Màu', hat: 'Mũ', face: 'Biểu cảm', outfit: 'Trang phục', aura: 'Aura', item: 'Phụ kiện',
  };

  const DEFAULT = { color: 'sky', hat: 'none', face: 'dot', outfit: 'tee', aura: 'none', item: 'none' };

  const BASE_UNLOCKED = new Set();
  for (const [g, list] of Object.entries(TRAITS)) {
    for (const t of list) if (!t.rare) BASE_UNLOCKED.add(`${g}:${t.id}`);
  }

  const INK = '#15305E';
  let uid = 0;

  // pha màu: t > 0 sáng hơn (pha trắng), t < 0 tối hơn (pha màu viền tím than)
  function shade(hex, t) {
    const n = parseInt(hex.slice(1), 16), to = t > 0 ? [255, 255, 255] : [24, 14, 60], k = Math.abs(t);
    const c = [n >> 16, (n >> 8) & 255, n & 255].map((v, i) => Math.round(v + (to[i] - v) * k));
    return '#' + c.map((v) => v.toString(16).padStart(2, '0')).join('');
  }
  // "sơn" dùng chung cho đầu, tai, tay: gradient có điểm sáng + viền cùng tông
  function paint(skin, id) {
    return {
      raw: skin,
      fill: `url(#sk${id})`,
      line: shade(skin, -0.55),
      defs: `<radialGradient id="sk${id}" cx=".36" cy=".3" r=".85">
          <stop offset="0" stop-color="${shade(skin, 0.45)}"/><stop offset=".55" stop-color="${skin}"/><stop offset="1" stop-color="${shade(skin, -0.22)}"/></radialGradient>
        <linearGradient id="bs${id}" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stop-color="#fff" stop-opacity=".28"/><stop offset=".45" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#180e3c" stop-opacity=".32"/></linearGradient>`,
    };
  }
  const hand = (x, y, P) => `<circle cx="${x}" cy="${y}" r="11" fill="${P.fill}" stroke="${P.line}" stroke-width="2.5"/>
    <circle cx="${x - 3.5}" cy="${y - 4}" r="3.2" fill="#fff" opacity=".35"/>`;

  function aura(type, c, id) {
    switch (type) {
      case 'glow':
        return `<defs><radialGradient id="g${id}"><stop offset="0" stop-color="${c}" stop-opacity=".85"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient></defs>
          <circle class="pulse" cx="100" cy="125" r="100" fill="url(#g${id})"/>`;
      case 'sparkle': {
        const pts = [[30, 60, 1], [168, 50, .8], [22, 150, .7], [178, 140, 1], [50, 20, .6], [150, 200, .7], [40, 205, .9]];
        return pts.map(([x, y, s], i) =>
          `<path class="twinkle" style="animation-delay:${i * .25}s;transform-origin:${x}px ${y}px" transform="translate(${x} ${y}) scale(${s})" d="M0-12 Q2-2 12 0 Q2 2 0 12 Q-2 2-12 0 Q-2-2 0-12Z" fill="#FFD84D"/>`).join('');
      }
      case 'rainbow':
        return ['#ED4245', '#FEA75C', '#FEE75C', '#57F287', '#4FD1E8', '#B9A6FF'].map((col, i) =>
          `<circle cx="100" cy="100" r="${92 - i * 7}" fill="none" stroke="${col}" stroke-width="6" opacity=".7"/>`).join('');
      case 'fire': {
        const flame = (x, s, d) => `<g transform="translate(${x} 232) scale(${s})"><g class="flicker" style="animation-delay:${d}s">
          <path d="M0 0 C-22 0-26-30-10-52 C-8-36 0-34 2-46 C6-64 0-78 4-90 C22-70 30-44 24-22 C22-8 14 0 0 0Z" fill="#FF7A2F"/>
          <path d="M0 0 C-12 0-14-18-4-30 C-2-20 4-20 6-28 C14-18 14-6 0 0Z" fill="#FFD84D"/></g></g>`;
        return flame(30, 1.2, 0) + flame(170, 1.2, .3) + flame(55, .8, .15) + flame(148, .8, .45);
      }
      default:
        return '';
    }
  }

  function body(type, P, id) {
    const shape = 'M62 150 Q60 142 70 142 L130 142 Q140 142 138 150 L148 220 Q149 228 141 228 L59 228 Q51 228 52 220 Z';
    const shoe = (x) => `<path d="M${x} 236 Q${x} 222 ${x + 12} 222 Q${x + 24} 222 ${x + 24} 236 Z" fill="#2b1d5c" stroke="#180e3c" stroke-width="2"/>
      <ellipse cx="${x + 8}" cy="227" rx="4" ry="2" fill="#fff" opacity=".35"/>`;
    const legs = shoe(68) + shoe(108);
    const hands = hand(52, 186, P) + hand(148, 186, P);
    const skin = P.raw;
    let fill = '#F2F3F5', extra = '';
    switch (type) {
      case 'tee':
        extra = `<path transform="translate(100 186)" d="M0-14 L4-4 14-4 6 2 9 12 0 6-9 12-6 2-14-4-4-4Z" fill="#2F80FF"/>`;
        break;
      case 'hoodie':
        fill = '#24407A';
        extra = `<path d="M70 144 Q100 168 130 144" fill="none" stroke="#1A2F5C" stroke-width="8" stroke-linecap="round"/>
          <line x1="92" y1="156" x2="90" y2="178" stroke="#F2F3F5" stroke-width="3" stroke-linecap="round"/>
          <line x1="108" y1="156" x2="110" y2="178" stroke="#F2F3F5" stroke-width="3" stroke-linecap="round"/>
          <rect x="76" y="192" width="48" height="20" rx="8" fill="#1A2F5C"/>`;
        break;
      case 'gown':
        fill = '#23242A';
        extra = `<path d="M80 142 L94 226" stroke="#FFD84D" stroke-width="10"/><path d="M120 142 L106 226" stroke="#FFD84D" stroke-width="10"/>
          <path d="M84 142 L100 160 L116 142Z" fill="#F2F3F5"/>`;
        break;
      case 'suit':
        fill = '#1F4FBF';
        extra = `<path d="M82 142 L100 190 L118 142Z" fill="#F2F3F5"/><path d="M96 150 L104 150 L106 182 L100 190 L94 182Z" fill="#ED4245"/>
          <circle cx="100" cy="204" r="3" fill="#F2F3F5"/>`;
        break;
      case 'jester':
        fill = '#3FD0E6';
        extra = `<path d="M100 142 L130 142 Q140 142 138 150 L148 220 Q149 228 141 228 L100 228Z" fill="#FFD84D"/>
          <path d="M66 146 L78 160 L90 146 L100 162 L110 146 L122 160 L134 146 L134 142 L66 142Z" fill="#2F80FF"/>
          <path d="M84 196 l8-10 8 10-8 10z" fill="#FFD84D"/><path d="M108 196 l8-10 8 10-8 10z" fill="#3FD0E6"/>`;
        break;
    }
    // thân: màu trang phục + lớp đổ bóng trái sáng / phải tối + viền
    return `${legs}<path d="${shape}" fill="${fill}"/>${extra}
      <path d="${shape}" fill="url(#bs${id})"/><path d="${shape}" fill="none" stroke="#180e3c" stroke-opacity=".55" stroke-width="2.5" stroke-linejoin="round"/>
      ${hands}`;
  }

  function head(P, hatType) {
    const H = 'M50 80 C50 52 70 40 100 40 C130 40 150 52 150 80 L153 112 C155 138 132 148 100 148 C68 148 45 138 47 112 Z';
    const ear = (x) => `<circle cx="${x}" cy="52" r="14" fill="${P.fill}" stroke="${P.line}" stroke-width="2.5"/>
      <circle cx="${x}" cy="53" r="7.5" fill="#ffb3d1" opacity=".75"/>`;
    // sợi tóc vểnh, chỉ khi không đội mũ che mất
    const tuft = ['none', 'halo'].includes(hatType)
      ? `<path d="M98 42 C92 30 100 22 110 24 C104 27 102 33 106 41" fill="${P.fill}" stroke="${P.line}" stroke-width="2.5" stroke-linejoin="round"/>` : '';
    return `${ear(64)}${ear(136)}${tuft}
      <path d="${H}" fill="${P.fill}" stroke="${P.line}" stroke-width="3" stroke-linejoin="round"/>
      <path d="M58 116 C62 136 82 145 100 145 C118 145 138 136 142 116 C136 132 118 139 100 139 C82 139 64 132 58 116Z" fill="#180e3c" opacity=".1"/>
      <ellipse cx="76" cy="60" rx="17" ry="8" transform="rotate(-22 76 60)" fill="#fff" opacity=".38"/>
      <circle cx="96" cy="52" r="3" fill="#fff" opacity=".45"/>`;
  }

  // Biểu cảm. Ngoài các mặt chọn được trong Lab còn có 'dizzy', 'shy' chỉ hiện khi khách chạm vào nhân vật (mascot-fx.js).
  function face(type) {
    const line = (d, w = 5) => `<path d="${d}" fill="none" stroke="${INK}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
    // mắt anime: tròng tối, ánh tím-cyan ở đáy, 2 điểm sáng, mi mắt cong và một sợi mi vểnh ra ngoài
    const eye = (x) => {
      const out = x < 100 ? -1 : 1;
      return `<ellipse cx="${x}" cy="98" rx="9" ry="12" fill="#1c1240"/>
        <ellipse cx="${x}" cy="103" rx="7" ry="6.5" fill="#6f7bff" opacity=".75"/>
        <ellipse cx="${x}" cy="105" rx="4.5" ry="3.5" fill="#7fe9ff" opacity=".6"/>
        <circle cx="${x - 3.5}" cy="92.5" r="3.8" fill="#fff"/>
        <circle cx="${x + 3.5}" cy="104.5" r="1.7" fill="#fff" opacity=".9"/>
        <path d="M${x - 10} 90 Q${x} 82 ${x + 10} 90" fill="none" stroke="#1c1240" stroke-width="3.2" stroke-linecap="round"/>
        <path d="M${x + 9 * out} 89 l${4 * out} -4" stroke="#1c1240" stroke-width="2.6" stroke-linecap="round"/>`;
    };
    const arc = (x) => line(`M${x - 9} 101 Q${x} 87 ${x + 9} 101`);
    const down = (x) => line(`M${x - 9} 97 Q${x} 104 ${x + 9} 97`);
    const star = (x) => `<path transform="translate(${x} 98)" d="M0-12 L3.5-4 12-3.5 5.5 2.5 7.5 11 0 6.5-7.5 11-5.5 2.5-12-3.5-3.5-4Z" fill="#FFD84D" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/>`;
    const heart = (x) => `<path transform="translate(${x} 99) scale(1.25)" d="M0 7 C-11-1-10-12-3-11.5 C-1-11.2 0-9.5 0-8 C0-9.5 1-11.2 3-11.5 C10-12 11-1 0 7Z" fill="#FF4F8B" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>
      <circle cx="${x - 4}" cy="91" r="2" fill="#fff" opacity=".8"/>`;
    const bigEye = (x) => `<circle cx="${x}" cy="97" r="10.5" fill="${INK}"/><circle cx="${x + 3.5}" cy="92.5" r="3.8" fill="#fff"/><circle cx="${x - 3.5}" cy="102" r="1.6" fill="#fff"/>`;
    const spiral = (x) => line(`M${x} 98 m-1 0 a1 1 0 1 1 2 0 a3 3 0 1 1 -6 0 a5 5 0 1 1 10 0 a7.5 7.5 0 1 1 -15 0`, 2.6);
    const lens = (x) => `<path d="M${x - 17} 89 H${x + 17} L${x + 14} 104 Q${x + 12} 111 ${x + 5} 111 H${x - 5} Q${x - 12} 111 ${x - 14} 104 Z" fill="#161229" stroke="#FF8AD8" stroke-width="1.6"/>
      <path d="M${x - 11} 93 L${x - 4} 93 L${x - 8} 103 Z" fill="#fff" opacity=".45"/>`;
    // má hồng 2 lớp (lớp ngoài nhạt, lớp trong đậm) cho cảm giác mềm, kèm 3 vạch nhỏ kiểu anime
    const blush = (rx = 9, ry = 5, op = 0.6) => [64, 136].map((x) =>
      `<ellipse cx="${x}" cy="117" rx="${rx + 3}" ry="${ry + 2}" fill="#FF8FB8" opacity="${(op * 0.45).toFixed(2)}"/>
       <ellipse cx="${x}" cy="117" rx="${rx}" ry="${ry}" fill="#FF7AA8" opacity="${op}"/>
       <path d="M${x - 5} 119 l2-4 M${x} 119 l2-4 M${x + 5} 119 l2-4" stroke="#fff" stroke-width="1.4" stroke-linecap="round" opacity=".6"/>`).join('');
    const smile = line('M92 119 Q96 124 100 119 Q104 124 108 119', 3.5);

    let eyes, mouth = smile, cheeks = blush();
    switch (type) {
      case 'happy': eyes = arc(78) + arc(122); break;
      case 'wink': eyes = eye(78) + arc(122); break;
      case 'star': eyes = star(78) + star(122); break;
      case 'sleepy':
        eyes = down(78) + down(122) +
          `<text class="zzz" x="150" y="62" font-family="sans-serif" font-weight="900" font-size="18" fill="#A3FF3F">z</text>
           <text class="zzz" style="animation-delay:.6s" x="162" y="46" font-family="sans-serif" font-weight="900" font-size="13" fill="#A3FF3F">z</text>`;
        mouth = `<ellipse cx="100" cy="122" rx="4" ry="5" fill="${INK}"/>`;
        break;
      case 'laugh':
        eyes = line('M70 92 L84 99 L70 106') + line('M130 92 L116 99 L130 106');
        mouth = `<path d="M86 113 Q100 136 114 113 Z" fill="${INK}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>
          <path d="M93 123 Q100 119 107 123 Q100 131 93 123Z" fill="#FF6F91"/>`;
        cheeks = blush(10, 6, 0.75);
        break;
      case 'love':
        eyes = heart(78) + heart(122);
        mouth = line('M92 117 Q100 127 108 117', 3.5);
        cheeks = blush(11, 6, 0.8);
        break;
      case 'surprised':
        eyes = `<g class="blink">${bigEye(78) + bigEye(122)}</g>` + line('M68 79 Q76 74 84 78', 3.5) + line('M116 78 Q124 74 132 79', 3.5);
        mouth = `<ellipse cx="100" cy="124" rx="6" ry="7.5" fill="${INK}"/>`;
        break;
      case 'cool':
        eyes = lens(78) + lens(122) + `<path d="M95 93 Q100 90 105 93" fill="none" stroke="#161229" stroke-width="4"/>`;
        mouth = line('M93 121 Q103 126 110 117', 3.5);
        break;
      case 'dizzy':
        eyes = spiral(78) + spiral(122);
        mouth = line('M87 121 Q91 116 95 121 T103 121 T111 121', 3.2);
        break;
      case 'shy':
        eyes = down(78) + down(122);
        mouth = line('M94 121 Q97 118 100 121 Q103 124 106 121', 3);
        cheeks = blush(13, 7.5, 0.85) +
          `<path d="M56 114 l-3 6 M63 114 l-3 6 M70 114 l-3 6 M130 114 l-3 6 M137 114 l-3 6 M144 114 l-3 6" stroke="#E4507F" stroke-width="2" stroke-linecap="round"/>`;
        break;
      default: eyes = `<g class="blink">${eye(78) + eye(122)}</g>`;
    }
    return `<g class="face">${eyes}${cheeks}${mouth}</g>`;
  }

  function hat(type, P) {
    const skin = P.fill;
    switch (type) {
      case 'grad':
        return `<path d="M72 44 L72 60 Q100 70 128 60 L128 44Z" fill="${INK}"/>
          <path d="M100 20 L156 38 L100 56 L44 38Z" fill="#2B2D31" stroke="${INK}" stroke-width="2"/>
          <g class="swing" style="transform-origin:100px 38px"><path d="M100 38 L148 44 L148 68" fill="none" stroke="#FFD84D" stroke-width="3"/>
          <rect x="143" y="66" width="10" height="14" rx="3" fill="#FFD84D"/></g>
          <circle cx="100" cy="38" r="4" fill="#FFD84D"/>`;
      case 'crown':
        return `<path d="M66 50 L70 16 L86 34 L100 8 L114 34 L130 16 L134 50Z" fill="#FFD84D" stroke="#E0B92A" stroke-width="3" stroke-linejoin="round"/>
          <circle cx="100" cy="38" r="5" fill="#ED4245"/><circle cx="80" cy="42" r="3.5" fill="#4FD1E8"/><circle cx="120" cy="42" r="3.5" fill="#57F287"/>`;
      case 'catears':
        return `<path d="M52 58 L56 14 L88 42Z" fill="${skin}" stroke="${P.line}" stroke-width="2.5" stroke-linejoin="round"/><path d="M58 48 L60 26 L76 42Z" fill="#FF8FB8"/>
          <path d="M148 58 L144 14 L112 42Z" fill="${skin}" stroke="${P.line}" stroke-width="2.5" stroke-linejoin="round"/><path d="M142 48 L140 26 L124 42Z" fill="#FF8FB8"/>`;
      case 'halo':
        return `<ellipse class="bob" cx="100" cy="18" rx="34" ry="9" fill="none" stroke="#FFD84D" stroke-width="6"/>`;
      case 'beanie':
        return `<path d="M50 66 C48 22 152 22 150 66Z" fill="#2F80FF"/><rect x="46" y="56" width="108" height="16" rx="8" fill="#1A5FD6"/>
          <circle cx="100" cy="20" r="11" fill="#F2F3F5"/>`;
      default: return '';
    }
  }

  function item(type, P) {
    switch (type) {
      case 'diploma':
        return `<g transform="rotate(-30 160 180)"><rect x="128" y="172" width="64" height="18" rx="9" fill="#FFF4D6" stroke="#D9C79C" stroke-width="2"/>
          <ellipse cx="190" cy="181" rx="5" ry="9" fill="#EADCB6"/><rect x="154" y="170" width="8" height="22" fill="#ED4245"/></g>
          ${hand(148, 186, P)}`;
      case 'bouquet':
        return `<path d="M160 214 L140 168 L180 168Z" fill="#F2F3F5" stroke="#D8D9DC" stroke-width="2"/>
          <circle cx="148" cy="160" r="11" fill="#EB459E"/><circle cx="170" cy="158" r="11" fill="#FFD84D"/><circle cx="160" cy="146" r="11" fill="#ED4245"/>
          <circle cx="148" cy="160" r="4" fill="#fff" opacity=".6"/><circle cx="170" cy="158" r="4" fill="#fff" opacity=".6"/><circle cx="160" cy="146" r="4" fill="#fff" opacity=".6"/>
          ${hand(148, 186, P)}`;
      case 'balloon':
        return `<path d="M150 184 Q168 140 170 96" fill="none" stroke="#F2F3F5" stroke-width="2"/>
          <g class="bob"><ellipse cx="172" cy="70" rx="22" ry="27" fill="#EB459E"/><ellipse cx="164" cy="60" rx="6" ry="9" fill="#fff" opacity=".45"/>
          <path d="M168 96 L176 96 L172 90Z" fill="#EB459E"/></g>`;
      case 'controller':
        return `<rect x="70" y="176" width="60" height="30" rx="14" fill="#2B2D31"/>
          <path d="M84 186 v10 M79 191 h10" stroke="#F2F3F5" stroke-width="3" stroke-linecap="round"/>
          <circle cx="114" cy="187" r="3.5" fill="#57F287"/><circle cx="121" cy="194" r="3.5" fill="#ED4245"/>
          ${hand(62, 190, P)}${hand(138, 190, P)}`;
      default: return '';
    }
  }

  function render(char = {}, opts = {}) {
    const c = { ...DEFAULT, ...char };
    const skin = COLORS[c.color] || COLORS.sky;
    const id = ++uid;
    const cls = opts.static ? 'char static' : 'char';
    const P = paint(skin, id);
    return `<svg class="${cls}" viewBox="0 0 200 240" xmlns="http://www.w3.org/2000/svg" style="--skin:${skin}" role="img" aria-label="Nhân vật">
      <defs>${P.defs}</defs>
      <g class="aura">${aura(c.aura, skin, id)}</g>
      <ellipse cx="100" cy="236" rx="44" ry="4.5" fill="#0a0420" opacity=".35"/>
      <g class="figure">${body(c.outfit, P, id)}${head(P, c.hat)}${face(c.face)}${hat(c.hat, P)}${item(c.item, P)}</g>
    </svg>`;
  }

  window.Character = { COLORS, TRAITS, GROUP_LABELS, DEFAULT, BASE_UNLOCKED, render, face };
})();
