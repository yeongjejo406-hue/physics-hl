// IB Physics(2025년 첫 평가) 24개 소단원과 단원 끝 문항 묶음의 이름. 문제와 풀이는 여기에 넣지 않는다.
export const UNITS = [
  { k: 'A', n: '시공간과 운동', t: [['A.1', '운동학', 'Kinematics'], ['A.2', '힘과 운동량', 'Forces and momentum'], ['A.3', '일, 에너지, 일률', 'Work, energy and power'], ['A.4', '강체 역학', 'Rigid body mechanics'], ['A.5', '갈릴레이 상대성과 특수 상대성', 'Galilean and special relativity'], ['A.E', '단원 끝 문항', 'End-of-theme questions']] },
  { k: 'B', n: '물질의 입자성', t: [['B.1', '열에너지 전달', 'Thermal energy transfers'], ['B.2', '온실 효과', 'Greenhouse effect'], ['B.3', '기체 법칙', 'Gas laws'], ['B.4', '열역학', 'Thermodynamics'], ['B.5', '전류와 회로', 'Current and circuits'], ['B.E', '단원 끝 문항', 'End-of-theme questions']] },
  { k: 'C', n: '파동 현상', t: [['C.1', '단진동', 'Simple harmonic motion'], ['C.2', '파동 모형', 'Wave model'], ['C.3', '파동 현상', 'Wave phenomena'], ['C.4', '정상파와 공명', 'Standing waves and resonance'], ['C.5', '도플러 효과', 'Doppler effect'], ['C.E', '단원 끝 문항', 'End-of-theme questions']] },
  { k: 'D', n: '장', t: [['D.1', '중력장', 'Gravitational fields'], ['D.2', '전기장과 자기장', 'Electric and magnetic fields'], ['D.3', '전자기장 속의 운동', 'Motion in electromagnetic fields'], ['D.4', '유도', 'Induction'], ['D.E', '단원 끝 문항', 'End-of-theme questions']] },
  { k: 'E', n: '핵물리와 양자물리', t: [['E.1', '원자의 구조', 'Structure of the atom'], ['E.2', '양자물리', 'Quantum physics'], ['E.3', '방사성 붕괴', 'Radioactive decay'], ['E.4', '핵분열', 'Fission'], ['E.5', '핵융합과 별', 'Fusion and stars'], ['E.E', '단원 끝 문항', 'End-of-theme questions']] },
  { k: '도구', n: '물리의 도구', t: [['T.1', '수학, 실험, 자료 처리', 'Tools for physics']] },
  { k: 'A~E', n: '종합', t: [['X.E', '서술형 종합 문항', 'Extended-response questions']] },
];
export const NAME = Object.fromEntries(UNITS.flatMap((u) => u.t.map(([c, n, e]) => [c, { n, e }])));
/** 화면에 적는 이름. 단원 끝 묶음은 ‘A 끝’, 책 끝의 서술형 문항은 ‘종합’, 도구 단원은 ‘도구’다 */
export const code = (id) => (id === 'X.E' ? '종합' : id === 'T.1' ? '도구' : id.endsWith('.E') ? `${id[0]} 끝` : id);
/** 받은 자료를 홈 화면의 차례로 늘어놓는다 */
export const inOrder = (topics) => UNITS.flatMap((u) => u.t.map(([c]) => topics[c]).filter(Boolean));
