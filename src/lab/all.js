// tools/ladder.mjs가 만든다
import t01 from './sims/t01_mech.js';
import t02 from './sims/t02_rot.js';
import t03 from './sims/t03_grav.js';
import t04 from './sims/t04_wave.js';
import t05 from './sims/t05_opt.js';
import t06 from './sims/t06_fluid.js';
import t07 from './sims/t07_therm.js';
import t08 from './sims/t08_elec.js';
import t09 from './sims/t09_mag.js';
import t10 from './sims/t10_st.js';
import t11 from './sims/t11_qm.js';
import t12 from './sims/t12_nuc.js';
import t13 from './sims/t13_cm.js';
import x01 from './sims/x01_mech.js';
import x02 from './sims/x02_rotgrav.js';
import x03 from './sims/x03_waveopt.js';
import x05 from './sims/x05_fluid.js';
import x08 from './sims/x08_therm.js';
import x10 from './sims/x10_elec.js';
import x12 from './sims/x12_mag.js';
import x13 from './sims/x13_mag2.js';
import x14 from './sims/x14_st.js';
import x15 from './sims/x15_co.js';
import { IB } from './ib.js';
const ALL = [...t01, ...t02, ...t03, ...t04, ...t05, ...t06, ...t07, ...t08, ...t09, ...t10, ...t11, ...t12, ...t13, ...x01, ...x02, ...x03, ...x05, ...x08, ...x10, ...x12, ...x13, ...x14, ...x15];
export const BY = Object.fromEntries(ALL.map((c) => [c.id, c]));
export const TOPICS = Object.fromEntries(IB.flatMap((u) => u.t.map((t) => [t.c, t])));
/** 소단원의 시뮬레이션: 연결된 것 다음에 요약이 가리키는 것 */
export const inTopic = (code) => { const t = TOPICS[code]; if (!t) return []; const L = ALL.filter((c) => c.ib?.includes(code)), ref = t.i.map((i) => i[2]).filter(Boolean).map((i) => BY[i]); return [...new Set([...L.sort((a, b) => a.lv - b.lv), ...ref])]; };
export const CON = [...new Set(Object.keys(TOPICS).flatMap(inTopic))];
/** 시뮬레이션이 속한 소단원 */
export const codes = (c) => c.ib?.length ? c.ib : Object.keys(TOPICS).filter((k) => TOPICS[k].i.some((i) => i[2] === c.id));
export { IB };
