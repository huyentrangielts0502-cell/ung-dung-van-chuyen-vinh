// Kiểm thử bảng giá: node test-pricing.js
const assert = require("assert");
global.window = {};
require("./config.js");
const C = window.APP_CONFIG, P = require("./pricing.js");
const inCity = { lat: 18.68, lng: 105.68 }, inCity2 = { lat: 18.66, lng: 105.70 }, far = { lat: 18.9, lng: 105.6 };

assert.strictEqual(P.tienXe("1.4", 4, inCity, inCity2, C).tien, 200000);
assert.strictEqual(P.tienXe("2.5", 4, inCity, inCity2, C).tien, 250000);
assert.strictEqual(P.tienXe("1.4", 30, inCity, far, C).tien, 450000);
assert.strictEqual(P.tienXe("2.5", 30, inCity, far, C).tien, 600000);
assert.strictEqual(P.tienXe("1.4", 8, inCity, far, C).tien, 200000); // tối thiểu

assert.strictEqual(P.goiYXe(5, 0).xe, "1.4");
assert.strictEqual(P.goiYXe(0, 1500).xe, "1.4");
assert.strictEqual(P.goiYXe(12, 0).xe, "2.5");
assert.strictEqual(P.goiYXe(0, 2000).xe, "2.5");
assert.ok(P.goiYXe(20, 0).nhieuChuyen);

const d = (a, b) => [a, b].map(f => ({ tang: f === "tm" ? 1 : f, thangMay: f === "tm" }));
assert.strictEqual(P.tienBocXepChuyenNha("1.4", "nua", d(1, 1), C).tien, 200000);
assert.strictEqual(P.tienBocXepChuyenNha("1.4", "ca", d(1, "tm"), C).tien, 400000);
assert.strictEqual(P.tienBocXepChuyenNha("1.4", "nua", d(1, 2), C).tien, 300000);
assert.strictEqual(P.tienBocXepChuyenNha("1.4", "ca", d(1, 2), C).tien, 600000);
assert.strictEqual(P.tienBocXepChuyenNha("1.4", "nua", d(3, 4), C).tien, 700000);
assert.strictEqual(P.tienBocXepChuyenNha("2.5", "nua", d(1, 2), C).tien, 600000);
assert.strictEqual(P.tienBocXepChuyenNha("2.5", "ca", d(1, 2), C).tien, 1200000);

assert.strictEqual(P.tienBocXepHangHoa(1000, C).tien, 300000);
assert.strictEqual(P.tienBocXepHangHoa(2000, C).tien, 600000);
assert.strictEqual(P.tienBocXepHangHoa(3000, C).tien, 900000);
assert.strictEqual(P.tienBocXepHangHoa(1200, C).tien, 450000);
assert.ok(P.tienBocXepHangHoa(3500, C).vuot);

const t = P.tienThaoLap({ tu4: { thao: 1, lap: 1 }, dieuhoa: { thao: 2, lap: 2 }, tivi: { thaoLap: 2 } }, C);
assert.strictEqual(t.tong, 300000 * 2 + 600000 * 2 + 100000);
assert.strictEqual(P.tienCoc(1234000, 30), 380000);
console.log("Tất cả phép thử giá đều đúng ✓");
