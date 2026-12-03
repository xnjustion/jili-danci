/**
 * 计算器公式自测（Node 直接运行，不依赖 uni 环境）
 * 运行：node tools/self-test.mjs
 * 说明：这是开发期自测脚本，产物在小程序里不需要它
 */
import { CALCULATORS, getCalculator, defaultValues } from './calculators.mjs';

let pass = 0;
let fail = 0;

function assert(name, actual, expected, tol = 0.01) {
  const a = Number(actual);
  const ok = Number.isFinite(a) && Math.abs(a - expected) <= tol;
  if (ok) {
    pass += 1;
    console.log(`PASS  ${name}  = ${actual}`);
  } else {
    fail += 1;
    console.log(`FAIL  ${name}  期望 ${expected}，实际 ${actual}`);
  }
}

function run(key, values) {
  const calc = getCalculator(key);
  if (!calc) throw new Error(`缺少计算器 ${key}`);
  return calc.compute({ ...defaultValues(calc), ...values });
}

const val = (r, label) => {
  const item = r.items.find((i) => i.label === label);
  return item ? Number(String(item.value).replace(/[^\d.\-]/g, '')) : NaN;
};

// 1. 三相电流：15kW / 380V / 0.85 / 0.9 ≈ 29.79A
const r1 = run('three-phase', { power: 15, voltage: 380, cos: 0.85, eff: 0.9 });
assert('三相电流 I', val(r1, '计算电流 I'), 29.79, 0.05);

// 2. 线缆压降：50A × 100m × 16mm² 铜，三相 ≈ 9.48V，2.49%
const r2 = run('voltage-drop', { current: 50, length: 100, section: '16', material: 'cu', phase: 'three' });
assert('压降 ΔU', val(r2, '线路压降 ΔU'), 9.48, 0.05);
assert('压降百分比', val(r2, '压降百分比'), 2.49, 0.05);

// 3. 空开选型：15kW/380V/0.85（未计效率）≈ 26.81A ×1.5 = 40.2 → C50
const r3 = run('breaker-select', { power: 15, voltage: 380, cos: 0.85, loadType: 'motor' });
assert('负载电流', val(r3, '负载计算电流'), 26.81, 0.05);
const breakerItem = r3.items.find((i) => i.label === '建议断路器');
if (breakerItem && breakerItem.value === 'C50') {
  pass += 1;
  console.log('PASS  断路器选型 = C50');
} else {
  fail += 1;
  console.log(`FAIL  断路器选型 期望 C50，实际 ${breakerItem && breakerItem.value}`);
}

// 4. 色环：棕黑红金 = 1kΩ ±5%
const r4 = run('resistor-color', { mode: '4', b1: '1', b2: '0', b3: '0', b4: '2', tol: '5' });
const ohm4 = r4.items.find((i) => i.label === '标称阻值');
if (ohm4 && ohm4.value === '1 kΩ') {
  pass += 1;
  console.log('PASS  色环 棕黑红 = 1 kΩ');
} else {
  fail += 1;
  console.log(`FAIL  色环 期望 1 kΩ，实际 ${ohm4 && ohm4.value}`);
}

// 5. 贴片 103 = 10kΩ
const r5 = run('smd-resistor', { mode: '3', code: '103' });
const ohm5 = r5.items.find((i) => i.label === '阻值');
if (ohm5 && ohm5.value === '10 kΩ') {
  pass += 1;
  console.log('PASS  贴片 103 = 10 kΩ');
} else {
  fail += 1;
  console.log(`FAIL  贴片 103 期望 10 kΩ，实际 ${ohm5 && ohm5.value}`);
}

// 6. LED：12V，Vf 2V，20mA → 500Ω
const r6 = run('led-resistor', { vs: 12, vf: 2.0, ma: 20, count: 1 });
assert('LED 限流电阻', val(r6, '理论电阻'), 500, 1);

// 7. 4-20mA：12mA 对应 0~100 量程 = 50
const r7 = run('ma-convert', { low: 0, high: 100, ma: 12, value: 50 });
assert('模拟量换算', val(r7, '对应工程量'), 50, 0.01);

// 8. CRC16：01 03 00 00 00 0A → CRC 低字节 C5，高字节 CD
const r8 = run('crc16', { hex: '01 03 00 00 00 0A' });
const crcItem = r8.items.find((i) => i.label === '校验字节（低前高后）');
if (crcItem && crcItem.value === 'C5 CD') {
  pass += 1;
  console.log('PASS  Modbus CRC = C5 CD');
} else {
  fail += 1;
  console.log(`FAIL  Modbus CRC 期望 "C5 CD"，实际 ${crcItem && crcItem.value}`);
}

// 9. 进制：255 → FF / 11111111
const r9 = run('radix', { from: '10', value: '255' });
const hexItem = r9.items.find((i) => i.label === '十六进制');
const binItem = r9.items.find((i) => i.label === '二进制');
if (hexItem && hexItem.value === '0xFF' && binItem && binItem.value === '11111111') {
  pass += 1;
  console.log('PASS  进制 255 = 0xFF = 0b11111111');
} else {
  fail += 1;
  console.log(`FAIL  进制转换 实际 ${hexItem && hexItem.value} / ${binItem && binItem.value}`);
}

// 10. POE：15.4W × 8 口 = 123.2W
const r10 = run('poe', { power: 15.4, ports: 8, std: 'af', cable: 'cat5e', length: 80 });
assert('POE 总输出', val(r10, '交换机总输出需求'), 123.2, 0.1);

// 计算器数量
if (CALCULATORS.length === 10) {
  pass += 1;
  console.log(`PASS  计算器数量 = ${CALCULATORS.length}`);
} else {
  fail += 1;
  console.log(`FAIL  计算器数量 期望 10，实际 ${CALCULATORS.length}`);
}

console.log(`\n结果：通过 ${pass} 项，失败 ${fail} 项`);
process.exit(fail ? 1 : 0);
