const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const path = require('node:path');

function fixture() {
  let app, form;
  const routes = [], messages = [], timers = new Set();
  const wx = {
    getStorageSync: () => ({ name: 'original' }),
    setStorageSync() {},
    removeStorageSync() {},
    navigateTo: options => routes.push(options),
    showToast: ({ title }) => messages.push(title),
    showModal: options => options.success({ confirm: true }),
  };
  const globals = {
    wx, App: value => app = value, getApp: () => app,
    Page: value => form = value,
    setTimeout: fn => { timers.add(fn); return fn; },
    clearTimeout: fn => timers.delete(fn)
  };
  for (const file of ['app.js', 'pages/form/form.js']) {
    vm.runInNewContext(fs.readFileSync(path.join(__dirname, '..', file), 'utf8'), { ...globals });
  }
  form.setData = patch => Object.assign(form.data, patch);
  app.onLaunch({});
  form.onLoad();
  Object.assign(form.data.formData, { name: 'edited', c1_name: 'test', c1_phone: '10000000000' });
  return { app, form, wx, routes, timers, messages };
}

test('写入和清除失败均保留原卡片与表单', () => {
  const { app, form, wx, routes, messages } = fixture();
  wx.setStorageSync = wx.removeStorageSync = () => { throw Error('storage'); };
  form.submitForm();
  form.clearForm();
  assert.equal(routes.length, 0);
  assert.equal(messages.length, 2);
  assert.equal(app.getCardData().name, 'original');
  assert.equal(form.data.formData.name, 'edited');
});

test('连点只发起一次预览，表单修改不覆盖已保存数据', () => {
  const { app, form, routes } = fixture();
  form.submitForm();
  form.submitForm();
  assert.equal(routes.length, 1);
  form.data.formData.name = 'changed';
  assert.equal(app.getCardData().name, 'edited');
  routes[0].complete();
  assert.equal(form.data.saving, false);
});

test('冷启动扫码只跳转一次，直达扫码页不重复跳转', () => {
  const { app, routes, timers } = fixture();
  const scan = { scene: 1011, query: { d: '{"n":"A&B"}' } };
  app.onLaunch(scan);
  app.onShow(scan);
  assert.equal(timers.size, 1);
  for (const fn of timers) fn();
  assert.equal(routes[0].url, '/pages/scan/scan?d=' + encodeURIComponent(scan.query.d));
  app.onShow({ ...scan, path: 'pages/scan/scan' });
  assert.equal(timers.size, 0);
});
